import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  NotebookPen,
  PhoneOff,
  RefreshCw,
  Send,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  ChatMessage,
  ProspectProfile,
  ResolvedLiveIdentity,
  SessionConfig,
  WhisperCoachMode,
} from '../types';
import { formatMoney, getAccentLabel } from '../data/constants';
import { fetchWhisperHint } from '../utils/api';
import { auth } from '../utils/firebase';
import { Avatar } from './Avatar';
import { usePerformanceTier } from './three/PerformanceTierContext';

const VoiceIntelligenceVisualizer = lazy(() =>
  import('./three/VoiceIntelligenceVisualizer').then((m) => ({
    default: m.VoiceIntelligenceVisualizer,
  }))
);

interface LiveVoiceCallSimulatorProps {
  config: SessionConfig;
  personality: string;
  prospect: ProspectProfile;
  identity: ResolvedLiveIdentity;
  isEvaluating: boolean;
  defaultWhisperMode?: WhisperCoachMode;
  onEndAndEvaluate: (payload: {
    messages: ChatMessage[];
    durationSeconds: number;
    speakingMetrics: {
      userTurns: number;
      prospectTurns: number;
      avgWordsPerMinute?: number;
      longestPauseSeconds?: number;
    };
    callNotes: string;
  }) => void;
  onExitToSetup: () => void;
}

type CallStatus = 'connecting' | 'connected' | 'reconnecting' | 'error' | 'disconnected';

const BAR_COUNT = 28;
const MIC_BAR_COUNT = 12;

function nowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function downsampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === 16000) return input;
  const ratio = inputSampleRate / 16000;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
    output[i] = s0 + (s1 - s0) * frac;
  }
  return output;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const pcm16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function pcm24Base64ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const samples = Math.floor(bytes.byteLength / 2);
  const int16 = new Int16Array(bytes.buffer, 0, samples);
  const float32 = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export const LiveVoiceCallSimulator: React.FC<LiveVoiceCallSimulatorProps> = ({
  config,
  personality,
  prospect,
  identity,
  isEvaluating,
  defaultWhisperMode = 'beginner',
  onEndAndEvaluate,
  onExitToSetup,
}) => {
  const { tier } = usePerformanceTier();
  const [status, setStatus] = useState<CallStatus>('connecting');
  const [statusDetail, setStatusDetail] = useState('Opening live voice line...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [micUnavailable, setMicUnavailable] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeVoiceName, setActiveVoiceName] = useState(identity.voiceName);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [prospectLevel, setProspectLevel] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [prospectBars, setProspectBars] = useState<number[]>(() => Array(BAR_COUNT).fill(0.08));
  const [micBars, setMicBars] = useState<number[]>(() => Array(MIC_BAR_COUNT).fill(0.08));

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [liveInputCaption, setLiveInputCaption] = useState('');
  const [liveOutputCaption, setLiveOutputCaption] = useState('');
  const [callNotes, setCallNotes] = useState('');
  const [sideTab, setSideTab] = useState<'transcript' | 'notes'>('transcript');
  const [fallbackDraft, setFallbackDraft] = useState('');
  const [whisperMode, setWhisperMode] = useState<WhisperCoachMode>(defaultWhisperMode);
  const [whisperHint, setWhisperHint] = useState<{ hint: string; focus: string } | null>(null);
  const [whisperLoading, setWhisperLoading] = useState(false);
  const lastWhisperCountRef = useRef(0);

  // Refs to prevent stale closures inside audio/WS callbacks
  const runTokenRef = useRef(0);
  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const outputGainRef = useRef<GainNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef(0);
  const micMutedRef = useRef(false);
  const speakerOnRef = useRef(true);
  const userSpeakingHoldRef = useRef<number | null>(null);
  const aiSpeakingHoldRef = useRef<number | null>(null);
  const autoReconnectAttemptsRef = useRef(0);
  const intentionalCloseRef = useRef(false);

  const messagesRef = useRef<ChatMessage[]>([]);
  const inputBufferRef = useRef('');
  const outputBufferRef = useRef('');
  const startTimeRef = useRef(Date.now());
  const lastTurnEndRef = useRef<number | null>(null);
  const longestPauseRef = useRef(0);
  const userWordsRef = useRef(0);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const micLevelRef = useRef(0);

  const isObjectionDrill = config.drillFocus === 'objection_drill';

  useEffect(() => {
    micMutedRef.current = micMuted;
  }, [micMuted]);

  useEffect(() => {
    speakerOnRef.current = speakerOn;
    if (outputGainRef.current && outputCtxRef.current) {
      outputGainRef.current.gain.setTargetAtTime(speakerOn ? 1 : 0, outputCtxRef.current.currentTime, 0.02);
    }
  }, [speakerOn]);

  useEffect(() => {
    messagesRef.current = messages;
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    const realLines = messages.filter((m) => !m.isSystemNote);
    if (
      whisperMode !== 'off' &&
      status === 'connected' &&
      realLines.length >= 2 &&
      realLines.length !== lastWhisperCountRef.current
    ) {
      lastWhisperCountRef.current = realLines.length;
      setWhisperLoading(true);
      fetchWhisperHint({
        mode: whisperMode,
        industry: config.industry,
        prospectName: prospect.fullName,
        personality,
        recentTranscript: realLines.slice(-6).map((m) => ({ sender: m.sender, text: m.text })),
      })
        .then((res) => {
          if (res?.hint) setWhisperHint(res);
        })
        .catch(() => {
          // silently leave previous hint without disrupting audio call
        })
        .finally(() => setWhisperLoading(false));
    }
  }, [messages, liveInputCaption, liveOutputCaption, whisperMode, status, config.industry, prospect.fullName, personality]);

  // Call duration timer
  useEffect(() => {
    if (status !== 'connected') return;
    const id = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // Real-time Web Audio visualizer animation loop (reflects actual audio energy only)
  useEffect(() => {
    let raf = 0;
    const freqData = new Uint8Array(64);
    let lastDraw = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - lastDraw < 55) return;
      lastDraw = now;

      // Prospect output spectrum
      const analyser = outputAnalyserRef.current;
      if (analyser && speakerOnRef.current && activeSourcesRef.current.size > 0) {
        analyser.getByteFrequencyData(freqData);
        const nextBars: number[] = [];
        let sum = 0;
        for (let i = 0; i < BAR_COUNT; i++) {
          const mirror = i < BAR_COUNT / 2 ? i : BAR_COUNT - 1 - i;
          const idx = Math.min(freqData.length - 1, Math.floor((mirror / (BAR_COUNT / 2)) * 26) + 1);
          const v = (freqData[idx] || 0) / 255;
          sum += v;
          nextBars.push(Math.max(0.08, Math.min(1, v * 1.25)));
        }
        setProspectBars(nextBars);
        setProspectLevel(Math.min(1, (sum / BAR_COUNT) * 1.8));
      } else {
        setProspectBars((prev) => (prev.some((x) => x > 0.09) ? Array(BAR_COUNT).fill(0.08) : prev));
        setProspectLevel((prev) => (prev > 0.01 ? 0 : prev));
      }

      // User microphone bar meter
      const ml = micMutedRef.current ? 0 : micLevelRef.current;
      if (ml > 0.015) {
        const bars = Array.from({ length: MIC_BAR_COUNT }, (_, i) => {
          const centreWeight = 1 - Math.abs(i - (MIC_BAR_COUNT - 1) / 2) / (MIC_BAR_COUNT / 2);
          const jitter = 0.72 + Math.sin(now * 0.014 + i * 1.7) * 0.28;
          return Math.max(0.1, Math.min(1, ml * 3.1 * (0.45 + centreWeight * 0.55) * jitter));
        });
        setMicBars(bars);
        setMicLevel(Math.min(1, ml * 2.5));
      } else {
        setMicBars((prev) => (prev.some((x) => x > 0.09) ? Array(MIC_BAR_COUNT).fill(0.08) : prev));
        setMicLevel((prev) => (prev > 0.01 ? 0 : prev));
      }
      micLevelRef.current *= 0.85;
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const stopAllPlayback = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore already stopped
      }
    });
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setAiSpeaking(false);
    setProspectLevel(0);
  }, []);

  const commitTranscript = useCallback((sender: 'user' | 'prospect', text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (sender === 'user') {
      const words = clean.split(/\s+/).filter(Boolean).length;
      userWordsRef.current += words;
      if (lastTurnEndRef.current !== null) {
        const pauseSec = (Date.now() - lastTurnEndRef.current) / 1000;
        if (pauseSec > longestPauseRef.current && pauseSec < 120) {
          longestPauseRef.current = Math.round(pauseSec * 10) / 10;
        }
      }
    } else {
      lastTurnEndRef.current = Date.now();
    }
    const entry: ChatMessage = {
      id: `${sender}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender,
      text: clean,
      timestamp: nowTime(),
    };
    setMessages((prev) => [...prev, entry]);
  }, []);

  const teardownMediaAndSocket = useCallback(() => {
    stopAllPlayback();

    if (userSpeakingHoldRef.current) {
      window.clearTimeout(userSpeakingHoldRef.current);
      userSpeakingHoldRef.current = null;
    }
    if (aiSpeakingHoldRef.current) {
      window.clearTimeout(aiSpeakingHoldRef.current);
      aiSpeakingHoldRef.current = null;
    }

    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'close' }));
        }
        ws.close();
      } catch {
        // ignore close error
      }
    }

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    outputGainRef.current = null;
    outputAnalyserRef.current = null;
  }, [stopAllPlayback]);

  const scheduleAudioChunk = useCallback(
    (base64Pcm24k: string) => {
      const ctx = outputCtxRef.current;
      const gain = outputGainRef.current;
      if (!ctx || !gain) return;

      if (ctx.state === 'suspended') {
        ctx.resume().then(() => setAudioBlocked(false)).catch(() => setAudioBlocked(true));
      }

      try {
        const float32 = pcm24Base64ToFloat32(base64Pcm24k);
        if (float32.length === 0) return;
        const buffer = ctx.createBuffer(1, float32.length, 24000);
        buffer.copyToChannel(float32, 0);

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(gain);

        const now = ctx.currentTime;
        const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
        nextStartTimeRef.current = startAt + buffer.duration;

        activeSourcesRef.current.add(source);
        setAiSpeaking(true);
        if (aiSpeakingHoldRef.current) {
          window.clearTimeout(aiSpeakingHoldRef.current);
          aiSpeakingHoldRef.current = null;
        }

        source.onended = () => {
          activeSourcesRef.current.delete(source);
          if (activeSourcesRef.current.size === 0) {
            aiSpeakingHoldRef.current = window.setTimeout(() => {
              if (activeSourcesRef.current.size === 0) setAiSpeaking(false);
            }, 220);
          }
        };

        source.start(startAt);
      } catch (err) {
        console.warn('[VoiceCall] Audio playback chunk error:', err);
      }
    },
    []
  );

  const connectCall = useCallback(
    async (isReconnect = false) => {
      const myToken = ++runTokenRef.current;
      intentionalCloseRef.current = false;
      teardownMediaAndSocket();

      setErrorMsg(null);
      setMicUnavailable(false);
      setStatus(isReconnect ? 'reconnecting' : 'connecting');
      setStatusDetail(
        isReconnect
          ? 'Reconnecting line with full call memory...'
          : 'Requesting microphone & dialling prospect...'
      );

      // 1. Set up dedicated 24kHz speaker output context + analyser
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const outCtx = new AudioCtx({ sampleRate: 24000 });
        const gain = outCtx.createGain();
        gain.gain.value = speakerOnRef.current ? 1 : 0;
        const analyser = outCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        gain.connect(analyser);
        analyser.connect(outCtx.destination);
        outputCtxRef.current = outCtx;
        outputGainRef.current = gain;
        outputAnalyserRef.current = analyser;
        nextStartTimeRef.current = outCtx.currentTime;
        if (outCtx.state === 'suspended') {
          outCtx.resume().catch(() => setAudioBlocked(true));
        }
      } catch {
        setAudioBlocked(true);
      }

      // 2. Request real browser microphone permission
      let stream: MediaStream | null = null;
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Microphone access is not available in this browser.');
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        if (myToken !== runTokenRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        micStreamRef.current = stream;
      } catch (err) {
        if (myToken !== runTokenRef.current) return;
        const msg = err instanceof Error ? err.message : 'Microphone permission denied.';
        setMicUnavailable(true);
        setStatusDetail('Microphone unavailable — text fallback active');
        console.warn('[VoiceCall] Mic unavailable:', msg);
      }

      if (myToken !== runTokenRef.current) return;

      // 3. Open server-side Gemini Live WebSocket bridge
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/api/live`);
      wsRef.current = ws;

      ws.onopen = async () => {
        if (myToken !== runTokenRef.current) {
          ws.close();
          return;
        }
        const authToken = await auth.currentUser?.getIdToken().catch(() => null);
        if (myToken !== runTokenRef.current) {
          ws.close();
          return;
        }
        setStatusDetail(`Connecting ${getAccentLabel(identity.accent)} voice...`);
        ws.send(
          JSON.stringify({
            type: 'init',
            authToken: authToken || undefined,
            config: {
              industry: config.industry,
              market: config.market,
              currency: config.currency,
              offerPrice: config.offerPrice,
              personality,
              difficulty: config.noMercyDifficulty || config.difficulty,
              noMercyScenario: config.noMercyScenario,
              coldCallScenario: config.coldCallScenario,
              competitorName: config.competitorName,
              competitorOffer: config.competitorOffer,
              scenario: config.scenario,
              objective: config.objective,
              objectionType: config.objectionType,
              drillFocus: config.drillFocus || 'full_call',
              accent: identity.accent,
              gender: identity.gender,
              voiceName: identity.voiceName,
              voicePersonality: identity.voicePersonality,
              prospect,
              conversationHistory: isReconnect
                ? messagesRef.current.filter((m) => !m.isSystemNote).map((m) => ({ sender: m.sender, text: m.text }))
                : [],
            },
          })
        );
      };

      ws.onmessage = (event) => {
        if (myToken !== runTokenRef.current) return;
        let msg: any;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        if (msg.type === 'ready') {
          autoReconnectAttemptsRef.current = 0;
          if (!isReconnect) {
            startTimeRef.current = Date.now();
            setElapsedSeconds(0);
          }
          setActiveVoiceName(msg.voiceName || identity.voiceName);
          setStatus('connected');
          setStatusDetail('Live audio connected');

          if (!isReconnect) {
            setMessages((prev) =>
              prev.length === 0
                ? [
                    {
                      id: `sys-${Date.now()}`,
                      sender: 'prospect',
                      text: isObjectionDrill
                        ? `Objection drill connected — ${prospect.fullName} (${config.objectionType})`
                        : `Voice call connected with ${prospect.fullName}`,
                      timestamp: nowTime(),
                      isSystemNote: true,
                    },
                  ]
                : prev
            );
          } else {
            setMessages((prev) => [
              ...prev,
              {
                id: `sys-rc-${Date.now()}`,
                sender: 'prospect',
                text: 'Line reconnected seamlessly',
                timestamp: nowTime(),
                isSystemNote: true,
              },
            ]);
          }

          // Start 16kHz PCM microphone capture once WS is ready
          if (stream && !inputCtxRef.current) {
            try {
              const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
              const inCtx = new AudioCtx();
              inputCtxRef.current = inCtx;
              const source = inCtx.createMediaStreamSource(stream);
              const processor = inCtx.createScriptProcessor(4096, 1, 1);
              processorRef.current = processor;

              source.connect(processor);
              processor.connect(inCtx.destination);

              processor.onaudioprocess = (ev) => {
                if (myToken !== runTokenRef.current || micMutedRef.current) return;
                if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

                const channelData = ev.inputBuffer.getChannelData(0);
                // Measure RMS energy for live speaking detection & mic visualizer
                let sumSq = 0;
                for (let i = 0; i < channelData.length; i++) {
                  sumSq += channelData[i] * channelData[i];
                }
                const rms = Math.sqrt(sumSq / channelData.length);
                micLevelRef.current = Math.max(micLevelRef.current, rms);

                if (rms > 0.022) {
                  setUserSpeaking(true);
                  if (userSpeakingHoldRef.current) window.clearTimeout(userSpeakingHoldRef.current);
                  userSpeakingHoldRef.current = window.setTimeout(() => setUserSpeaking(false), 380);
                }

                const downsampled = downsampleTo16k(channelData, inCtx.sampleRate);
                const base64 = float32ToPcm16Base64(downsampled);
                wsRef.current.send(JSON.stringify({ type: 'audio', data: base64 }));
              };
            } catch (err) {
              console.warn('[VoiceCall] Mic capture setup error:', err);
              setMicUnavailable(true);
            }
          }
          return;
        }

        if (msg.type === 'audio' && typeof msg.data === 'string') {
          scheduleAudioChunk(msg.data);
          return;
        }

        if (msg.type === 'inputTranscript' && typeof msg.text === 'string') {
          // Commit any pending prospect line before user line
          if (outputBufferRef.current.trim()) {
            commitTranscript('prospect', outputBufferRef.current);
            outputBufferRef.current = '';
            setLiveOutputCaption('');
          }
          inputBufferRef.current += msg.text;
          setLiveInputCaption(inputBufferRef.current);
          return;
        }

        if (msg.type === 'outputTranscript' && typeof msg.text === 'string') {
          if (inputBufferRef.current.trim()) {
            commitTranscript('user', inputBufferRef.current);
            inputBufferRef.current = '';
            setLiveInputCaption('');
          }
          outputBufferRef.current += msg.text;
          setLiveOutputCaption(outputBufferRef.current);
          return;
        }

        if (msg.type === 'interrupted') {
          stopAllPlayback();
          if (outputBufferRef.current.trim()) {
            commitTranscript('prospect', outputBufferRef.current);
            outputBufferRef.current = '';
            setLiveOutputCaption('');
          }
          return;
        }

        if (msg.type === 'turnComplete') {
          if (inputBufferRef.current.trim()) {
            commitTranscript('user', inputBufferRef.current);
            inputBufferRef.current = '';
            setLiveInputCaption('');
          }
          if (outputBufferRef.current.trim()) {
            commitTranscript('prospect', outputBufferRef.current);
            outputBufferRef.current = '';
            setLiveOutputCaption('');
          }
          return;
        }

        if (msg.type === 'error') {
          setErrorMsg(msg.message || 'Live voice service encountered an error.');
          setStatus('error');
          setStatusDetail('Connection error');
          return;
        }

        if (msg.type === 'closed') {
          if (!intentionalCloseRef.current && autoReconnectAttemptsRef.current < 1) {
            autoReconnectAttemptsRef.current += 1;
            connectCall(true);
            return;
          }
          setStatus('disconnected');
          setStatusDetail('Call disconnected');
        }
      };

      ws.onerror = () => {
        if (myToken !== runTokenRef.current) return;
        setErrorMsg('Could not reach the live voice server. Please check your connection and retry.');
        setStatus('error');
        setStatusDetail('Network error');
      };

      ws.onclose = () => {
        if (myToken !== runTokenRef.current || intentionalCloseRef.current) return;
        setStatus((prev) => (prev === 'error' ? prev : 'disconnected'));
      };
    },
    [
      commitTranscript,
      config,
      identity,
      isObjectionDrill,
      personality,
      prospect,
      scheduleAudioChunk,
      stopAllPlayback,
      teardownMediaAndSocket,
    ]
  );

  useEffect(() => {
    connectCall(false);
    return () => {
      intentionalCloseRef.current = true;
      runTokenRef.current += 1;
      teardownMediaAndSocket();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEnableSpeaker = () => {
    if (outputCtxRef.current && outputCtxRef.current.state === 'suspended') {
      outputCtxRef.current.resume().then(() => setAudioBlocked(false)).catch(() => {});
    } else {
      setAudioBlocked(false);
    }
    setSpeakerOn(true);
  };

  const handleSendFallbackText = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fallbackDraft.trim();
    if (!trimmed || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    if (outputBufferRef.current.trim()) {
      commitTranscript('prospect', outputBufferRef.current);
      outputBufferRef.current = '';
      setLiveOutputCaption('');
    }
    commitTranscript('user', trimmed);
    wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
    setFallbackDraft('');
  };

  const handleEndCall = () => {
    intentionalCloseRef.current = true;
    runTokenRef.current += 1;

    // Flush any partial buffered captions before evaluating
    const finalList = [...messagesRef.current];
    if (inputBufferRef.current.trim()) {
      finalList.push({
        id: `user-end-${Date.now()}`,
        sender: 'user',
        text: inputBufferRef.current.trim(),
        timestamp: nowTime(),
      });
    }
    if (outputBufferRef.current.trim()) {
      finalList.push({
        id: `prospect-end-${Date.now()}`,
        sender: 'prospect',
        text: outputBufferRef.current.trim(),
        timestamp: nowTime(),
      });
    }

    const durationSeconds = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    const userTurns = finalList.filter((m) => m.sender === 'user' && !m.isSystemNote).length;
    const prospectTurns = finalList.filter((m) => m.sender === 'prospect' && !m.isSystemNote).length;
    const avgWordsPerMinute =
      durationSeconds >= 5 && userWordsRef.current > 0
        ? Math.round((userWordsRef.current / durationSeconds) * 60)
        : undefined;

    teardownMediaAndSocket();

    onEndAndEvaluate({
      messages: finalList,
      durationSeconds,
      speakingMetrics: {
        userTurns,
        prospectTurns,
        avgWordsPerMinute,
        longestPauseSeconds: longestPauseRef.current || undefined,
      },
      callNotes,
    });
  };

  const handleAbortToSetup = () => {
    intentionalCloseRef.current = true;
    runTokenRef.current += 1;
    teardownMediaAndSocket();
    onExitToSetup();
  };

  const connectionTone =
    status === 'connected'
      ? 'text-[#059669]'
      : status === 'error'
      ? 'text-[#BE123C]'
      : status === 'disconnected'
      ? 'text-[#B45309]'
      : 'text-[#2563EB]';

  const latestCaption =
    liveOutputCaption.trim()
      ? { who: prospect.fullName, text: liveOutputCaption.trim(), isLive: true }
      : liveInputCaption.trim()
      ? { who: 'You', text: liveInputCaption.trim(), isLive: true }
      : (() => {
          const last = [...messages].reverse().find((m) => !m.isSystemNote);
          return last ? { who: last.sender === 'user' ? 'You' : prospect.fullName, text: last.text, isLive: false } : null;
        })();

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-transparent overflow-hidden">
      {/* Top Call Bar */}
      <div className="px-4 sm:px-6 py-3 hs-liquid-glass rounded-none border-x-0 border-t-0 flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0 flex items-center gap-3">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              status === 'connected'
                ? 'bg-[#059669] shadow-[0_0_10px_rgba(5,150,105,0.5)]'
                : status === 'error'
                ? 'bg-[#F43F5E]'
                : status === 'disconnected'
                ? 'bg-[#D97706]'
                : 'bg-[#2563EB] animate-pulse'
            }`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h1 className="font-display text-sm font-semibold text-[#0F172A] truncate">
              {prospect.fullName} · {config.industry}
            </h1>
            <p className="text-[11px] font-mono text-[#64748B] truncate tabular-nums">
              {personality} · {config.difficulty} · {formatMoney(config.offerPrice, config.currency)} · {getAccentLabel(identity.accent)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <label className="hidden md:inline-flex items-center gap-2 text-[11px] font-medium text-[#475569]">
            <span>Whisper Coach</span>
            <select
              value={whisperMode}
              onChange={(e) => {
                const next = e.target.value as WhisperCoachMode;
                setWhisperMode(next);
                if (next === 'off') setWhisperHint(null);
              }}
              className="px-3 py-1.5 rounded-full hs-neu-inset text-[11px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
              aria-label="Whisper coach mode"
            >
              <option value="off">Off (Exam)</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="expert">Expert</option>
            </select>
          </label>
          <span className={`inline-flex items-center gap-1.5 text-xs font-mono font-semibold ${connectionTone}`}>
            {status === 'connected' ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : status === 'connecting' || status === 'reconnecting' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline capitalize">{status}</span>
          </span>
          <span className="font-mono tabular-nums text-sm font-semibold text-[#0F172A] px-3 py-1 rounded-full hs-neu-control">
            {formatTimer(elapsedSeconds)}
          </span>
        </div>
      </div>

      {/* Main Split Viewport: 3D Acoustic Stage + Transcript/Notes Sidebar */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Center Audio Call Chamber */}
        <div className="voice-chamber-bg flex-1 min-w-0 flex flex-col justify-between p-5 sm:p-8 relative overflow-y-auto">
          {/* Audio Autoplay Recovery */}
          {audioBlocked && (
            <div className="relative z-10 mb-4 p-3.5 rounded-2xl hs-pill-amber backdrop-blur-xl flex items-center justify-between gap-3">
              <p className="text-xs text-[#92400E]">
                Your browser paused speaker audio. Click to hear {prospect.fullName}.
              </p>
              <button
                type="button"
                onClick={handleEnableSpeaker}
                className="px-3.5 py-1.5 rounded-full bg-[#D97706] hover:bg-[#B45309] text-xs font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
              >
                Enable audio
              </button>
            </div>
          )}

          {/* Error / Disconnect Banner */}
          {(status === 'error' || status === 'disconnected') && (
            <div className="relative z-10 mb-4 p-4 rounded-3xl hs-pill-rose backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#BE123C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#9F1239]">
                    {status === 'error' ? 'Live voice connection error' : 'Call disconnected'}
                  </p>
                  <p className="text-xs text-[#BE123C] mt-0.5 leading-relaxed">
                    {errorMsg || 'The audio line dropped. Reconnect to continue from where you left off, or end call to receive your score.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => connectCall(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full hs-neu-control text-xs font-medium text-[#0F172A] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#2563EB]" />
                  Reconnect
                </button>
                <button
                  type="button"
                  onClick={handleAbortToSetup}
                  className="px-3.5 py-1.5 rounded-full bg-white/75 border border-white/85 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
                >
                  Setup
                </button>
              </div>
            </div>
          )}

          {/* Center Prospect Voice Presence with Real-Time 3D Acoustic Core */}
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-5 py-3">
            {/* 3D Acoustic Chamber + Prospect Portrait */}
            <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center shrink-0">
              <div className="absolute inset-0">
                <Suspense fallback={null}>
                  <VoiceIntelligenceVisualizer
                    tier={tier}
                    prospectLevel={prospectLevel}
                    micLevel={micMuted ? 0 : micLevel}
                    aiSpeaking={aiSpeaking}
                    userSpeaking={userSpeaking && !micMuted}
                    connected={status === 'connected'}
                    className="w-full h-full"
                  />
                </Suspense>
              </div>

              <div className="relative z-10 pointer-events-none flex items-center justify-center">
                <div
                  className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-[3px] bg-white/80 transition-all duration-200"
                  style={{
                    borderColor: aiSpeaking
                      ? 'rgba(37, 99, 235, 0.85)'
                      : userSpeaking && !micMuted
                      ? 'rgba(5, 150, 105, 0.85)'
                      : 'rgba(255, 255, 255, 0.95)',
                    boxShadow: aiSpeaking
                      ? '0 0 0 10px rgba(37, 99, 235, 0.14), 0 16px 38px rgba(37, 99, 235, 0.22)'
                      : userSpeaking && !micMuted
                      ? '0 0 0 10px rgba(5, 150, 105, 0.14), 0 16px 38px rgba(5, 150, 105, 0.22)'
                      : '0 12px 32px rgba(30, 41, 59, 0.12)',
                  }}
                >
                  <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="lg" className="w-full h-full object-cover" />
                </div>
              </div>
            </div>

            {/* Prospect Identity (Surface Details Only — zero spoilers) */}
            <div className="space-y-1 max-w-md">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
                {prospect.fullName}
              </h2>
              <p className="text-xs sm:text-sm text-[#475569]">
                {prospect.occupation} · {prospect.location}
              </p>
              <p className="text-[11px] font-mono text-[#64748B]">
                Voice: {activeVoiceName} · {identity.voicePersonality} · {getAccentLabel(identity.accent)}
              </p>
            </div>

            {/* Real-time Audio Output Waveform Visualizer */}
            <div className="w-full max-w-md space-y-2">
              <div
                className="h-14 flex items-center justify-center gap-1 px-4 rounded-3xl hs-glass"
                aria-label={aiSpeaking ? `${prospect.fullName} is speaking` : 'Audio level indicator'}
              >
                {prospectBars.map((val, i) => (
                  <span
                    key={i}
                    className={`w-1 rounded-full transition-transform duration-75 origin-center ${
                      aiSpeaking
                        ? 'bg-gradient-to-t from-[#2563EB] to-[#4F46E5]'
                        : userSpeaking && !micMuted
                        ? 'bg-[#059669]/85'
                        : 'bg-slate-300'
                    }`}
                    style={{
                      height: '40px',
                      transform: `scaleY(${val.toFixed(3)})`,
                      opacity: aiSpeaking ? 0.68 + val * 0.32 : 0.55,
                    }}
                  />
                ))}
              </div>
              <p className="text-xs font-medium">
                {status === 'connecting' || status === 'reconnecting' ? (
                  <span className="text-[#2563EB]">{statusDetail}</span>
                ) : aiSpeaking ? (
                  <span className="text-[#2563EB]">{prospect.fullName} is speaking — interrupt naturally anytime</span>
                ) : userSpeaking && !micMuted ? (
                  <span className="text-[#059669]">Listening to you...</span>
                ) : micMuted ? (
                  <span className="text-[#B45309]">Microphone muted</span>
                ) : micUnavailable ? (
                  <span className="text-[#B45309]">Mic unavailable — use text reply below</span>
                ) : (
                  <span className="text-[#475569]">Live audio call active — speak naturally</span>
                )}
              </p>
            </div>

            {/* Live Caption Bar */}
            {latestCaption && (
              <div className="w-full max-w-xl px-5 py-4 rounded-3xl hs-glass text-left">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B] mb-1">
                  {latestCaption.who} {latestCaption.isLive ? '— Speaking now' : '— Last line'}
                </p>
                <p className="text-sm text-[#0F172A] leading-relaxed">
                  {latestCaption.text}
                </p>
              </div>
            )}

            {/* Private Live Whisper Coach Hint (Visual Only — Never Speaks Over Prospect) */}
            {whisperMode !== 'off' && (whisperHint || whisperLoading) && (
              <div className="w-full max-w-xl px-4 py-3.5 rounded-3xl hs-pill-amber backdrop-blur-xl text-left flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wide text-[#B45309]">
                    Private Whisper Coach — {whisperMode} {whisperHint?.focus ? `(${whisperHint.focus})` : ''}
                  </p>
                  <p className="text-xs text-[#0F172A] mt-0.5 truncate">
                    {whisperLoading && !whisperHint ? 'Listening to transcript...' : whisperHint?.hint}
                  </p>
                </div>
                <span className="font-mono text-[10px] text-[#92400E] shrink-0">Visual only</span>
              </div>
            )}
          </div>

          {/* Pre-call Public Notes Reminder (No Hidden Info!) */}
          <div className="pt-3 border-t border-white/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
            <span className="truncate max-w-xl">
              Booking notes: {prospect.preCallNotes}
            </span>
            {isObjectionDrill && (
              <span className="text-[#2563EB] font-semibold shrink-0">
                Drill focus: {config.objectionType}
              </span>
            )}
          </div>
        </div>

        {/* Right Panel: Live Transcript & Call Notes (Layer A Liquid Glass) */}
        <aside className="w-full lg:w-[368px] xl:w-[396px] border-t lg:border-t-0 lg:border-l border-white/85 bg-white/45 backdrop-blur-2xl backdrop-saturate-150 flex flex-col max-h-[38vh] lg:max-h-none shrink-0">
          <div className="px-4 py-2.5 border-b border-white/80 flex items-center gap-1.5 bg-white/40 shrink-0">
            <button
              type="button"
              onClick={() => setSideTab('transcript')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                sideTab === 'transcript' ? 'hs-neu-active text-[#2563EB] font-semibold' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Live transcript ({messages.filter((m) => !m.isSystemNote).length})
            </button>
            <button
              type="button"
              onClick={() => setSideTab('notes')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                sideTab === 'notes' ? 'hs-neu-active text-[#2563EB] font-semibold' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <NotebookPen className="w-3.5 h-3.5" />
              Call notes
            </button>
          </div>

          {sideTab === 'transcript' ? (
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 && !liveInputCaption && !liveOutputCaption && (
                  <p className="text-xs text-[#64748B] text-center py-8">
                    Live captions appear here word-for-word as you and {prospect.fullName} speak.
                  </p>
                )}

                {messages.map((m) =>
                  m.isSystemNote ? (
                    <p key={m.id} className="font-mono text-[10px] text-center text-[#64748B] py-1">
                      {m.text} · {m.timestamp}
                    </p>
                  ) : (
                    <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'} gap-0.5`}>
                      <span className="font-mono text-[10px] text-[#64748B] px-1 tabular-nums">
                        {m.sender === 'user' ? 'You' : prospect.fullName} · {m.timestamp}
                      </span>
                      <div
                        className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed backdrop-blur-xl ${
                          m.sender === 'user'
                            ? 'bg-gradient-to-br from-[#2563EB]/14 to-[#4F46E5]/14 border border-[#2563EB]/25 text-[#0F172A]'
                            : 'bg-white/75 border border-white/90 text-[#0F172A] shadow-[0_4px_14px_rgba(30,41,59,0.04)]'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  )
                )}

                {liveInputCaption && (
                  <div className="flex flex-col items-end gap-0.5">
                    <span className="font-mono text-[10px] text-[#059669] px-1">You (speaking)</span>
                    <div className="max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed hs-pill-emerald text-[#0F172A]">
                      {liveInputCaption}
                    </div>
                  </div>
                )}

                {liveOutputCaption && (
                  <div className="flex flex-col items-start gap-0.5">
                    <span className="font-mono text-[10px] text-[#2563EB] px-1">{prospect.fullName} (speaking)</span>
                    <div className="max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed bg-[#2563EB]/10 border border-[#2563EB]/25 text-[#0F172A]">
                      {liveOutputCaption}
                    </div>
                  </div>
                )}

                <div ref={transcriptEndRef} />
              </div>

              {/* Emergency Text Input ONLY when mic permission is denied/unavailable */}
              {micUnavailable && (
                <form
                  onSubmit={handleSendFallbackText}
                  className="p-3 border-t border-white/80 bg-white/55 flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    value={fallbackDraft}
                    onChange={(e) => setFallbackDraft(e.target.value)}
                    placeholder="Mic blocked — type what you'd say..."
                    className="flex-1 px-3.5 py-2 rounded-2xl hs-neu-inset text-xs text-[#0F172A] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
                  />
                  <button
                    type="submit"
                    disabled={!fallbackDraft.trim() || status !== 'connected'}
                    className="p-2.5 rounded-2xl hs-btn-primary disabled:opacity-45 text-white cursor-pointer"
                    aria-label="Send fallback message"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="flex-1 p-4 flex flex-col gap-2.5">
              <p className="text-xs text-[#475569]">
                Jot down key pain points, objections, and goals as you hear them. Notes are included in your post-call debrief.
              </p>
              <textarea
                value={callNotes}
                onChange={(e) => setCallNotes(e.target.value)}
                placeholder="e.g. Tried coaching in 2024, hesitant about weekly time commitment, decides jointly with partner..."
                className="flex-1 w-full p-3.5 rounded-2xl hs-neu-inset text-xs text-[#0F172A] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 resize-none"
              />
            </div>
          )}
        </aside>
      </div>

      {/* Bottom Floating Liquid Glass Audio Controls Dock */}
      <div className="px-4 sm:px-6 py-3.5 hs-liquid-glass rounded-none border-x-0 border-b-0 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Live Mic Input Level Meter */}
        <div className="hidden sm:flex items-center gap-2.5 min-w-[140px]">
          <span className="font-mono text-[11px] text-[#475569]">{micMuted ? 'Mic off' : 'Mic level'}</span>
          <div className="flex items-center gap-0.5 h-5" aria-hidden="true">
            {micBars.map((val, i) => (
              <span
                key={i}
                className={`w-1 rounded-full transition-transform duration-75 ${
                  micMuted ? 'bg-slate-200' : micLevel > 0.08 ? 'bg-[#059669]' : 'bg-slate-300'
                }`}
                style={{ height: '16px', transform: `scaleY(${val.toFixed(2)})` }}
              />
            ))}
          </div>
        </div>

        {/* Central Sculpted Neumorphic Controls */}
        <div className="flex items-center gap-3 mx-auto sm:mx-0">
          <button
            type="button"
            onClick={() => setMicMuted((m) => !m)}
            disabled={micUnavailable}
            className={`inline-flex items-center gap-2 px-4.5 py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer disabled:opacity-45 ${
              micMuted
                ? 'hs-pill-amber text-[#B45309]'
                : 'hs-neu-control text-[#0F172A] hover:text-[#2563EB]'
            }`}
          >
            {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{micMuted ? 'Unmute' : 'Mute'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSpeakerOn((s) => !s)}
            className={`inline-flex items-center gap-2 px-4.5 py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              !speakerOn
                ? 'hs-pill-amber text-[#B45309]'
                : 'hs-neu-control text-[#0F172A] hover:text-[#2563EB]'
            }`}
          >
            {speakerOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{speakerOn ? 'Speaker on' : 'Speaker off'}</span>
          </button>

          <button
            type="button"
            onClick={() => connectCall(true)}
            disabled={status === 'connecting' || status === 'reconnecting' || isEvaluating}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full hs-neu-control text-xs font-medium text-[#475569] hover:text-[#0F172A] disabled:opacity-50 cursor-pointer"
            title="Reconnect audio line with conversation memory"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden md:inline">Reconnect</span>
          </button>
        </div>

        {/* End & Score Action */}
        <button
          type="button"
          onClick={handleEndCall}
          disabled={isEvaluating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-b from-[#F43F5E] to-[#E11D48] hover:from-[#FB7185] hover:to-[#E11D48] disabled:opacity-60 text-xs font-semibold text-white transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_22px_-6px_rgba(225,29,72,0.45),inset_0_1px_0_rgba(255,255,255,0.4)]"
        >
          {isEvaluating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Scoring call...
            </>
          ) : (
            <>
              <PhoneOff className="w-4 h-4" />
              End call &amp; score
            </>
          )}
        </button>
      </div>
    </div>
  );
};

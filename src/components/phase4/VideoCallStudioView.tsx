import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Brain,
  Camera,
  CameraOff,
  Clock,
  FileText,
  Info,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Shield,
  Sparkles,
  User,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { STUDIO_PROSPECTS, STUDIO_SCENARIOS } from '../../data/phase4StudioData';
import { SessionConfig } from '../../types';
import {
  AvatarActivityState,
  createEmptyMemory,
  Phase4StudioProgress,
  ProspectMemoryState,
  StudioCallReview,
  StudioDifficulty,
  StudioEmotion,
  StudioTranscriptTurn,
} from '../../types/phase4Studio';
import { fetchPhase4LiveCoach, generatePhase4CallReview } from '../../utils/api';
import { auth } from '../../utils/firebase';
import {
  computeRmsEnergy,
  createSafeAudioContext,
  downsampleTo16k,
  float32ToPcm16Base64,
  pcm24Base64ToFloat32,
} from '../../utils/pcmAudio';
import { ProspectAvatar3D, ProspectAvatarFallback } from '../three/ProspectAvatar3D';
import { usePerformanceTier } from '../three/PerformanceTierContext';
import { GlassButton, GlassCard } from '../ui';

interface VideoCallStudioViewProps {
  progress: Phase4StudioProgress;
  onSaveProgress: (next: Phase4StudioProgress) => void;
  onStartLiveVoice: (config: SessionConfig) => void;
  initialView?: 'lobby' | 'history';
  initialScenarioId?: string;
}

type InspectorTab = 'transcript' | 'profile' | 'notes' | 'coach';
type LiveStatus = 'connecting' | 'connected' | 'reconnecting' | 'error' | 'disconnected';

const CORE_SCENARIO_IDS = [
  'vs-appointment',
  'vs-high-ticket',
  'vs-dm-discovery',
  'vs-cold-call',
  'vs-negotiation',
];

const SCENARIO_DISPLAY_LABELS: Record<string, string> = {
  'vs-appointment': 'Appointment Setting',
  'vs-high-ticket': 'High Ticket Sales',
  'vs-dm-discovery': 'Discovery Call',
  'vs-cold-call': 'Cold Calling',
  'vs-negotiation': 'Negotiation',
};

const EMOTION_TONES: Record<StudioEmotion, string> = {
  Interest: 'text-[#1D4ED8] bg-[#EFF6FF] border-[#BFDBFE]',
  Curiosity: 'text-[#4338CA] bg-[#EEF2FF] border-[#C7D2FE]',
  Confusion: 'text-amber-800 bg-amber-50 border-amber-200',
  Hesitation: 'text-slate-700 bg-slate-100 border-slate-300',
  Frustration: 'text-rose-800 bg-rose-50 border-rose-200',
  Excitement: 'text-emerald-800 bg-emerald-50 border-emerald-200',
  Distrust: 'text-orange-800 bg-orange-50 border-orange-200',
  Uncertainty: 'text-slate-700 bg-slate-100 border-slate-300',
  Confidence: 'text-[#1D4ED8] bg-[#EFF6FF] border-[#BFDBFE]',
  Disengagement: 'text-slate-600 bg-slate-100 border-slate-300',
};

function formatClock(sec: number): string {
  const m = Math.floor(Math.max(0, sec) / 60);
  const s = Math.floor(Math.max(0, sec) % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function mergeUnique(base: string[], incoming?: string[]): string[] {
  if (!Array.isArray(incoming) || incoming.length === 0) return base;
  const set = new Set(base.map((x) => x.toLowerCase()));
  const next = [...base];
  for (const raw of incoming) {
    const item = String(raw || '').trim();
    if (item && !set.has(item.toLowerCase())) {
      set.add(item.toLowerCase());
      next.push(item);
    }
  }
  return next.slice(-14);
}

export const VideoCallStudioView: React.FC<VideoCallStudioViewProps> = ({
  progress,
  onSaveProgress,
  initialView = 'lobby',
  initialScenarioId,
}) => {
  const { tier } = usePerformanceTier();

  const coreScenarios = useMemo(
    () =>
      CORE_SCENARIO_IDS.map((id) => STUDIO_SCENARIOS.find((s) => s.id === id)).filter(
        Boolean
      ) as typeof STUDIO_SCENARIOS,
    []
  );

  // Lobby configuration — 5 core scenarios & 1 default lightweight avatar
  const [phase, setPhase] = useState<'lobby' | 'call' | 'review' | 'history'>(initialView);
  const [scenarioId, setScenarioId] = useState(
    initialScenarioId && CORE_SCENARIO_IDS.includes(initialScenarioId)
      ? initialScenarioId
      : coreScenarios[0]?.id || 'vs-appointment'
  );
  const [prospectId, setProspectId] = useState(STUDIO_PROSPECTS[0].id);
  const [difficulty, setDifficulty] = useState<StudioDifficulty>('Intermediate');
  const [use2DFallback, setUse2DFallback] = useState(false);

  useEffect(() => {
    if (initialView === 'history') setPhase('history');
    else if (initialView === 'lobby') setPhase((prev) => (prev === 'call' ? prev : 'lobby'));
  }, [initialView]);

  useEffect(() => {
    if (initialScenarioId && CORE_SCENARIO_IDS.includes(initialScenarioId)) {
      setScenarioId(initialScenarioId);
    }
  }, [initialScenarioId]);

  // Live call state
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('connecting');
  const [statusNote, setStatusNote] = useState('Preparing video call...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [micMuted, setMicMuted] = useState(false);
  const [micAvailable, setMicAvailable] = useState(false);
  const [camActive, setCamActive] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activity, setActivity] = useState<AvatarActivityState>('idle');
  const [emotion, setEmotion] = useState<StudioEmotion>('Curiosity');
  const [trust, setTrust] = useState(55);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('transcript');

  // Transcript, memory, notes & background coaching
  const [turns, setTurns] = useState<StudioTranscriptTurn[]>([]);
  const [liveUserCaption, setLiveUserCaption] = useState('');
  const [liveProspectCaption, setLiveProspectCaption] = useState('');
  const [fallbackDraft, setFallbackDraft] = useState('');
  const [memory, setMemory] = useState<ProspectMemoryState>(createEmptyMemory());
  const [notes, setNotes] = useState('');
  const [coachLog, setCoachLog] = useState<{ ts: string; emotionNote: string; coachTip?: string }[]>([]);

  // Review state
  const [reviewLoading, setReviewLoading] = useState(false);
  const [review, setReview] = useState<StudioCallReview | null>(null);

  // Live Call Diagnostics state (strictly real session metrics)
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [diagMicState, setDiagMicState] = useState<'idle' | 'live' | 'muted' | 'interrupted' | 'unavailable'>('idle');
  const [diagInputState, setDiagInputState] = useState<'closed' | 'running' | 'suspended' | 'error'>('closed');
  const [diagPlaybackState, setDiagPlaybackState] = useState<'closed' | 'running' | 'suspended' | 'blocked'>('closed');
  const [diagAiState, setDiagAiState] = useState<'idle' | 'listening' | 'waiting' | 'speaking' | 'error'>('idle');
  const [diagChunksSent, setDiagChunksSent] = useState(0);
  const [diagChunksPlayed, setDiagChunksPlayed] = useState(0);
  const [diagLastResponseAt, setDiagLastResponseAt] = useState<string>('—');
  const [diagReconnectAttempts, setDiagReconnectAttempts] = useState(0);
  const [diagServerResumes, setDiagServerResumes] = useState(0);
  const [diagQueuedSources, setDiagQueuedSources] = useState(0);

  // Mutable refs for real-time audio/WS callbacks (zero stale closures & zero GC leaks)
  const runTokenRef = useRef(0);
  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const videoElemRef = useRef<HTMLVideoElement | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const micSinkGainRef = useRef<GainNode | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const outputGainRef = useRef<GainNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef(0);
  const micMutedRef = useRef(false);
  const speakerOnRef = useRef(true);
  const aiSpeakingHoldRef = useRef<number | null>(null);
  const userSpeakingHoldRef = useRef<number | null>(null);
  const playbackFallbackTimerRef = useRef<number | null>(null);
  const responseWatchdogRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const autoReconnectAttemptsRef = useRef(0);
  const serverResumesRef = useRef(0);
  const intentionalCloseRef = useRef(false);
  const liveStatusRef = useRef<LiveStatus>('connecting');
  const awaitingAiResponseRef = useRef(false);
  const chunksSentRef = useRef(0);
  const chunksPlayedRef = useRef(0);
  const diagUiTickRef = useRef(0);

  const inputBufferRef = useRef('');
  const outputBufferRef = useRef('');
  const turnsRef = useRef<StudioTranscriptTurn[]>([]);
  const memoryRef = useRef<ProspectMemoryState>(createEmptyMemory());
  const startTimeRef = useRef(0);
  const elapsedRef = useRef(0);
  const emotionRef = useRef<StudioEmotion>('Curiosity');
  const trustRef = useRef(55);
  const lastCoachTurnCountRef = useRef(0);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const openLiveSocketRef = useRef<(isReconnect: boolean) => void>(() => {});

  const scenario = useMemo(
    () => coreScenarios.find((s) => s.id === scenarioId) || coreScenarios[0],
    [coreScenarios, scenarioId]
  );
  const prospect = useMemo(
    () => STUDIO_PROSPECTS.find((p) => p.id === prospectId) || STUDIO_PROSPECTS[0],
    [prospectId]
  );

  useEffect(() => {
    micMutedRef.current = micMuted;
  }, [micMuted]);

  useEffect(() => {
    liveStatusRef.current = liveStatus;
  }, [liveStatus]);

  useEffect(() => {
    speakerOnRef.current = speakerOn;
    if (outputGainRef.current && outputCtxRef.current) {
      outputGainRef.current.gain.setTargetAtTime(
        speakerOn ? 1 : 0,
        outputCtxRef.current.currentTime,
        0.02
      );
    }
  }, [speakerOn]);

  useEffect(() => {
    turnsRef.current = turns;
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, liveUserCaption, liveProspectCaption]);

  useEffect(() => {
    memoryRef.current = memory;
  }, [memory]);

  useEffect(() => {
    emotionRef.current = emotion;
  }, [emotion]);

  useEffect(() => {
    trustRef.current = trust;
  }, [trust]);

  useEffect(() => {
    elapsedRef.current = elapsedSec;
  }, [elapsedSec]);

  // Attach local camera stream whenever PiP video element mounts/updates
  useEffect(() => {
    if (videoElemRef.current && camStreamRef.current) {
      videoElemRef.current.srcObject = camStreamRef.current;
    }
  }, [camActive, phase]);

  // Call duration timer (runs while call phase is active & not closed)
  useEffect(() => {
    if (phase !== 'call' || (liveStatus !== 'connected' && liveStatus !== 'reconnecting')) return;
    const id = window.setInterval(() => {
      if (startTimeRef.current > 0) {
        setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }
      // Keep diagnostics counters lightly synced without per-chunk React re-renders
      setDiagChunksSent(chunksSentRef.current);
      setDiagChunksPlayed(chunksPlayedRef.current);
      setDiagQueuedSources(activeSourcesRef.current.size);
      if (inputCtxRef.current) {
        setDiagInputState(inputCtxRef.current.state as 'running' | 'suspended' | 'closed');
      }
      if (outputCtxRef.current) {
        setDiagPlaybackState(outputCtxRef.current.state as 'running' | 'suspended' | 'closed');
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, liveStatus]);

  // Resume suspended AudioContexts when user switches back to this browser tab
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      if (phase !== 'call' || intentionalCloseRef.current) return;
      if (inputCtxRef.current && inputCtxRef.current.state === 'suspended') {
        inputCtxRef.current
          .resume()
          .then(() => setDiagInputState('running'))
          .catch(() => setDiagInputState('suspended'));
      }
      if (outputCtxRef.current && outputCtxRef.current.state === 'suspended') {
        outputCtxRef.current
          .resume()
          .then(() => {
            setAudioBlocked(false);
            setDiagPlaybackState('running');
          })
          .catch(() => {
            setAudioBlocked(true);
            setDiagPlaybackState('blocked');
          });
      }
      // Clear stale speaking state if queued buffers elapsed while tab was hidden
      if (
        outputCtxRef.current &&
        activeSourcesRef.current.size > 0 &&
        outputCtxRef.current.currentTime > nextStartTimeRef.current + 0.5
      ) {
        activeSourcesRef.current.clear();
        setDiagQueuedSources(0);
        setActivity((prev) => (prev === 'speaking' ? 'idle' : prev));
        setDiagAiState((prev) => (prev === 'speaking' ? 'idle' : prev));
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [phase]);

  const clearResponseWatchdog = useCallback(() => {
    awaitingAiResponseRef.current = false;
    if (responseWatchdogRef.current) {
      window.clearTimeout(responseWatchdogRef.current);
      responseWatchdogRef.current = null;
    }
  }, []);

  const armResponseWatchdog = useCallback(() => {
    if (responseWatchdogRef.current) {
      window.clearTimeout(responseWatchdogRef.current);
    }
    awaitingAiResponseRef.current = true;
    setDiagAiState((prev) => (prev === 'speaking' ? prev : 'waiting'));
    responseWatchdogRef.current = window.setTimeout(() => {
      if (!awaitingAiResponseRef.current || intentionalCloseRef.current) return;
      if (liveStatusRef.current === 'connected') {
        setStatusNote('Waiting for AI response — speak clearly or click Reconnect if silent.');
        setDiagAiState('waiting');
      }
    }, 18_000);
  }, []);

  const stopAllPlayback = useCallback(() => {
    if (playbackFallbackTimerRef.current) {
      window.clearTimeout(playbackFallbackTimerRef.current);
      playbackFallbackTimerRef.current = null;
    }
    activeSourcesRef.current.forEach((src) => {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // ignore already stopped sources
      }
    });
    activeSourcesRef.current.clear();
    setDiagQueuedSources(0);
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setActivity((prev) => (prev === 'speaking' ? 'idle' : prev));
    setDiagAiState((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const stopCameraTracks = useCallback(() => {
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (videoElemRef.current) {
      videoElemRef.current.srcObject = null;
    }
    setCamActive(false);
  }, []);

  const closeSocketOnly = useCallback(() => {
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      try {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'close' }));
        }
        ws.close();
      } catch {
        // ignore close errors
      }
    }
  }, []);

  const teardownCall = useCallback(() => {
    clearResponseWatchdog();
    stopAllPlayback();
    if (aiSpeakingHoldRef.current) {
      window.clearTimeout(aiSpeakingHoldRef.current);
      aiSpeakingHoldRef.current = null;
    }
    if (userSpeakingHoldRef.current) {
      window.clearTimeout(userSpeakingHoldRef.current);
      userSpeakingHoldRef.current = null;
    }

    closeSocketOnly();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (micSourceRef.current) {
      try {
        micSourceRef.current.disconnect();
      } catch {
        // ignore
      }
      micSourceRef.current = null;
    }
    if (micSinkGainRef.current) {
      try {
        micSinkGainRef.current.disconnect();
      } catch {
        // ignore
      }
      micSinkGainRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => {
        t.onended = null;
        t.onmute = null;
        t.onunmute = null;
        t.stop();
      });
      micStreamRef.current = null;
    }
    setMicAvailable(false);
    setDiagMicState('idle');

    stopCameraTracks();

    if (inputCtxRef.current) {
      inputCtxRef.current.onstatechange = null;
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    setDiagInputState('closed');

    if (outputCtxRef.current) {
      outputCtxRef.current.onstatechange = null;
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    setDiagPlaybackState('closed');
    outputGainRef.current = null;
    outputAnalyserRef.current = null;
  }, [clearResponseWatchdog, closeSocketOnly, stopAllPlayback, stopCameraTracks]);

  // Guaranteed cleanup on unmount
  useEffect(() => {
    return () => {
      intentionalCloseRef.current = true;
      runTokenRef.current += 1;
      teardownCall();
    };
  }, [teardownCall]);

  const scheduleAudioChunk = useCallback(
    (base64Pcm24k: string) => {
      const ctx = outputCtxRef.current;
      const gain = outputGainRef.current;
      if (!ctx || !gain) return;

      clearResponseWatchdog();
      setDiagLastResponseAt(new Date().toLocaleTimeString());

      if (ctx.state === 'suspended') {
        ctx
          .resume()
          .then(() => {
            setAudioBlocked(false);
            setDiagPlaybackState('running');
          })
          .catch(() => {
            setAudioBlocked(true);
            setDiagPlaybackState('blocked');
          });
      }

      try {
        const float32 = pcm24Base64ToFloat32(base64Pcm24k);
        if (float32.length === 0) return;
        const buffer = ctx.createBuffer(1, float32.length, 24000);
        buffer.copyToChannel(float32, 0);

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(gain);

        // Guard against clock drift so playback queue can never stay stuck far ahead or behind
        const now = ctx.currentTime;
        if (nextStartTimeRef.current < now - 0.1 || nextStartTimeRef.current > now + 15) {
          nextStartTimeRef.current = now + 0.02;
        }
        const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
        nextStartTimeRef.current = startAt + buffer.duration;

        activeSourcesRef.current.add(source);
        chunksPlayedRef.current += 1;
        setActivity('speaking');
        setDiagAiState('speaking');
        if (aiSpeakingHoldRef.current) {
          window.clearTimeout(aiSpeakingHoldRef.current);
          aiSpeakingHoldRef.current = null;
        }

        // Safety timer in case onended is suppressed while browser tab is backgrounded
        if (playbackFallbackTimerRef.current) {
          window.clearTimeout(playbackFallbackTimerRef.current);
        }
        const remainingMs = Math.max(400, (nextStartTimeRef.current - now) * 1000 + 600);
        playbackFallbackTimerRef.current = window.setTimeout(() => {
          if (outputCtxRef.current && outputCtxRef.current.currentTime >= nextStartTimeRef.current - 0.05) {
            activeSourcesRef.current.clear();
            setDiagQueuedSources(0);
            setActivity((prev) => (prev === 'speaking' ? 'idle' : prev));
            setDiagAiState((prev) => (prev === 'speaking' ? 'idle' : prev));
          }
        }, remainingMs);

        source.onended = () => {
          source.onended = null;
          try {
            source.disconnect();
          } catch {
            // ignore
          }
          activeSourcesRef.current.delete(source);
          if (activeSourcesRef.current.size === 0) {
            aiSpeakingHoldRef.current = window.setTimeout(() => {
              if (activeSourcesRef.current.size === 0) {
                setActivity((prev) => (prev === 'speaking' ? 'idle' : prev));
                setDiagAiState((prev) => (prev === 'speaking' ? 'idle' : prev));
                setDiagQueuedSources(0);
              }
            }, 220);
          }
        };

        source.start(startAt);
      } catch {
        // Ignore individual malformed chunk without dropping call
      }
    },
    [clearResponseWatchdog]
  );

  const triggerBackgroundCoach = useCallback(
    (latestTurns: StudioTranscriptTurn[]) => {
      if (latestTurns.length < 2 || latestTurns.length === lastCoachTurnCountRef.current) return;
      lastCoachTurnCountRef.current = latestTurns.length;
      fetchPhase4LiveCoach({
        prospectName: prospect.name,
        personality: prospect.personality,
        scenarioTitle: SCENARIO_DISPLAY_LABELS[scenario.id] || scenario.title,
        currentEmotion: emotionRef.current,
        trustScore: trustRef.current,
        transcriptTurns: latestTurns.slice(-12).map((t) => ({ sender: t.sender, text: t.text })),
      })
        .then((res) => {
          if (res.emotion) setEmotion(res.emotion);
          if (typeof res.trustScore === 'number') {
            setTrust(Math.max(0, Math.min(100, Math.round(res.trustScore))));
          }
          if (res.emotionNote || res.coachTip) {
            setCoachLog((prev) => [
              ...prev,
              {
                ts: formatClock(elapsedRef.current),
                emotionNote: res.emotionNote,
                coachTip: res.coachTip,
              },
            ]);
          }
          if (res.memoryUpdate) {
            setMemory((prev) => ({
              previousStatements: mergeUnique(prev.previousStatements, res.memoryUpdate?.previousStatements),
              goals: mergeUnique(prev.goals, res.memoryUpdate?.goals),
              concerns: mergeUnique(prev.concerns, res.memoryUpdate?.concerns),
              questions: prev.questions,
              objections: mergeUnique(prev.objections, res.memoryUpdate?.objections),
              promises: prev.promises,
              timelines: mergeUnique(prev.timelines, res.memoryUpdate?.timelines),
              unresolvedIssues: prev.unresolvedIssues,
            }));
          }
        })
        .catch(() => {
          // Silently skip background coach hiccup so live voice stays uninterrupted
        });
    },
    [prospect.name, prospect.personality, scenario.id, scenario.title]
  );

  const commitTurn = useCallback(
    (sender: 'user' | 'prospect', text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const entry: StudioTranscriptTurn = {
        id: `${sender}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender,
        text: clean,
        timestampSec: Math.max(0, Math.floor((Date.now() - startTimeRef.current) / 1000)),
        emotion: sender === 'prospect' ? emotionRef.current : undefined,
      };
      const next = [...turnsRef.current, entry];
      turnsRef.current = next;
      setTurns(next);
      // Run side-effect outside setState updater to avoid duplicate calls in StrictMode
      if (sender === 'prospect') {
        triggerBackgroundCoach(next);
      }
    },
    [triggerBackgroundCoach]
  );

  const toggleCamera = useCallback(async () => {
    if (camActive) {
      stopCameraTracks();
      return;
    }
    setMediaNotice(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaNotice('Camera access is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      camStreamRef.current = stream;
      setCamActive(true);
      if (videoElemRef.current) {
        videoElemRef.current.srcObject = stream;
      }
    } catch {
      setMediaNotice('Camera permission was denied or no camera device was found. Audio call continues normally.');
      setCamActive(false);
    }
  }, [camActive, stopCameraTracks]);

  const toggleMic = useCallback(() => {
    if (!micAvailable) {
      setMediaNotice('Microphone is unavailable. Allow microphone permission in browser settings, or type below.');
      return;
    }
    setMicMuted((prev) => {
      const nextMuted = !prev;
      micMutedRef.current = nextMuted;
      setDiagMicState(nextMuted ? 'muted' : 'live');
      if (nextMuted) {
        // Tell Gemini Live the user stopped speaking so it can respond promptly
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          try {
            wsRef.current.send(JSON.stringify({ type: 'audioStreamEnd' }));
          } catch {
            // ignore
          }
        }
      } else {
        inputCtxRef.current?.resume().catch(() => {});
        outputCtxRef.current?.resume().catch(() => {});
      }
      return nextMuted;
    });
  }, [micAvailable]);

  const ensureInputCapture = useCallback(
    (micStream: MediaStream, myToken: number) => {
      // Reuse existing live capture pipeline if already running cleanly
      if (inputCtxRef.current && processorRef.current && inputCtxRef.current.state !== 'closed') {
        if (inputCtxRef.current.state === 'suspended') {
          inputCtxRef.current
            .resume()
            .then(() => setDiagInputState('running'))
            .catch(() => setDiagInputState('suspended'));
        }
        return;
      }
      try {
        const inCtx = createSafeAudioContext();
        inputCtxRef.current = inCtx;
        setDiagInputState(inCtx.state as 'running' | 'suspended' | 'closed');
        inCtx.onstatechange = () => {
          setDiagInputState(inCtx.state as 'running' | 'suspended' | 'closed');
        };
        if (inCtx.state === 'suspended') {
          inCtx.resume().catch(() => setDiagInputState('suspended'));
        }

        const src = inCtx.createMediaStreamSource(micStream);
        const proc = inCtx.createScriptProcessor(4096, 1, 1);
        // Zero-gain sink keeps ScriptProcessorNode active without ever causing mic echo
        const sinkGain = inCtx.createGain();
        sinkGain.gain.value = 0;

        // Retain strong refs so Chromium/WebKit never garbage-collects audio graph nodes
        micSourceRef.current = src;
        processorRef.current = proc;
        micSinkGainRef.current = sinkGain;

        src.connect(proc);
        proc.connect(sinkGain);
        sinkGain.connect(inCtx.destination);

        proc.onaudioprocess = (ev) => {
          if (myToken !== runTokenRef.current || micMutedRef.current) return;
          const ws = wsRef.current;
          if (!ws || ws.readyState !== WebSocket.OPEN) return;
          if (ws.bufferedAmount > 512_000) return;

          const samples = ev.inputBuffer.getChannelData(0);
          const rms = computeRmsEnergy(samples);
          if (rms > 0.022) {
            setActivity((prev) => (prev === 'speaking' ? prev : 'listening'));
            setDiagAiState((prev) => (prev === 'speaking' ? prev : 'listening'));
            if (userSpeakingHoldRef.current) {
              window.clearTimeout(userSpeakingHoldRef.current);
            }
            userSpeakingHoldRef.current = window.setTimeout(() => {
              setActivity((prev) => (prev === 'listening' ? 'idle' : prev));
              if (awaitingAiResponseRef.current) {
                setDiagAiState('waiting');
              } else {
                setDiagAiState((prev) => (prev === 'listening' ? 'idle' : prev));
              }
            }, 420);
            if (!awaitingAiResponseRef.current && liveStatusRef.current === 'connected') {
              armResponseWatchdog();
            }
          }

          const down = downsampleTo16k(samples, inCtx.sampleRate);
          try {
            ws.send(JSON.stringify({ type: 'audio', data: float32ToPcm16Base64(down) }));
            chunksSentRef.current += 1;
            const now = Date.now();
            if (now - diagUiTickRef.current > 2000) {
              diagUiTickRef.current = now;
              setDiagChunksSent(chunksSentRef.current);
            }
          } catch {
            // Socket close/error handler manages reconnection
          }
        };
      } catch {
        setMicAvailable(false);
        setDiagMicState('unavailable');
        setDiagInputState('error');
        setMediaNotice('Audio capture setup failed in this browser. Type below to send messages.');
      }
    },
    [armResponseWatchdog]
  );

  const scheduleAutoReconnect = useCallback((reason: string) => {
    if (intentionalCloseRef.current) return;
    if (autoReconnectAttemptsRef.current >= 3) {
      setLiveStatus('disconnected');
      setStatusNote(`Disconnected after 3 reconnect attempts (${reason}). Click Reconnect to continue from saved memory.`);
      setDiagAiState('error');
      return;
    }
    if (reconnectTimerRef.current) return;
    const nextAttempt = autoReconnectAttemptsRef.current + 1;
    autoReconnectAttemptsRef.current = nextAttempt;
    setDiagReconnectAttempts(nextAttempt);
    const delayMs = nextAttempt === 1 ? 1200 : nextAttempt === 2 ? 2500 : 4500;
    setLiveStatus('reconnecting');
    setStatusNote(`Connection interrupted — reconnecting (${nextAttempt}/3)...`);
    reconnectTimerRef.current = window.setTimeout(() => {
      reconnectTimerRef.current = null;
      if (intentionalCloseRef.current) return;
      openLiveSocketRef.current(true);
    }, delayMs);
  }, []);

  const openLiveSocket = useCallback(
    (isReconnect: boolean) => {
      if (intentionalCloseRef.current) return;
      const myToken = ++runTokenRef.current;
      closeSocketOnly();
      clearResponseWatchdog();

      setLiveStatus(isReconnect ? 'reconnecting' : 'connecting');
      setStatusNote(isReconnect ? 'Reconnecting to Gemini Live with call memory...' : 'Connecting to Gemini Live...');
      if (!isReconnect) setErrorMsg(null);

      // Ensure output AudioContext exists and stays awake across reconnects
      if (!outputCtxRef.current || outputCtxRef.current.state === 'closed') {
        try {
          const outCtx = createSafeAudioContext(24000);
          const gain = outCtx.createGain();
          gain.gain.value = speakerOnRef.current ? 1 : 0;
          const analyser = outCtx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.55;
          gain.connect(analyser);
          analyser.connect(outCtx.destination);
          outputCtxRef.current = outCtx;
          outputGainRef.current = gain;
          outputAnalyserRef.current = analyser;
          nextStartTimeRef.current = outCtx.currentTime;
          setDiagPlaybackState(outCtx.state as 'running' | 'suspended' | 'closed');
          outCtx.onstatechange = () => {
            setDiagPlaybackState(outCtx.state as 'running' | 'suspended' | 'closed');
          };
          if (outCtx.state === 'suspended') {
            outCtx.resume().catch(() => {
              setAudioBlocked(true);
              setDiagPlaybackState('blocked');
            });
          }
        } catch {
          setAudioBlocked(true);
          setDiagPlaybackState('blocked');
        }
      } else if (outputCtxRef.current.state === 'suspended') {
        outputCtxRef.current.resume().catch(() => setAudioBlocked(true));
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/api/live`);
      wsRef.current = ws;

      ws.onopen = async () => {
        if (myToken !== runTokenRef.current) {
          ws.close();
          return;
        }
        const authToken = await auth.currentUser?.getIdToken().catch(() => null);
        if (myToken !== runTokenRef.current || ws.readyState !== WebSocket.OPEN) {
          ws.close();
          return;
        }
        ws.send(
          JSON.stringify({
            type: 'init',
            authToken: authToken || undefined,
            config: {
              industry: prospect.industry,
              market: prospect.accent === 'american' ? 'US' : 'UK',
              currency: prospect.accent === 'american' ? 'USD' : 'GBP',
              offerPrice: scenario.id === 'vs-high-ticket' ? 12000 : 4500,
              personality: prospect.personality,
              difficulty,
              scenario: `${SCENARIO_DISPLAY_LABELS[scenario.id] || scenario.title}: ${scenario.context}`,
              objective: scenario.objective,
              objectionType: prospect.objections[0] || 'Natural mix',
              drillFocus: 'video_call_studio',
              accent: prospect.accent,
              gender:
                prospect.id === 'pro-friendly' ||
                prospect.id === 'pro-skeptical' ||
                prospect.id === 'pro-talkative' ||
                prospect.id === 'pro-indecisive' ||
                prospect.id === 'pro-experienced'
                  ? 'female'
                  : 'male',
              voiceName:
                prospect.id === 'pro-friendly' ||
                prospect.id === 'pro-skeptical' ||
                prospect.id === 'pro-indecisive'
                  ? 'Kore'
                  : prospect.id === 'pro-talkative' || prospect.id === 'pro-experienced'
                  ? 'Zephyr'
                  : prospect.accent === 'british'
                  ? 'Charon'
                  : 'Puck',
              voicePersonality:
                prospect.personality === 'Friendly'
                  ? 'Warm'
                  : prospect.personality === 'Skeptical'
                  ? 'Skeptical'
                  : 'Calm',
              prospect: {
                fullName: prospect.name,
                age: 38,
                occupation: prospect.role,
                location: prospect.accent === 'american' ? 'Austin' : 'London',
                decisionMakingStyle: prospect.decisionProcess,
                previousExperiences: prospect.previousExperiences,
                personalGoals: prospect.goals,
                personalProblems: prospect.problems,
                financialConcerns: prospect.budgetContext,
                hiddenBackstory: prospect.background,
                hiddenObjections: prospect.objections,
                openingLineForCloser: scenario.starterPrompt,
              },
              conversationHistory: isReconnect
                ? turnsRef.current.slice(-24).map((t) => ({ sender: t.sender, text: t.text }))
                : [],
              prospectMemory: isReconnect ? memoryRef.current : undefined,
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
          if (!isReconnect) {
            startTimeRef.current = Date.now();
            setElapsedSec(0);
          }
          autoReconnectAttemptsRef.current = 0;
          setErrorMsg(null);
          setLiveStatus('connected');
          setDiagAiState('idle');
          setStatusNote(isReconnect ? 'Reconnected — prospect memory preserved' : 'Live Gemini Audio Connected');

          if (micStreamRef.current) {
            const liveTrack = micStreamRef.current.getAudioTracks().find((t) => t.readyState === 'live');
            if (liveTrack) {
              ensureInputCapture(micStreamRef.current, myToken);
              setDiagMicState(micMutedRef.current ? 'muted' : 'live');
            } else {
              setMicAvailable(false);
              setDiagMicState('interrupted');
            }
          }
          return;
        }

        if (msg.type === 'reconnecting') {
          setLiveStatus('reconnecting');
          setStatusNote(msg.reason || 'Refreshing live Gemini session...');
          return;
        }

        if (msg.type === 'resumed') {
          serverResumesRef.current += 1;
          setDiagServerResumes(serverResumesRef.current);
          autoReconnectAttemptsRef.current = 0;
          setErrorMsg(null);
          setLiveStatus('connected');
          setDiagAiState('idle');
          setStatusNote('Session refreshed seamlessly — conversation memory kept');
          if (micStreamRef.current) {
            ensureInputCapture(micStreamRef.current, myToken);
          }
          return;
        }

        if (msg.type === 'goAway') {
          setStatusNote(`Refreshing live session (${msg.timeLeft || 'rotating'})...`);
          return;
        }

        if (msg.type === 'audio' && typeof msg.data === 'string') {
          scheduleAudioChunk(msg.data);
          return;
        }

        if (msg.type === 'inputTranscript' && typeof msg.text === 'string') {
          if (outputBufferRef.current.trim()) {
            commitTurn('prospect', outputBufferRef.current);
            outputBufferRef.current = '';
            setLiveProspectCaption('');
          }
          inputBufferRef.current += msg.text;
          setLiveUserCaption(inputBufferRef.current);
          return;
        }

        if (msg.type === 'outputTranscript' && typeof msg.text === 'string') {
          clearResponseWatchdog();
          setDiagLastResponseAt(new Date().toLocaleTimeString());
          if (inputBufferRef.current.trim()) {
            commitTurn('user', inputBufferRef.current);
            inputBufferRef.current = '';
            setLiveUserCaption('');
          }
          outputBufferRef.current += msg.text;
          setLiveProspectCaption(outputBufferRef.current);
          return;
        }

        if (msg.type === 'interrupted') {
          stopAllPlayback();
          if (outputBufferRef.current.trim()) {
            commitTurn('prospect', outputBufferRef.current);
            outputBufferRef.current = '';
            setLiveProspectCaption('');
          }
          return;
        }

        if (msg.type === 'turnComplete') {
          clearResponseWatchdog();
          setDiagLastResponseAt(new Date().toLocaleTimeString());
          if (inputBufferRef.current.trim()) {
            commitTurn('user', inputBufferRef.current);
            inputBufferRef.current = '';
            setLiveUserCaption('');
          }
          if (outputBufferRef.current.trim()) {
            commitTurn('prospect', outputBufferRef.current);
            outputBufferRef.current = '';
            setLiveProspectCaption('');
          }
          if (activeSourcesRef.current.size === 0) {
            setActivity((prev) => (prev === 'speaking' ? 'idle' : prev));
            setDiagAiState('idle');
          }
          return;
        }

        if (msg.type === 'error') {
          clearResponseWatchdog();
          const errText = msg.message || 'Gemini Live connection error.';
          setErrorMsg(errText);
          setDiagAiState('error');
          setLiveStatus('error');
          setStatusNote('Connection error');
          return;
        }

        if (msg.type === 'closed') {
          clearResponseWatchdog();
          if (!intentionalCloseRef.current) {
            if (msg.canReconnect !== false && autoReconnectAttemptsRef.current < 3) {
              scheduleAutoReconnect(msg.reason || 'session closed');
            } else {
              setLiveStatus('disconnected');
              setStatusNote(msg.reason || 'Call disconnected');
              setDiagAiState('idle');
            }
          }
        }
      };

      ws.onerror = () => {
        if (myToken !== runTokenRef.current || intentionalCloseRef.current) return;
        setErrorMsg('Live audio connection dropped. Checking reconnection...');
        setDiagAiState('error');
      };

      ws.onclose = () => {
        if (myToken !== runTokenRef.current || intentionalCloseRef.current) return;
        clearResponseWatchdog();
        if (autoReconnectAttemptsRef.current < 3) {
          scheduleAutoReconnect('network closed');
        } else {
          setLiveStatus((prev) => (prev === 'error' ? prev : 'disconnected'));
          setStatusNote('Call disconnected. Click Reconnect to continue with memory.');
        }
      };
    },
    [
      clearResponseWatchdog,
      closeSocketOnly,
      commitTurn,
      difficulty,
      ensureInputCapture,
      prospect,
      scenario,
      scheduleAudioChunk,
      scheduleAutoReconnect,
      stopAllPlayback,
    ]
  );

  useEffect(() => {
    openLiveSocketRef.current = openLiveSocket;
  }, [openLiveSocket]);

  const reconnectPreservingCall = useCallback(() => {
    intentionalCloseRef.current = false;
    autoReconnectAttemptsRef.current = 0;
    setDiagReconnectAttempts(0);
    setErrorMsg(null);
    openLiveSocket(turnsRef.current.length > 0);
  }, [openLiveSocket]);

  const startLiveVideoCall = useCallback(async () => {
    const myToken = ++runTokenRef.current;
    intentionalCloseRef.current = false;
    teardownCall();

    setPhase('call');
    setInspectorTab('transcript');
    setLiveStatus('connecting');
    setStatusNote('Requesting microphone & speaker...');
    setErrorMsg(null);
    setMediaNotice(null);
    setAudioBlocked(false);
    setMicMuted(false);
    micMutedRef.current = false;
    setSpeakerOn(true);
    setElapsedSec(0);
    setTurns([]);
    turnsRef.current = [];
    setLiveUserCaption('');
    setLiveProspectCaption('');
    setFallbackDraft('');
    setCoachLog([]);
    setNotes('');
    setReview(null);
    lastCoachTurnCountRef.current = 0;
    inputBufferRef.current = '';
    outputBufferRef.current = '';
    autoReconnectAttemptsRef.current = 0;
    serverResumesRef.current = 0;
    chunksSentRef.current = 0;
    chunksPlayedRef.current = 0;
    setDiagReconnectAttempts(0);
    setDiagServerResumes(0);
    setDiagChunksSent(0);
    setDiagChunksPlayed(0);
    setDiagQueuedSources(0);
    setDiagLastResponseAt('—');
    setDiagAiState('idle');
    setDiagMicState('idle');

    const initialEmotion: StudioEmotion =
      prospect.personality === 'Skeptical' ? 'Hesitation' : 'Curiosity';
    const initialTrust =
      prospect.personality === 'Skeptical' ? 42 : prospect.personality === 'Friendly' ? 68 : 55;
    setEmotion(initialEmotion);
    setTrust(initialTrust);
    const initialMemory = {
      ...createEmptyMemory(),
      goals: [...prospect.goals.slice(0, 1)],
      concerns: [...prospect.currentConcerns.slice(0, 1)],
    };
    setMemory(initialMemory);
    memoryRef.current = initialMemory;

    // 1. Request microphone access (graceful text fallback if denied)
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Browser media API unavailable.');
      }
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      if (myToken !== runTokenRef.current) {
        micStream.getTracks().forEach((t) => t.stop());
        return;
      }
      // Listen for mid-call mic interruption (headset unplugged, OS revocation)
      micStream.getAudioTracks().forEach((track) => {
        track.onended = () => {
          setMicAvailable(false);
          setDiagMicState('interrupted');
          setMediaNotice('Microphone disconnected during call. Reconnect your mic or type messages below.');
        };
        track.onmute = () => {
          setDiagMicState('interrupted');
        };
        track.onunmute = () => {
          setDiagMicState(micMutedRef.current ? 'muted' : 'live');
        };
      });
      micStreamRef.current = micStream;
      setMicAvailable(true);
      setDiagMicState('live');
    } catch {
      if (myToken !== runTokenRef.current) return;
      setMicAvailable(false);
      setDiagMicState('unavailable');
      setMediaNotice('Microphone permission denied or no mic detected. You can still type messages below to talk with the live AI prospect.');
    }

    // 2. Optionally request camera preview without blocking the call if denied
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (myToken !== runTokenRef.current) {
          camStream.getTracks().forEach((t) => t.stop());
          return;
        }
        camStreamRef.current = camStream;
        setCamActive(true);
        if (videoElemRef.current) {
          videoElemRef.current.srcObject = camStream;
        }
      }
    } catch {
      setCamActive(false);
    }

    if (myToken !== runTokenRef.current) return;

    // 3. Open Gemini Live WebSocket session
    openLiveSocket(false);
  }, [openLiveSocket, prospect, teardownCall]);

  const handleSendFallbackText = (e: React.FormEvent) => {
    e.preventDefault();
    const text = fallbackDraft.trim();
    if (!text || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    if (outputBufferRef.current.trim()) {
      commitTurn('prospect', outputBufferRef.current);
      outputBufferRef.current = '';
      setLiveProspectCaption('');
    }
    commitTurn('user', text);
    armResponseWatchdog();
    wsRef.current.send(JSON.stringify({ type: 'text', text }));
    setFallbackDraft('');
  };

  const handleEndCall = async () => {
    intentionalCloseRef.current = true;
    runTokenRef.current += 1;

    // Flush buffered partial captions before closing
    const finalTurns = [...turnsRef.current];
    if (inputBufferRef.current.trim()) {
      finalTurns.push({
        id: `user-end-${Date.now()}`,
        sender: 'user',
        text: inputBufferRef.current.trim(),
        timestampSec: elapsedRef.current,
      });
    }
    if (outputBufferRef.current.trim()) {
      finalTurns.push({
        id: `pro-end-${Date.now()}`,
        sender: 'prospect',
        text: outputBufferRef.current.trim(),
        timestampSec: elapsedRef.current,
        emotion: emotionRef.current,
      });
    }
    const callDuration = elapsedRef.current;

    teardownCall();

    const userCount = finalTurns.filter((t) => t.sender === 'user').length;
    if (userCount === 0) {
      setPhase('lobby');
      return;
    }

    setTurns(finalTurns);
    setReviewLoading(true);
    setErrorMsg(null);
    setPhase('review');
    try {
      const result = await generatePhase4CallReview({
        prospect,
        scenario,
        difficulty,
        transcriptTurns: finalTurns,
        notes,
      });
      setReview(result);
      onSaveProgress({
        sessions: [
          ...progress.sessions,
          {
            id: `vs-${Date.now()}`,
            scenarioTitle: SCENARIO_DISPLAY_LABELS[scenario.id] || scenario.title,
            prospectName: prospect.name,
            personality: prospect.personality,
            difficulty,
            durationSec: callDuration,
            overallScore: Math.round(result.overallScore),
            finalEmotion: emotionRef.current,
            createdAt: new Date().toISOString(),
            review: result,
          },
        ].slice(-30),
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate post-call review.');
    } finally {
      setReviewLoading(false);
    }
  };

  // ── CALL HISTORY ──
  if (phase === 'history') {
    const ordered = [...progress.sessions].reverse();
    const totalSec = ordered.reduce((sum, s) => sum + (s.durationSec || 0), 0);
    const avgScore =
      ordered.length > 0
        ? Math.round(ordered.reduce((sum, s) => sum + (s.overallScore || 0), 0) / ordered.length)
        : null;

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
              Live Video Sales Call Studio
            </p>
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">Video Call History</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton type="button" variant="glass" onClick={() => setPhase('lobby')}>
              Back to Studio Lobby
            </GlassButton>
            <GlassButton type="button" onClick={startLiveVideoCall}>
              <Video className="w-4 h-4" />
              <span>Start Video Call</span>
            </GlassButton>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <GlassCard className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Total video calls</p>
            <p className="font-mono text-2xl font-bold text-[#0F172A] mt-1 tabular-nums">{ordered.length}</p>
          </GlassCard>
          <GlassCard className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Practice duration</p>
            <p className="font-mono text-2xl font-bold text-[#0F172A] mt-1 tabular-nums">{formatClock(totalSec)}</p>
          </GlassCard>
          <GlassCard className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Average call score</p>
            <p className="font-mono text-2xl font-bold text-[#2563EB] mt-1 tabular-nums">
              {avgScore !== null ? `${avgScore}/100` : '—'}
            </p>
          </GlassCard>
        </div>

        {ordered.length === 0 ? (
          <GlassCard className="p-10 text-center space-y-3">
            <p className="font-display text-base font-bold text-[#0F172A]">No saved video calls yet</p>
            <p className="text-xs text-[#475569] max-w-md mx-auto">
              Complete a live video sales call and click End &amp; Review to save your real transcript review here.
            </p>
            <GlassButton type="button" onClick={() => setPhase('lobby')}>
              Choose a scenario
            </GlassButton>
          </GlassCard>
        ) : (
          <div className="space-y-2.5">
            {ordered.map((s) => (
              <GlassCard
                key={s.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] truncate">{s.scenarioTitle}</p>
                  <p className="text-xs text-[#475569]">
                    {s.prospectName} ({s.personality}) · {s.difficulty} · {formatClock(s.durationSec)} ·{' '}
                    {new Date(s.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-lg font-bold text-[#2563EB] tabular-nums">
                    {s.overallScore}/100
                  </span>
                  <GlassButton
                    type="button"
                    size="sm"
                    variant="glass"
                    onClick={() => {
                      setReview(s.review);
                      setPhase('review');
                    }}
                  >
                    Open Review
                  </GlassButton>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── LOBBY ──
  if (phase === 'lobby') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <GlassCard className="p-6 sm:p-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                <Video className="w-4 h-4" />
                <span>Live Video Sales Call Studio</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                Real-Time Voice &amp; 3D Avatar Call Simulator
              </h1>
              <p className="text-sm text-[#475569] max-w-2xl">
                Speak naturally with a live AI prospect powered by Gemini Live audio, synced to a
                lightweight local 3D avatar with facial expressions, live transcript, webcam preview,
                and post-call coaching review.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <GlassButton type="button" variant="glass" onClick={() => setPhase('history')}>
                <span>Call History ({progress.sessions.length})</span>
              </GlassButton>
              <GlassButton type="button" onClick={startLiveVideoCall}>
                <Video className="w-4 h-4" />
                <span>Start Live Video Call</span>
              </GlassButton>
            </div>
          </div>

          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/75 px-4 py-3 flex items-start gap-2.5 text-xs text-[#1E3A8A]">
            <Shield className="w-4 h-4 shrink-0 mt-0.5 text-[#2563EB]" />
            <p className="leading-relaxed">
              <strong>How it works:</strong> Real-time spoken dialogue comes directly from Gemini
              Live (16 kHz mic input, 24 kHz audio playback). Your webcam preview stays strictly
              local in your browser and stops immediately when the call ends. The 3D prospect avatar
              is rendered locally in WebGL with mouth movement driven directly by live audio energy
              — with an automatic 2D portrait fallback if WebGL is unavailable.
            </p>
          </div>
        </GlassCard>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Scenario selector (3 focused working scenarios) */}
          <GlassCard className="md:col-span-7 p-5 space-y-4">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">1. Choose call scenario</h2>
            <div className="space-y-2.5">
              {coreScenarios.map((sc) => {
                const active = sc.id === scenarioId;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setScenarioId(sc.id)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]'
                        : 'bg-white/80 border-slate-200 text-[#334155] hover:bg-white'
                    }`}
                  >
                    <p className="font-bold text-sm">
                      {SCENARIO_DISPLAY_LABELS[sc.id] || sc.title}
                    </p>
                    <p className="mt-1 text-[#475569] leading-relaxed">{sc.context}</p>
                    <p className="mt-1 text-[11px] font-medium text-[#2563EB]">
                      Goal: {sc.objective}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Prospect Persona
                </label>
                <select
                  value={prospectId}
                  onChange={(e) => setProspectId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                >
                  {STUDIO_PROSPECTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.personality} ({p.accent === 'american' ? 'US' : 'UK'})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as StudioDifficulty)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                  <option>Expert</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={use2DFallback}
                onChange={(e) => setUse2DFallback(e.target.checked)}
              />
              <span>Use lightweight 2D portrait instead of 3D WebGL avatar</span>
            </label>
          </GlassCard>

          {/* Lightweight 2D Lobby Preview (keeps WebGL context reserved for live call) */}
          <div className="md:col-span-5 space-y-4">
            <GlassCard className="overflow-hidden p-0">
              <div className="h-56">
                <ProspectAvatarFallback
                  style={prospect.avatarStyle}
                  prospectName={prospect.name}
                  emotion="Curiosity"
                  activity="idle"
                  reason="3D opens on call start"
                />
              </div>
              <div className="p-4 space-y-1 text-xs bg-white/80">
                <p className="font-bold text-[#0F172A]">
                  {prospect.name} · {prospect.role}
                </p>
                <p className="text-[#475569]">{prospect.background}</p>
              </div>
            </GlassCard>

            {progress.sessions.length > 0 ? (
              <GlassCard className="p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  Recent Saved Reviews ({progress.sessions.length})
                </p>
                {[...progress.sessions]
                  .reverse()
                  .slice(0, 3)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setReview(s.review);
                        setPhase('review');
                      }}
                      className="w-full text-left rounded-lg border border-slate-200 bg-white/80 p-2.5 text-xs flex items-center justify-between hover:border-[#2563EB]/40 cursor-pointer"
                    >
                      <div className="truncate pr-2">
                        <p className="font-semibold text-[#0F172A] truncate">{s.scenarioTitle}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {s.prospectName} · {formatClock(s.durationSec)}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-[#2563EB] shrink-0">
                        {s.overallScore}
                      </span>
                    </button>
                  ))}
              </GlassCard>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  // ── POST-CALL REVIEW ──
  if (phase === 'review') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
              Post-Call Performance Review
            </p>
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">
              {SCENARIO_DISPLAY_LABELS[scenario.id] || scenario.title} · {prospect.name}
            </h1>
          </div>
          <GlassButton type="button" variant="glass" onClick={() => setPhase('lobby')}>
            Back to Studio Lobby
          </GlassButton>
        </div>

        {reviewLoading ? (
          <GlassCard className="p-10 text-center space-y-3">
            <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] mx-auto" />
            <p className="text-sm font-medium text-[#475569]">
              Evaluating your real live call transcript and notes...
            </p>
          </GlassCard>
        ) : errorMsg ? (
          <GlassCard className="p-6 text-sm text-rose-700 bg-rose-50 border-rose-200">{errorMsg}</GlassCard>
        ) : review ? (
          <div className="space-y-5">
            <GlassCard className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <p className="text-xs font-semibold text-[#64748B]">Summary</p>
                <p className="text-sm text-[#0F172A] leading-relaxed">{review.summary}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] uppercase tracking-wide text-[#64748B]">Score</p>
                <p className="font-mono text-3xl font-bold text-[#2563EB] tabular-nums">
                  {Math.round(review.overallScore)}/100
                </p>
              </div>
            </GlassCard>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <GlassCard className="p-5 space-y-2.5 text-xs">
                <h3 className="font-display text-sm font-bold text-[#0F172A]">Strongest moments</h3>
                {review.strongestMoments.map((m, i) => (
                  <div key={i} className="rounded-lg border border-emerald-200 bg-emerald-50/75 p-3 space-y-1">
                    <span className="font-mono font-bold text-emerald-800">[{m.timestamp}]</span>
                    <p className="italic text-[#0F172A]">&ldquo;{m.quote}&rdquo;</p>
                    <p className="text-[#334155]">{m.note}</p>
                  </div>
                ))}
              </GlassCard>

              <GlassCard className="p-5 space-y-2.5 text-xs">
                <h3 className="font-display text-sm font-bold text-[#0F172A]">Areas to sharpen</h3>
                {review.weakResponses.length === 0 ? (
                  <p className="text-[#64748B]">No major weak responses flagged.</p>
                ) : (
                  review.weakResponses.map((w, i) => (
                    <div key={i} className="rounded-lg border border-amber-200 bg-amber-50/75 p-3 space-y-1">
                      <span className="font-mono font-bold text-amber-800">[{w.timestamp}]</span>
                      <p className="italic text-[#0F172A]">&ldquo;{w.quote}&rdquo;</p>
                      <p className="text-[#334155]">{w.issue}</p>
                    </div>
                  ))
                )}
              </GlassCard>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                { label: 'Listening', text: review.listeningPerformance },
                { label: 'Objection handling', text: review.objectionHandling },
                { label: 'Communication', text: review.communicationFeedback },
                { label: 'Emotional intelligence', text: review.emotionalIntelligence },
              ].map((item) => (
                <GlassCard key={item.label} className="p-4 space-y-1">
                  <p className="font-bold text-[#0F172A]">{item.label}</p>
                  <p className="text-[#475569] leading-relaxed">{item.text}</p>
                </GlassCard>
              ))}
            </div>

            <GlassCard className="p-5 space-y-2 text-xs">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                Recommended next improvements
              </h3>
              <ul className="space-y-1 text-[#334155]">
                {review.recommendedImprovements.map((r, i) => (
                  <li key={i}>· {r}</li>
                ))}
              </ul>
            </GlassCard>
          </div>
        ) : null}
      </div>
    );
  }

  // ── ACTIVE TWO-PERSON LIVE VIDEO CALL ──
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT / MAIN STAGE */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-[#E6ECF5] shadow-md h-[440px] sm:h-[520px]">
            {use2DFallback ? (
              <ProspectAvatarFallback
                style={prospect.avatarStyle}
                prospectName={prospect.name}
                emotion={emotion}
                activity={activity}
              />
            ) : (
              <ProspectAvatar3D
                tier={tier}
                style={prospect.avatarStyle}
                prospectName={prospect.name}
                emotion={emotion}
                activity={activity}
                speakingAnalyserRef={outputAnalyserRef}
              />
            )}

            {/* Solid translucent HUD badges (NO backdrop-blur over active WebGL canvas) */}
            <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="bg-white/92 border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-[#0F172A]">{prospect.name}</span>
                <span className="text-[#64748B] hidden sm:inline">{prospect.role}</span>
                <span className={`px-2 py-0.5 rounded-md border font-semibold text-[11px] ${EMOTION_TONES[emotion]}`}>
                  {emotion}
                </span>
                <span className="text-[11px] font-medium text-[#475569] capitalize">
                  {activity}
                </span>
              </div>

              <div className="bg-white/92 border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm flex items-center gap-2.5 text-xs font-mono tabular-nums text-[#0F172A]">
                <span
                  className={`font-sans font-semibold text-[11px] ${
                    liveStatus === 'connected'
                      ? 'text-emerald-700'
                      : liveStatus === 'reconnecting'
                      ? 'text-amber-700'
                      : liveStatus === 'error'
                      ? 'text-rose-700'
                      : 'text-[#2563EB]'
                  }`}
                >
                  {liveStatus === 'connected'
                    ? 'Live'
                    : liveStatus === 'reconnecting'
                    ? 'Reconnecting…'
                    : liveStatus === 'connecting'
                    ? 'Connecting…'
                    : liveStatus}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                  {formatClock(elapsedSec)}
                </span>
                <span className="text-[#475569]">Trust {trust}</span>
              </div>
            </div>

            {/* Bottom-left live caption overlay when speaking */}
            {liveProspectCaption || liveUserCaption ? (
              <div className="absolute bottom-3 left-3 max-w-[64%] bg-white/92 border border-slate-200 rounded-xl px-3.5 py-2 shadow-sm text-xs text-[#0F172A] pointer-events-none">
                <span className="font-semibold text-[#2563EB] mr-1.5">
                  {liveProspectCaption ? `${prospect.name}:` : 'You:'}
                </span>
                <span>{liveProspectCaption || liveUserCaption}</span>
              </div>
            ) : null}

            {/* User PiP Webcam Preview (bottom-right) */}
            <div className="absolute bottom-3 right-3 w-36 h-24 sm:w-44 sm:h-28 rounded-xl overflow-hidden border-2 border-white shadow-md bg-slate-200 flex items-center justify-center">
              {camActive ? (
                <video
                  ref={videoElemRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-[#475569] text-[11px]">
                  <CameraOff className="w-4 h-4" />
                  <span>Camera off</span>
                </div>
              )}
              <span className="absolute bottom-1 left-1.5 text-[10px] font-semibold bg-white/90 text-[#0F172A] px-1.5 rounded">
                You (local)
              </span>
            </div>
          </div>

          {/* Meeting Controls Bar */}
          <GlassCard className="p-3.5 space-y-2.5">
            {audioBlocked ? (
              <div className="flex items-center justify-between gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                <span>Browser paused audio playback. Click to unmute prospect voice.</span>
                <GlassButton
                  type="button"
                  size="sm"
                  onClick={() => {
                    outputCtxRef.current?.resume().then(() => setAudioBlocked(false)).catch(() => {});
                  }}
                >
                  Enable Audio
                </GlassButton>
              </div>
            ) : null}

            {mediaNotice ? (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-2">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{mediaNotice}</span>
              </p>
            ) : null}

            {errorMsg ? (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <GlassButton
                  type="button"
                  variant={micAvailable && !micMuted ? 'emerald' : 'glass'}
                  onClick={toggleMic}
                  title={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                >
                  {micAvailable && !micMuted ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  <span>{micAvailable ? (micMuted ? 'Muted' : 'Mic Live') : 'No Mic'}</span>
                </GlassButton>

                <GlassButton
                  type="button"
                  variant={camActive ? 'primary' : 'glass'}
                  onClick={toggleCamera}
                  title={camActive ? 'Turn camera off' : 'Turn camera on'}
                >
                  {camActive ? <Camera className="w-4 h-4" /> : <CameraOff className="w-4 h-4" />}
                  <span>{camActive ? 'Cam On' : 'Cam Off'}</span>
                </GlassButton>

                <GlassButton
                  type="button"
                  variant="glass"
                  onClick={() => setSpeakerOn((s) => !s)}
                  title={speakerOn ? 'Mute speaker' : 'Unmute speaker'}
                >
                  {speakerOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </GlassButton>

                <GlassButton
                  type="button"
                  variant="glass"
                  onClick={() => setUse2DFallback((v) => !v)}
                >
                  <span>{use2DFallback ? 'Switch to 3D' : '2D Fallback'}</span>
                </GlassButton>
                <GlassButton
                  type="button"
                  variant={showDiagnostics ? 'primary' : 'glass'}
                  onClick={() => setShowDiagnostics((v) => !v)}
                  title="Show live call diagnostics"
                >
                  <Activity className="w-4 h-4" />
                  <span className="hidden sm:inline">Diagnostics</span>
                </GlassButton>
              </div>

              <div className="flex items-center gap-2">
                {liveStatus === 'error' || liveStatus === 'disconnected' ? (
                  <GlassButton type="button" variant="glass" onClick={reconnectPreservingCall}>
                    Reconnect
                  </GlassButton>
                ) : null}
                <GlassButton type="button" variant="danger" onClick={handleEndCall}>
                  <PhoneOff className="w-4 h-4" />
                  <span>End &amp; Review</span>
                </GlassButton>
              </div>
            </div>

            {/* Optional text backup sent directly into the live Gemini Live session */}
            <form onSubmit={handleSendFallbackText} className="flex items-center gap-2 pt-2 border-t border-slate-200/75">
              <input
                type="text"
                value={fallbackDraft}
                onChange={(e) => setFallbackDraft(e.target.value)}
                disabled={liveStatus !== 'connected'}
                placeholder={
                  micAvailable
                    ? 'Optional text message into live call (or just speak naturally)...'
                    : 'Type a message to speak with the live AI prospect...'
                }
                className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
              />
              <GlassButton
                type="submit"
                size="sm"
                variant="glass"
                disabled={liveStatus !== 'connected' || !fallbackDraft.trim()}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </GlassButton>
            </form>
            <p className="text-[11px] text-[#64748B]">{statusNote}</p>

            {showDiagnostics ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200/75 text-[11px]">
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <p className="text-[#64748B]">Connection</p>
                  <p className="font-mono font-semibold text-[#0F172A] capitalize">{liveStatus}</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <p className="text-[#64748B]">Microphone</p>
                  <p className="font-mono font-semibold text-[#0F172A] capitalize">{diagMicState}</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <p className="text-[#64748B]">Audio Input</p>
                  <p className="font-mono font-semibold text-[#0F172A]">
                    {diagInputState} · {diagChunksSent} chunks
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <p className="text-[#64748B]">AI Response</p>
                  <p className="font-mono font-semibold text-[#0F172A] capitalize">{diagAiState}</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <p className="text-[#64748B]">Audio Playback</p>
                  <p className="font-mono font-semibold text-[#0F172A]">
                    {diagPlaybackState} · {diagChunksPlayed} ({diagQueuedSources} q)
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <p className="text-[#64748B]">Duration</p>
                  <p className="font-mono font-semibold text-[#0F172A] tabular-nums">{formatClock(elapsedSec)}</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <p className="text-[#64748B]">Last AI Reply</p>
                  <p className="font-mono font-semibold text-[#0F172A] tabular-nums">{diagLastResponseAt}</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                  <p className="text-[#64748B]">Reconnects</p>
                  <p className="font-mono font-semibold text-[#0F172A] tabular-nums">
                    {diagReconnectAttempts}/3 · {diagServerResumes} resumed
                  </p>
                </div>
              </div>
            ) : null}
          </GlassCard>
        </div>

        {/* RIGHT PANEL */}
        <GlassCard className="lg:col-span-4 p-4 flex flex-col h-[590px] sm:h-[660px]">
          <div className="grid grid-cols-4 gap-1 border-b border-slate-200/80 pb-3 mb-3">
            {[
              { id: 'transcript', label: 'Transcript', icon: MessageSquare },
              { id: 'profile', label: 'Prospect', icon: Brain },
              { id: 'notes', label: 'Notes', icon: FileText },
              { id: 'coach', label: 'AI Coach', icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = inspectorTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInspectorTab(tab.id as InspectorTab)}
                  className={`flex flex-col items-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                    active ? 'bg-[#EFF6FF] text-[#2563EB]' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 text-xs">
            {inspectorTab === 'transcript' ? (
              <>
                {turns.length === 0 && !liveProspectCaption && !liveUserCaption ? (
                  <p className="text-[#64748B] p-2">
                    Waiting for live conversation audio... Once connected, {prospect.name} will greet
                    you out loud.
                  </p>
                ) : null}
                {turns.map((t) => (
                  <div
                    key={t.id}
                    className={`rounded-xl p-3 border ${
                      t.sender === 'user'
                        ? 'bg-[#EFF6FF]/80 border-[#BFDBFE]'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] mb-1">
                      <span className="font-semibold text-[#0F172A]">
                        {t.sender === 'user' ? 'You' : prospect.name}
                      </span>
                      <span className="font-mono tabular-nums">{formatClock(t.timestampSec)}</span>
                    </div>
                    <p className="text-[#334155] leading-relaxed">{t.text}</p>
                  </div>
                ))}
                <div ref={transcriptEndRef} />
              </>
            ) : null}

            {inspectorTab === 'profile' ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                    <User className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{prospect.name} · {prospect.personality}</span>
                  </div>
                  <p className="text-[#475569]">{prospect.role} ({prospect.industry})</p>
                  <p className="text-[#64748B]"><strong className="text-[#334155]">Budget:</strong> {prospect.budgetContext}</p>
                  <p className="text-[#64748B]"><strong className="text-[#334155]">Decision:</strong> {prospect.decisionProcess}</p>
                </div>

                {[
                  { label: 'Goals noted', items: memory.goals },
                  { label: 'Concerns noted', items: memory.concerns },
                  { label: 'Objections raised', items: memory.objections },
                  { label: 'Timelines mentioned', items: memory.timelines },
                  { label: 'Earlier statements', items: memory.previousStatements },
                ].map((group) => (
                  <div key={group.label} className="space-y-1">
                    <p className="font-semibold text-[#0F172A]">{group.label}</p>
                    {group.items.length === 0 ? (
                      <p className="text-[#94A3B8]">None logged yet.</p>
                    ) : (
                      <ul className="space-y-0.5 text-[#334155]">
                        {group.items.map((it, idx) => (
                          <li key={idx}>· {it}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            ) : null}

            {inspectorTab === 'notes' ? (
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write private call notes, budgets, timelines, or next steps. Included in your post-call review."
                className="w-full h-full min-h-[380px] p-3 rounded-xl bg-white border border-slate-200 text-xs text-[#0F172A] resize-none focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
              />
            ) : null}

            {inspectorTab === 'coach' ? (
              coachLog.length === 0 ? (
                <p className="text-[#64748B] p-2">
                  Quiet real-time emotional cues and ethical coaching tips appear here after each
                  completed exchange without interrupting the live call.
                </p>
              ) : (
                coachLog.map((c, i) => (
                  <div key={i} className="rounded-xl bg-white border border-slate-200 p-3 space-y-1">
                    <p className="font-mono text-[11px] text-[#64748B]">{c.ts}</p>
                    <p className="text-[#334155]">
                      <span className="font-semibold">Shift:</span> {c.emotionNote}
                    </p>
                    {c.coachTip ? (
                      <p className="text-[#2563EB]">
                        <Award className="w-3 h-3 inline mr-1" />
                        {c.coachTip}
                      </p>
                    ) : null}
                  </div>
                ))
              )
            ) : null}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

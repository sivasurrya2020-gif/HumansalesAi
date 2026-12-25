import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Headphones,
  Info,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CORE_AFFIRMATIONS, MINDSET_SESSIONS } from '../../data/phase5Data';
import { MindsetCategoryId, Phase5MindsetProgress } from '../../types/phase5';
import { isSpeechSynthesisSupported } from '../../utils/speechHelpers';
import { GlassButton, GlassCard } from '../ui';

interface MindsetStudioViewProps {
  progress: Phase5MindsetProgress;
  onSaveProgress: (next: Phase5MindsetProgress) => void;
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export const MindsetStudioView: React.FC<MindsetStudioViewProps> = ({
  progress,
  onSaveProgress,
}) => {
  const [selectedId, setSelectedId] = useState<MindsetCategoryId>(MINDSET_SESSIONS[0].id);
  const session = useMemo(
    () => MINDSET_SESSIONS.find((s) => s.id === selectedId) || MINDSET_SESSIONS[0],
    [selectedId]
  );

  const [durationMin, setDurationMin] = useState(session.defaultDurationMin);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [useBinaural, setUseBinaural] = useState(false);
  const [useSpokenGuide, setUseSpokenGuide] = useState(true);
  const [reflectionNote, setReflectionNote] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const oscNodesRef = useRef<OscillatorNode[]>([]);
  const timerRef = useRef<number | null>(null);
  const lastCueIdxRef = useRef<number>(-1);

  const totalSec = Math.max(60, durationMin * 60);
  const progressPct = Math.min(100, (elapsedSec / totalSec) * 100);

  const stopAudioNodes = () => {
    for (const osc of oscNodesRef.current) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    }
    oscNodesRef.current = [];
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // ignore
      }
      audioCtxRef.current = null;
      masterGainRef.current = null;
    }
    if (isSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  };

  const pauseSession = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopAudioNodes();
    setIsPlaying(false);
  };

  const resetSession = () => {
    pauseSession();
    setElapsedSec(0);
    lastCueIdxRef.current = -1;
  };

  useEffect(() => {
    resetSession();
    setDurationMin(session.defaultDurationMin);
  }, [session.id]);

  // Adjust live volume smoothly
  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(volume * 0.14, audioCtxRef.current.currentTime, 0.08);
    }
  }, [volume]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      stopAudioNodes();
    };
  }, []);

  const speakCue = (text: string) => {
    if (!useSpokenGuide || !isSpeechSynthesisSupported()) return;
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.rate = 0.88;
      utt.pitch = 0.96;
      utt.volume = Math.min(1, Math.max(0.1, volume));
      window.speechSynthesis.speak(utt);
    } catch {
      // ignore
    }
  };

  const startSession = () => {
    setStatusNotice(null);
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) {
      setStatusNotice('Web Audio API is unavailable on this browser; visual timer and text guidance remain active.');
    } else {
      try {
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.setValueAtTime(volume * 0.14, ctx.currentTime);
        master.connect(ctx.destination);
        audioCtxRef.current = ctx;
        masterGainRef.current = master;

        const base = session.ambientBaseHz;
        const created: OscillatorNode[] = [];

        if (useBinaural && typeof ctx.createStereoPanner === 'function') {
          const leftOsc = ctx.createOscillator();
          leftOsc.type = 'sine';
          leftOsc.frequency.value = base;
          const leftPan = ctx.createStereoPanner();
          leftPan.pan.value = -0.85;
          leftOsc.connect(leftPan).connect(master);
          leftOsc.start();

          const rightOsc = ctx.createOscillator();
          rightOsc.type = 'sine';
          rightOsc.frequency.value = base + session.binauralDiffHz;
          const rightPan = ctx.createStereoPanner();
          rightPan.pan.value = 0.85;
          rightOsc.connect(rightPan).connect(master);
          rightOsc.start();

          created.push(leftOsc, rightOsc);
        } else {
          // Gentle warm ambient harmonic pad (no subliminals, no harsh tones)
          const pad1 = ctx.createOscillator();
          pad1.type = 'sine';
          pad1.frequency.value = base;
          const pad2 = ctx.createOscillator();
          pad2.type = 'triangle';
          pad2.frequency.value = base * 1.5;
          const padGain2 = ctx.createGain();
          padGain2.gain.value = 0.25;
          pad1.connect(master);
          pad2.connect(padGain2).connect(master);
          pad1.start();
          pad2.start();
          created.push(pad1, pad2);
        }
        oscNodesRef.current = created;
      } catch {
        setStatusNotice('Audio could not start automatically. Check device volume/mute settings.');
      }
    }

    setIsPlaying(true);
    const cues = [...session.visualisationScript, ...session.affirmations];
    const cueIdx = Math.min(cues.length - 1, Math.floor((elapsedSec / totalSec) * cues.length));
    if (cueIdx !== lastCueIdxRef.current) {
      lastCueIdxRef.current = cueIdx;
      speakCue(cues[cueIdx]);
    }

    timerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= totalSec) {
          pauseSession();
          saveCompleted(next);
          return totalSec;
        }
        const nextCueIdx = Math.min(cues.length - 1, Math.floor((next / totalSec) * cues.length));
        if (nextCueIdx !== lastCueIdxRef.current) {
          lastCueIdxRef.current = nextCueIdx;
          speakCue(cues[nextCueIdx]);
        }
        return next;
      });
    }, 1000);
  };

  const saveCompleted = (sec: number) => {
    onSaveProgress({
      ...progress,
      savedSessions: [
        {
          id: `ms-${Date.now()}`,
          categoryId: session.id,
          title: session.title,
          durationSec: Math.max(10, sec),
          usedBinaural: useBinaural,
          reflectionNote: reflectionNote.trim() || undefined,
          completedAt: new Date().toISOString(),
        },
        ...progress.savedSessions,
      ].slice(0, 50),
      lastUpdatedAt: new Date().toISOString(),
    });
    setStatusNotice(`Saved "${session.title}" (${formatMMSS(sec)}) to your mindset log.`);
  };

  const toggleFavorite = (id: MindsetCategoryId) => {
    const exists = progress.favoriteCategories.includes(id);
    onSaveProgress({
      ...progress,
      favoriteCategories: exists
        ? progress.favoriteCategories.filter((x) => x !== id)
        : [...progress.favoriteCategories, id],
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const cues = [...session.visualisationScript, ...session.affirmations];
  const activeCueIdx = Math.min(cues.length - 1, Math.floor((elapsedSec / totalSec) * cues.length));
  const isFav = progress.favoriteCategories.includes(session.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <GlassCard className="p-6 space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          <Headphones className="w-4 h-4" />
          <span>Phase 5 · Million-Deal Mindset &amp; Focus Studio</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
          Mental Preparation, Focus &amp; Guided Visualisation
        </h1>
        <p className="text-sm text-[#475569] max-w-3xl">
          Calm, structured audio preparation for steady confidence, active listening, and disciplined sales execution.
        </p>
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/70 px-4 py-2.5 flex items-start gap-2 text-xs text-[#1E3A8A]">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#2563EB]" />
          <p className="leading-relaxed">
            <strong>Honest science note:</strong> Theta-inspired ambient audio and binaural tones are provided strictly
            for relaxation, focus, and routine preparation — they are <strong>not</strong> a scientifically established
            method for attracting money, guaranteeing deals, or influencing another person’s subconscious. No hidden
            subliminal audio is used. Audio is generated originally in your browser via the Web Audio API (no
            third-party copyrighted tracks).
          </p>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* 10 Categories */}
        <GlassCard className="lg:col-span-4 p-4 space-y-2">
          <h2 className="font-display text-xs font-bold uppercase tracking-wide text-[#64748B] px-1">
            Audio Categories (10)
          </h2>
          <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
            {MINDSET_SESSIONS.map((s) => {
              const active = s.id === selectedId;
              const fav = progress.favoriteCategories.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]'
                      : 'bg-white/75 border-slate-200/80 text-[#334155] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{s.title}</span>
                    <span className="text-[10px] text-[#64748B] shrink-0">
                      {fav ? '★ ' : ''}{s.defaultDurationMin}m
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] line-clamp-1">{s.tagline}</p>
                </button>
              );
            })}
          </div>
        </GlassCard>

        {/* Player & Scripts */}
        <div className="lg:col-span-8 space-y-5">
          <GlassCard className="p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">{session.title}</h2>
                <p className="text-sm text-[#475569] mt-0.5">{session.tagline}</p>
              </div>
              <GlassButton variant={isFav ? 'primary' : 'glass'} size="sm" onClick={() => toggleFavorite(session.id)}>
                <Bookmark className="w-3.5 h-3.5" />
                {isFav ? 'Saved' : 'Save'}
              </GlassButton>
            </div>

            {/* Active Guided Prompt Box */}
            <div className="rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF]/90 to-white p-6 text-center space-y-2">
              <Sparkles className="w-5 h-5 text-[#2563EB] mx-auto" />
              <p className="text-base sm:text-lg font-medium text-[#0F172A] leading-relaxed">
                {cues[activeCueIdx]}
              </p>
              <p className="text-[11px] text-[#64748B]">
                Step {activeCueIdx + 1} of {cues.length}
              </p>
            </div>

            {/* Progress Bar & Timer */}
            <div className="space-y-2">
              <div className="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#4F46E5] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs font-mono text-[#475569] tabular-nums">
                <span>{formatMMSS(elapsedSec)}</span>
                <span>{formatMMSS(totalSec)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <GlassButton onClick={isPlaying ? pauseSession : startSession}>
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? 'Pause' : 'Play Session'}
                </GlassButton>
                <GlassButton variant="glass" onClick={resetSession}>
                  <RotateCcw className="w-4 h-4" />
                  Reset
                </GlassButton>
                <GlassButton
                  variant="glass"
                  onClick={() => saveCompleted(elapsedSec || 60)}
                >
                  Log Session
                </GlassButton>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#475569]">
                {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-24 accent-[#2563EB]"
                  aria-label="Audio volume"
                />
              </div>
            </div>

            {/* Custom options */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200/80 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Custom Duration (minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={durationMin}
                  disabled={isPlaying}
                  onChange={(e) => setDurationMin(Math.min(30, Math.max(1, Number(e.target.value) || 5)))}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A]"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-[#334155] pt-4">
                <input
                  type="checkbox"
                  checked={useBinaural}
                  disabled={isPlaying}
                  onChange={(e) => setUseBinaural(e.target.checked)}
                />
                <span>Optional theta-inspired binaural tone (headphones)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-[#334155] pt-4">
                <input
                  type="checkbox"
                  checked={useSpokenGuide}
                  onChange={(e) => setUseSpokenGuide(e.target.checked)}
                />
                <span>Spoken affirmation narration</span>
              </label>
            </div>

            {statusNotice && (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                {statusNotice}
              </p>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#0F172A]">
                Reflection note: <span className="font-normal text-[#475569]">{session.reflectionPrompt}</span>
              </label>
              <textarea
                value={reflectionNote}
                onChange={(e) => setReflectionNote(e.target.value)}
                rows={2}
                placeholder="Write a brief preparation or post-call reflection..."
                className="w-full p-3 rounded-xl border border-slate-200 bg-white/90 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
              />
            </div>
          </GlassCard>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <GlassCard className="p-5 space-y-2.5 text-xs">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">Core Grounded Affirmations</h3>
              <ul className="space-y-1.5 text-[#334155]">
                {CORE_AFFIRMATIONS.map((a) => (
                  <li key={a}>· {a}</li>
                ))}
              </ul>
            </GlassCard>

            <GlassCard className="p-5 space-y-2.5 text-xs">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                Saved Sessions ({progress.savedSessions.length})
              </h3>
              {progress.savedSessions.length === 0 ? (
                <p className="text-[#64748B]">Complete or log a session to track your preparation habit.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {progress.savedSessions.slice(0, 8).map((s) => (
                    <div key={s.id} className="rounded-lg border border-slate-200 bg-white/75 px-3 py-2 flex items-center justify-between gap-2">
                      <div className="truncate">
                        <p className="font-semibold text-[#0F172A] truncate">{s.title}</p>
                        <p className="text-[10px] text-[#64748B]">
                          {new Date(s.completedAt).toLocaleDateString()} {s.usedBinaural ? '· Binaural' : '· Ambient'}
                        </p>
                      </div>
                      <span className="font-mono text-[#2563EB] shrink-0">{formatMMSS(s.durationSec)}</span>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      </div>
    </div>
  );
};

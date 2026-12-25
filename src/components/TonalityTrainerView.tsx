import React, { useEffect, useRef, useState } from 'react';
import { Info, Loader2, Mic, Square } from 'lucide-react';
import {
  AccentCode,
  EvaluationReport,
  SavedSession,
  TonalityComparison,
  TonalityMetrics,
} from '../types';
import { TONALITY_EXERCISES } from '../data/constants';
import { evaluateTonality } from '../utils/api';
import { loadTonalityComparisons, saveTonalityComparisons } from '../utils/storage';
import {
  GlassAudioPanel,
  GlassButton,
  GlassCard,
  GlassDropdown,
  GlassModuleHero,
  GlassProgressRing,
  GlassTabs,
  LiquidGlassPanel,
} from './ui/glass';
import { ComparisonBars } from './ui/charts';

interface TonalityTrainerViewProps {
  defaultAccent: AccentCode;
  onSessionSaved: (session: SavedSession) => void;
}

const FILLER_REGEX_LIST = [
  'um',
  'uh',
  'er',
  'erm',
  'like',
  'you know',
  'sort of',
  'kind of',
  'basically',
  'actually',
  'literally',
];

function computeFillers(transcript: string): { total: number; list: { word: string; count: number }[] } {
  const lower = transcript.toLowerCase();
  const list: { word: string; count: number }[] = [];
  let total = 0;
  for (const phrase of FILLER_REGEX_LIST) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = lower.match(new RegExp(`\\b${escaped}\\b`, 'g'));
    if (matches && matches.length > 0) {
      list.push({ word: phrase, count: matches.length });
      total += matches.length;
    }
  }
  return { total, list };
}

export const TonalityTrainerView: React.FC<TonalityTrainerViewProps> = ({
  defaultAccent,
  onSessionSaved,
}) => {
  const [selectedId, setSelectedId] = useState(TONALITY_EXERCISES[0].id);
  const [phase, setPhase] = useState<'before' | 'after'>('before');
  const [accent, setAccent] = useState<AccentCode>(
    defaultAccent === 'american' ? 'american' : 'british'
  );
  const [comparisons, setComparisons] = useState<Record<string, TonalityComparison>>(() =>
    loadTonalityComparisons()
  );

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveDb, setLiveDb] = useState(-60);
  const [bars, setBars] = useState<number[]>(Array(20).fill(6));
  const [transcript, setTranscript] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [lastMetrics, setLastMetrics] = useState<TonalityMetrics | null>(null);
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const recRef = useRef<any>(null);
  const dbSamplesRef = useRef<number[]>([]);
  const pauseTrackerRef = useRef<{
    silentMs: number;
    longPauses: number;
    longestMs: number;
    activeMs: number;
    totalMs: number;
    lastTs: number;
  }>({
    silentMs: 0,
    longPauses: 0,
    longestMs: 0,
    activeMs: 0,
    totalMs: 0,
    lastTs: 0,
  });
  const startMsRef = useRef(0);
  const finalTranscriptRef = useRef('');

  const exercise = TONALITY_EXERCISES.find((e) => e.id === selectedId) || TONALITY_EXERCISES[0];
  const comp = comparisons[exercise.id];

  const stopTracks = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) window.clearInterval(timerRef.current);
    try {
      recRef.current?.stop();
    } catch {
      /* ignore */
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
  };

  useEffect(() => () => stopTracks(), []);

  const startRecording = async () => {
    setError(null);
    setReport(null);
    setLastMetrics(null);
    setTranscript('');
    finalTranscriptRef.current = '';
    dbSamplesRef.current = [];
    pauseTrackerRef.current = {
      silentMs: 0,
      longPauses: 0,
      longestMs: 0,
      activeMs: 0,
      totalMs: 0,
      lastTs: performance.now(),
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const timeBuf = new Float32Array(analyser.fftSize);

      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = accent === 'american' ? 'en-US' : 'en-GB';
        rec.onresult = (ev: any) => {
          let full = '';
          for (let i = 0; i < ev.results.length; i++) {
            full += ev.results[i][0].transcript + ' ';
          }
          finalTranscriptRef.current = full.trim();
          setTranscript(full.trim());
        };
        rec.onerror = () => {};
        try {
          rec.start();
          recRef.current = rec;
        } catch {
          /* ignore */
        }
      } else {
        setSpeechSupported(false);
      }

      startMsRef.current = Date.now();
      setElapsedSec(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.round((Date.now() - startMsRef.current) / 1000));
      }, 250);

      const tick = () => {
        if (!audioCtxRef.current) return;
        analyser.getFloatTimeDomainData(timeBuf);
        analyser.getByteFrequencyData(buf);
        let sumSq = 0;
        for (let i = 0; i < timeBuf.length; i++) sumSq += timeBuf[i] * timeBuf[i];
        const rms = Math.sqrt(sumSq / timeBuf.length);
        const db = rms > 0.0001 ? Math.max(-60, Math.round(20 * Math.log10(rms))) : -60;
        setLiveDb(db);
        dbSamplesRef.current.push(db);

        const now = performance.now();
        const dt = now - pauseTrackerRef.current.lastTs;
        pauseTrackerRef.current.lastTs = now;
        pauseTrackerRef.current.totalMs += dt;
        if (db < -42) {
          pauseTrackerRef.current.silentMs += dt;
          if (pauseTrackerRef.current.silentMs > pauseTrackerRef.current.longestMs) {
            pauseTrackerRef.current.longestMs = pauseTrackerRef.current.silentMs;
          }
        } else {
          if (pauseTrackerRef.current.silentMs >= 1500) {
            pauseTrackerRef.current.longPauses += 1;
          }
          pauseTrackerRef.current.silentMs = 0;
          pauseTrackerRef.current.activeMs += dt;
        }

        const nextBars = Array.from({ length: 20 }, (_, i) => {
          const val =
            buf[Math.min(buf.length - 1, Math.floor((i / 20) * buf.length * 0.65))] || 0;
          return Math.max(6, Math.round((val / 255) * 48));
        });
        setBars(nextBars);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Microphone permission denied. Please allow mic access.'
      );
    }
  };

  const stopAndCompute = () => {
    const durationSeconds = Math.max(1, Math.round((Date.now() - startMsRef.current) / 1000));
    stopTracks();
    setIsRecording(false);
    setBars(Array(20).fill(6));

    const samples = dbSamplesRef.current.filter((d) => d > -58);
    const avgDb = samples.length
      ? Math.round((samples.reduce((a, b) => a + b, 0) / samples.length) * 10) / 10
      : -50;
    const variance = samples.length
      ? Math.sqrt(samples.reduce((a, b) => a + (b - avgDb) ** 2, 0) / samples.length)
      : 0;
    const volumeVarianceDb = Math.round(variance * 10) / 10;
    const volumeConsistencyScore = Math.max(
      1,
      Math.min(10, Math.round(10 - Math.max(0, volumeVarianceDb - 4) * 0.7))
    );
    const energyVarianceScore = Math.max(
      1,
      Math.min(10, Math.round(Math.min(10, volumeVarianceDb * 1.1)))
    );

    const text = (finalTranscriptRef.current || transcript).trim();
    const words = text ? text.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const wpm = Math.round((wordCount / durationSeconds) * 60);
    const fillers = computeFillers(text);
    const sentences = text ? text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const questions = (text.match(/\?/g) || []).length;
    const pt = pauseTrackerRef.current;

    const metrics: TonalityMetrics = {
      durationSeconds,
      wordCount,
      wordsPerMinute: wpm,
      volumeAvgDb: avgDb,
      volumeConsistencyScore,
      volumeVarianceDb,
      longPauseCount: pt.longPauses,
      longestPauseSeconds: Math.round((pt.longestMs / 1000) * 10) / 10,
      fillerWordCount: fillers.total,
      fillerWordsFound: fillers.list,
      energyVarianceScore,
      sentenceCount: sentences || (wordCount > 0 ? 1 : 0),
      questionCount: questions,
      avgWordsPerSentence: sentences > 0 ? Math.round((wordCount / sentences) * 10) / 10 : wordCount,
      transcript: text,
      speakingRatioPct: pt.totalMs > 0 ? Math.round((pt.activeMs / pt.totalMs) * 100) : 0,
    };
    setLastMetrics(metrics);
  };

  const handleAnalyze = async () => {
    if (!lastMetrics) return;
    setIsEvaluating(true);
    setError(null);
    try {
      const merged: TonalityMetrics = {
        ...lastMetrics,
        transcript: transcript.trim() || lastMetrics.transcript,
        wordCount: (transcript.trim() || lastMetrics.transcript)
          .split(/\s+/)
          .filter(Boolean).length,
      };
      merged.wordsPerMinute = Math.round(
        (merged.wordCount / Math.max(1, merged.durationSeconds)) * 60
      );
      const fillers = computeFillers(merged.transcript);
      merged.fillerWordCount = fillers.total;
      merged.fillerWordsFound = fillers.list;

      const evalReport = await evaluateTonality({
        exerciseTitle: exercise.title,
        exerciseGoal: exercise.goal,
        exercisePrompt: exercise.prompt,
        targetWpm: exercise.targetWpm,
        metrics: merged,
        accent,
      });
      setReport(evalReport);

      const updatedComp: TonalityComparison = {
        exerciseId: exercise.id,
        exerciseTitle: exercise.title,
        before:
          phase === 'before'
            ? { ...merged, score: evalReport.totalScore, recordedAt: new Date().toISOString() }
            : comparisons[exercise.id]?.before,
        after:
          phase === 'after'
            ? { ...merged, score: evalReport.totalScore, recordedAt: new Date().toISOString() }
            : comparisons[exercise.id]?.after,
      };
      const nextMap = { ...comparisons, [exercise.id]: updatedComp };
      setComparisons(nextMap);
      saveTonalityComparisons(nextMap);

      const saved: SavedSession = {
        id: `hs-ton-${Date.now()}`,
        title: `Tonality · ${exercise.title} (${phase === 'before' ? 'Before' : 'After'})`,
        createdAt: new Date().toISOString(),
        durationSeconds: merged.durationSeconds,
        mode: 'tonality',
        industry: 'Voice Delivery',
        market: accent === 'american' ? 'US' : 'UK',
        currency: accent === 'american' ? 'USD' : 'GBP',
        offerPrice: 0,
        personality: phase === 'before' ? 'Baseline Take' : 'After Take',
        difficulty: 'Intermediate',
        scenario: exercise.prompt,
        objective: exercise.goal,
        accent,
        prospect: {
          fullName: `Tonality Coach (${phase.toUpperCase()})`,
          handle: '@voice-lab',
          age: 0,
          location: 'Microphone Lab',
          occupation: 'Observable Voice Analysis',
          bio: exercise.title,
          followerCount: '—',
          onlineStatus: 'Mic Lab',
          personalitySummary: exercise.goal,
          communicationStyle: '',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: '',
          startingEmotion: 'Curious',
          startingTrust: 50,
          startingInterest: 50,
          personalGoals: [],
          personalProblems: [],
          financialConcerns: '',
          buyingMotivations: [],
          hiddenBackstory: '',
          hiddenObjections: [],
          avatarUrl: '',
        },
        messages: [
          {
            id: `u-${Date.now()}`,
            sender: 'user',
            text: merged.transcript || '(Spoken audio measured — no transcript captured)',
            timestamp: new Date().toLocaleTimeString('en-GB', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          },
        ],
        finalState: {
          emotion: 'Curious',
          privateThought: '',
          trustScore: evalReport.totalScore,
          interestScore: evalReport.totalScore,
          stage: exercise.title,
          revealedFacts: [],
          turnCount: 1,
          outcome: 'completed',
          leftOnReadActive: false,
          emotionHistory: [],
        },
        report: evalReport,
      };
      onSessionSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not analyze voice recording.');
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Real Browser Microphone Metrics · Before & After"
        title="Tonality Trainer"
        description="Record real speaking exercises directly from your mic. Measures only observable voice data: speaking speed, pauses, volume consistency, energy variance, filler words, and delivery clarity."
        rightSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-40">
              <GlassDropdown
                aria-label="Accent"
                value={accent}
                onChange={(e) => setAccent(e.target.value as AccentCode)}
              >
                <option
                  value="british"
                  className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
                >
                  British English
                </option>
                <option
                  value="american"
                  className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
                >
                  American English
                </option>
              </GlassDropdown>
            </div>
            <GlassTabs
              items={[
                { id: 'before', label: 'Before take' },
                { id: 'after', label: 'After take' },
              ]}
              active={phase}
              onChange={(id) => setPhase(id)}
            />
          </div>
        }
      />

      {/* Honest limitation note */}
      <GlassCard className="p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
        <Info className="w-4 h-4 text-cyan-500 dark:text-cyan-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-900 dark:text-slate-200">Honest analysis notice:</strong>{' '}
          Microphone metrics can measure speed (WPM), pauses, volume consistency, energy variance,
          and filler words — they cannot perfectly read your personality, emotion, or internal
          confidence from audio alone.
        </p>
      </GlassCard>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            Choose exercise (8 drills)
          </p>
          {TONALITY_EXERCISES.map((ex) => {
            const c = comparisons[ex.id];
            const active = selectedId === ex.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  if (isRecording) return;
                  setSelectedId(ex.id);
                  setReport(null);
                  setLastMetrics(null);
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer hs-surface-lift ${
                  active
                    ? 'bg-cyan-500/[0.12] dark:bg-cyan-500/[0.16] border-cyan-500/45 text-slate-900 dark:text-white'
                    : 'hs-glass text-slate-700 dark:text-slate-200 hover:border-cyan-500/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold">{ex.title}</p>
                  {(c?.before || c?.after) && (
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {c.before ? c.before.score : '—'}→{c.after ? c.after.score : '—'}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                  {ex.goal}
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-2 space-y-5">
          <LiquidGlassPanel className="p-6 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-cyan-600 dark:text-cyan-400 tabular-nums">
                {exercise.title} · Target {exercise.targetWpm[0]}–{exercise.targetWpm[1]} WPM ·
                Recording: {phase === 'before' ? 'Before' : 'After'}
              </p>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                &ldquo;{exercise.prompt}&rdquo;
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">{exercise.goal}</p>
            </div>

            {/* Real mic visualizer */}
            <GlassAudioPanel className="p-5 flex flex-col items-center gap-4">
              <div className="flex items-end justify-center gap-1.5 h-14">
                {bars.map((h, i) => (
                  <div
                    key={i}
                    className={`w-1.5 rounded-full transition-all duration-75 ${
                      isRecording ? 'bg-[#2563EB]' : 'bg-slate-300/80'
                    }`}
                    style={{ height: `${h}px` }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600 font-mono tabular-nums">
                <span>
                  {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
                  {String(elapsedSec % 60).padStart(2, '0')}
                </span>
                <span className="text-slate-300">·</span>
                <span>{liveDb} dB</span>
              </div>
              <div className="flex items-center gap-3">
                {!isRecording ? (
                  <GlassButton variant="primary" size="lg" onClick={startRecording}>
                    <Mic className="w-4 h-4" />
                    Start recording ({phase})
                  </GlassButton>
                ) : (
                  <GlassButton variant="danger" size="lg" onClick={stopAndCompute}>
                    <Square className="w-4 h-4" />
                    Stop &amp; measure
                  </GlassButton>
                )}
              </div>
            </GlassAudioPanel>

            {!speechSupported && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                Your browser does not support automatic live transcription — your volume, pauses,
                and energy were measured, and you can paste what you said below for WPM &amp; filler
                checks.
              </p>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Captured spoken transcript (editable if needed)
              </label>
              <textarea
                rows={3}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Your spoken words appear here automatically while recording..."
                className="w-full p-3.5 rounded-xl hs-neu-inset text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70"
              />
            </div>

            {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

            {lastMetrics && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl hs-neu-inset">
                    <p className="text-slate-500 dark:text-slate-400">Speed</p>
                    <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {lastMetrics.wordsPerMinute} WPM
                    </p>
                  </div>
                  <div className="p-3 rounded-xl hs-neu-inset">
                    <p className="text-slate-500 dark:text-slate-400">Filler words</p>
                    <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {lastMetrics.fillerWordCount}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl hs-neu-inset">
                    <p className="text-slate-500 dark:text-slate-400">Long pauses (&gt;1.5s)</p>
                    <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {lastMetrics.longPauseCount} ({lastMetrics.longestPauseSeconds}s)
                    </p>
                  </div>
                  <div className="p-3 rounded-xl hs-neu-inset">
                    <p className="text-slate-500 dark:text-slate-400">Volume variance</p>
                    <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {lastMetrics.volumeVarianceDb} dB
                    </p>
                  </div>
                </div>
                <GlassButton
                  variant="primary"
                  size="lg"
                  disabled={isEvaluating}
                  onClick={handleAnalyze}
                >
                  {isEvaluating && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isEvaluating ? 'Analyzing delivery...' : 'Score this take (10 metrics)'}
                </GlassButton>
              </div>
            )}
          </LiquidGlassPanel>

          {/* Before / After Comparison */}
          {comp?.before && comp?.after && (
            <GlassCard className="p-5 border-emerald-500/35 bg-emerald-500/[0.06] space-y-2.5 text-xs">
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                Before vs After comparison — {exercise.title}
              </p>
              <div className="grid grid-cols-3 gap-4 tabular-nums">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Score</p>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {comp.before.score} → {comp.after.score}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Speed</p>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {comp.before.wordsPerMinute} → {comp.after.wordsPerMinute} WPM
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Fillers</p>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {comp.before.fillerWordCount} → {comp.after.fillerWordCount}
                  </p>
                </div>
              </div>
            </GlassCard>
          )}

          {report && (
            <LiquidGlassPanel className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-xl">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Voice Delivery Report
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {report.executiveSummary}
                  </p>
                </div>
                <GlassProgressRing
                  value={report.totalScore}
                  size={86}
                  strokeWidth={7}
                  color={report.totalScore >= 75 ? 'emerald' : report.totalScore >= 50 ? 'cyan' : 'amber'}
                  label={`${report.totalScore}`}
                  sublabel="/100"
                />
              </div>
              {report.honestNotice && (
                <p className="text-[11px] text-cyan-800 dark:text-cyan-300/90 bg-cyan-500/10 border border-cyan-500/25 rounded-xl p-3">
                  {report.honestNotice}
                </p>
              )}
              <ComparisonBars
                items={report.categories.map((c) => ({
                  label: c.name,
                  value: c.score,
                  max: 10,
                  color: c.score >= 8 ? '#10b981' : c.score >= 6 ? '#06b6d4' : '#f59e0b',
                  display: `${c.score}/10`,
                }))}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {report.categories.map((c) => (
                  <p
                    key={c.name}
                    className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed"
                  >
                    <strong className="text-slate-800 dark:text-slate-200">{c.name}:</strong>{' '}
                    {c.comment}
                  </p>
                ))}
              </div>
            </LiquidGlassPanel>
          )}
        </div>
      </section>
    </div>
  );
};

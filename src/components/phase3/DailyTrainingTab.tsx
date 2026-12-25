import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { DAILY_DRILLS } from '../../data/englishLevelsData';
import {
  EnglishLevel,
  EnglishTrack,
  Phase3SessionRecord,
  SentenceCorrectionResult,
  SpeechCoachReview,
} from '../../types/phase3English';
import {
  correctPhase3Sentence,
  requestPhase3SpeechReview,
} from '../../utils/api';
import {
  calculateWordsPerMinute,
  countFillerWords,
  isSpeechRecognitionSupported,
  speakTrackText,
} from '../../utils/speechHelpers';
import { GlassButton, GlassCard } from '../ui';

interface DailyTrainingTabProps {
  track: EnglishTrack;
  level: EnglishLevel;
  completedDailyDrills: { drillId: string; track: EnglishTrack; completedAt: string }[];
  onCompleteDrill: (drillId: string) => void;
  onRecordSession: (record: Phase3SessionRecord) => void;
}

export const DailyTrainingTab: React.FC<DailyTrainingTabProps> = ({
  track,
  level,
  completedDailyDrills,
  onCompleteDrill,
  onRecordSession,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [responseText, setResponseText] = useState('');
  const [listening, setListening] = useState(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [confidence, setConfidence] = useState<number>(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<SpeechCoachReview | null>(null);
  const [correction, setCorrection] = useState<SentenceCorrectionResult | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const recRef = useRef<any>(null);

  const drill = DAILY_DRILLS[selectedIdx];
  const promptText = track === 'american' ? drill.americanPrompt : drill.britishPrompt;

  const isDone = (id: string) => completedDailyDrills.some((d) => d.drillId === id);

  const selectDrill = (idx: number) => {
    stopMic();
    setSelectedIdx(idx);
    setResponseText('');
    setElapsedSec(0);
    setError(null);
    setReview(null);
    setCorrection(null);
  };

  const playPromptAudio = () => {
    const res = speakTrackText(promptText, track, 0.94);
    if (!res.ok) setError(res.error || 'Audio playback unavailable.');
    else setError(null);
  };

  const stopMic = () => {
    try {
      recRef.current?.stop?.();
    } catch {
      // ignore stop errors
    }
    recRef.current = null;
    if (startTimeRef.current) {
      const secs = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      setElapsedSec((prev) => prev + secs);
      startTimeRef.current = null;
    }
    setListening(false);
  };

  const toggleMic = () => {
    if (listening) {
      stopMic();
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setError(
        'Live speech transcription (Web Speech API) is not supported in this browser — Chrome/Edge work best, or type your response below.'
      );
      return;
    }
    setError(null);
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = track === 'american' ? 'en-US' : 'en-GB';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onstart = () => {
      startTimeRef.current = Date.now();
      setListening(true);
    };
    rec.onresult = (ev: any) => {
      let added = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) {
          added += `${ev.results[i][0]?.transcript || ''} `;
        }
      }
      if (added.trim()) {
        setResponseText((prev) => `${prev}${prev ? ' ' : ''}${added.trim()}`);
      }
    };
    rec.onerror = (ev: any) => {
      stopMic();
      setError(
        ev?.error === 'not-allowed'
          ? 'Microphone permission was denied. Allow mic access in browser settings or type below.'
          : 'Microphone transcription stopped unexpectedly.'
      );
    };
    rec.onend = () => {
      stopMic();
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setError('Could not start microphone transcription right now.');
      setListening(false);
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!responseText.trim() || loading) return;
    stopMic();
    setError(null);
    setLoading(true);
    setReview(null);
    setCorrection(null);

    try {
      if (drill.kind === 'correction') {
        const res = await correctPhase3Sentence({ track, sentence: responseText.trim() });
        setCorrection(res);
        onCompleteDrill(drill.id);
      } else {
        const fillers = countFillerWords(responseText);
        const wpm = calculateWordsPerMinute(responseText, elapsedSec);
        const fillerSummary =
          fillers.breakdown.length > 0
            ? fillers.breakdown.map((b) => `${b.label} (${b.count})`).join(', ')
            : 'none detected';
        const res = await requestPhase3SpeechReview({
          track,
          level,
          contextTitle: drill.title,
          transcript: responseText.trim(),
          wpm,
          fillerTotal: fillers.total,
          fillerSummary,
        });
        setReview(res);
        onCompleteDrill(drill.id);
        onRecordSession({
          id: `p3-drill-${Date.now()}`,
          track,
          level,
          kind: drill.kind === 'weekly_assessment' ? 'weekly_assessment' : 'daily_drill',
          title: drill.title,
          overallScore: Math.round(res.overallScore),
          grammarScore: Math.round(res.grammarScore),
          vocabularyScore: Math.round(res.vocabularyScore),
          fluencyScore: Math.round(res.fluencyScore),
          clarityScore: Math.round(res.clarityScore),
          listeningScore: drill.kind === 'listening' ? Math.round(res.clarityScore) : undefined,
          confidenceRating: confidence,
          fillerCount: fillers.total,
          wpm,
          completedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate response right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
      <GlassCard className="p-4 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] px-1">
          9 Daily Training Drills
        </p>
        <div className="space-y-1.5">
          {DAILY_DRILLS.map((d, idx) => {
            const active = idx === selectedIdx;
            const done = isDone(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => selectDrill(idx)}
                className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]'
                    : 'bg-white/65 border-slate-200/75 text-[#334155] hover:bg-white'
                }`}
              >
                <span className="font-semibold truncate">{d.title}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[11px] text-[#64748B]">{d.estimatedMinutes}m</span>
                  {done ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : null}
                </div>
              </button>
            );
          })}
        </div>
      </GlassCard>

      <div className="lg:col-span-2 space-y-5">
        <GlassCard className="p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#2563EB]">
                {track === 'american' ? 'American Track (en-US)' : 'British Track (en-GB)'} · Level{' '}
                {level}
              </p>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">{drill.title}</h3>
              <p className="text-xs text-[#475569]">{drill.instruction}</p>
            </div>
            <GlassButton type="button" variant="glass" onClick={playPromptAudio}>
              <Volume2 className="w-4 h-4" />
              <span>Listen</span>
            </GlassButton>
          </div>

          <div className="rounded-xl border border-[#BFDBFE]/80 bg-[#EFF6FF]/65 p-4 text-sm font-medium text-[#0F172A] leading-relaxed">
            &ldquo;{promptText}&rdquo;
          </div>

          <div className="flex flex-wrap gap-2">
            {drill.keyTargets.map((t) => (
              <span
                key={t}
                className="text-[11px] font-medium text-[#475569] bg-white/80 border border-slate-200/80 rounded-md px-2 py-0.5"
              >
                {t}
              </span>
            ))}
          </div>

          <form onSubmit={handleAnalyze} className="space-y-3">
            <textarea
              rows={4}
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              placeholder="Click Speak to transcribe live, or type your response here..."
              className="w-full px-4 py-3 rounded-xl bg-white/85 border border-slate-200/90 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <GlassButton
                  type="button"
                  variant={listening ? 'danger' : 'glass'}
                  onClick={toggleMic}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{listening ? 'Stop mic' : 'Speak (transcribe)'}</span>
                </GlassButton>
                {elapsedSec > 0 ? (
                  <span className="font-mono text-xs text-[#64748B] tabular-nums">
                    Recorded: {elapsedSec}s
                  </span>
                ) : null}
              </div>

              {drill.kind !== 'correction' ? (
                <div className="flex items-center gap-2 text-xs text-[#475569]">
                  <span>Self-rated confidence:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setConfidence(n)}
                      className={`w-6 h-6 rounded-md font-mono font-bold text-xs cursor-pointer border ${
                        confidence === n
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white/80 text-[#475569] border-slate-200'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {error ? (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {error}
              </p>
            ) : null}

            <GlassButton type="submit" disabled={!responseText.trim() || loading}>
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {loading
                  ? 'Analyzing...'
                  : drill.kind === 'correction'
                    ? 'Correct my sentence'
                    : 'Get full feedback'}
              </span>
            </GlassButton>
          </form>
        </GlassCard>

        {correction ? (
          <GlassCard className="p-6 space-y-4">
            <h4 className="font-display text-base font-bold text-[#0F172A]">
              Sentence Correction &amp; Natural Upgrade
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-3.5 space-y-1">
                <p className="font-semibold text-emerald-800">Grammatically accurate</p>
                <p className="text-sm font-medium text-[#0F172A]">
                  &ldquo;{correction.correctedSentence}&rdquo;
                </p>
              </div>
              <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/75 p-3.5 space-y-1">
                <p className="font-semibold text-[#1E3A8A]">
                  Natural {track === 'american' ? 'American' : 'British'} phrasing
                </p>
                <p className="text-sm font-medium text-[#0F172A]">
                  &ldquo;{correction.naturalTrackVersion}&rdquo;
                </p>
              </div>
            </div>
            <p className="text-xs text-[#334155] leading-relaxed">{correction.explanation}</p>
            <ul className="space-y-1 text-xs text-[#475569]">
              {correction.grammarNotes.map((n, i) => (
                <li key={i}>· {n}</li>
              ))}
            </ul>
            <p className="text-xs text-[#2563EB]">
              <span className="font-semibold">Vocabulary tip:</span> {correction.vocabularyTip}
            </p>
          </GlassCard>
        ) : null}

        {review ? (
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200/75 pb-3">
              <div>
                <p className="text-xs text-[#64748B]">Full Review</p>
                <h4 className="font-display text-lg font-bold text-[#0F172A]">{drill.title}</h4>
              </div>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#2563EB]">
                {Math.round(review.overallScore)}/100
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { label: 'Grammar', val: review.grammarScore },
                { label: 'Vocabulary', val: review.vocabularyScore },
                { label: 'Clarity', val: review.clarityScore },
                { label: 'Fluency', val: review.fluencyScore },
                { label: 'Naturalness', val: review.naturalnessScore },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl border border-slate-200/80 bg-white/75 p-3 text-center"
                >
                  <p className="text-[11px] text-[#64748B]">{s.label}</p>
                  <p className="font-mono text-lg font-bold tabular-nums text-[#0F172A]">
                    {Math.round(s.val)}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200/80 bg-white/75 p-3.5 space-y-1">
                <p className="font-semibold text-[#0F172A]">Pace &amp; filler words</p>
                <p className="text-[#475569]">{review.paceFeedback}</p>
                <p className="text-[#475569]">{review.fillerSummary}</p>
              </div>
              <div className="rounded-xl border border-[#BFDBFE]/80 bg-[#EFF6FF]/65 p-3.5 space-y-1">
                <p className="font-semibold text-[#1E3A8A]">Stress &amp; rhythm guidance</p>
                <p className="text-[#334155]">{review.pronunciationGuidance}</p>
              </div>
            </div>

            <p className="text-xs text-[#64748B] italic border-t border-slate-200/70 pt-2.5">
              {review.disclaimer}
            </p>
          </GlassCard>
        ) : null}
      </div>
    </div>
  );
};

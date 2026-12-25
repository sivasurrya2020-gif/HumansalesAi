import React, { useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import {
  PERSUASION_EXERCISES,
  PERSUASION_LESSONS,
} from '../../data/persuasionAcademyData';
import {
  PersuasionAttempt,
  PersuasionEvaluationResult,
} from '../../types/phase2Mastery';
import { evaluatePhase2Persuasion } from '../../utils/api';
import { GlassButton, GlassCard } from '../ui';

interface EthicalPersuasionTabProps {
  completedLessons: string[];
  persuasionAttempts: PersuasionAttempt[];
  onToggleLesson: (lessonId: string) => void;
  onRecordAttempt: (attempt: PersuasionAttempt) => void;
}

export const EthicalPersuasionTab: React.FC<EthicalPersuasionTabProps> = ({
  completedLessons,
  persuasionAttempts,
  onToggleLesson,
  onRecordAttempt,
}) => {
  const [subTab, setSubTab] = useState<'lessons' | 'exercises'>('lessons');
  const [activeIdx, setActiveIdx] = useState(0);
  const [responseText, setResponseText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PersuasionEvaluationResult | null>(null);

  const exercise = PERSUASION_EXERCISES[activeIdx];

  const selectExercise = (idx: number) => {
    setActiveIdx(idx);
    setResponseText('');
    setResult(null);
    setError(null);
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!responseText.trim() || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const evaluated = await evaluatePhase2Persuasion({
        exercise,
        userResponse: responseText.trim(),
      });
      setResult(evaluated);
      onRecordAttempt({
        exerciseId: exercise.id,
        overallScore: Math.round(evaluated.overallScore),
        verdict: evaluated.verdict,
        evaluatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate response right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const bestForExercise = (id: string) => {
    const matches = persuasionAttempts.filter((a) => a.exerciseId === id);
    if (matches.length === 0) return null;
    return Math.max(...matches.map((m) => m.overallScore));
  };

  return (
    <div className="space-y-6">
      <GlassCard className="p-4 sm:p-5 bg-emerald-50/60 border-emerald-200/80 flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <p className="text-xs text-emerald-950 leading-relaxed">
          <span className="font-semibold">Zero-manipulation standard:</span> Evaluations never
          reward fake scarcity, fake testimonials, false guarantees, shame-based pressure,
          manipulation, or exploiting vulnerability. Any red-line tactic is flagged and penalized.
        </p>
      </GlassCard>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('lessons')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            subTab === 'lessons'
              ? 'bg-[#0F172A] text-white border-[#0F172A]'
              : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          14 Principles ({completedLessons.length}/{PERSUASION_LESSONS.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('exercises')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            subTab === 'exercises'
              ? 'bg-[#0F172A] text-white border-[#0F172A]'
              : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Ethical Persuasion Exercises ({PERSUASION_EXERCISES.length})
        </button>
      </div>

      {subTab === 'lessons' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {PERSUASION_LESSONS.map((lesson) => {
            const done = completedLessons.includes(lesson.id);
            return (
              <GlassCard key={lesson.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-[#64748B] tabular-nums">
                        {String(lesson.order).padStart(2, '0')}
                      </span>
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        {lesson.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleLesson(lesson.id)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 cursor-pointer ${
                        done ? 'text-emerald-700' : 'text-[#64748B] hover:text-[#2563EB]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {done ? 'Done' : 'Complete'}
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    {lesson.summary}
                  </p>

                  <p className="text-xs text-[#1E3A8A] bg-[#EFF6FF]/70 border border-[#BFDBFE]/80 rounded-lg p-2.5">
                    <span className="font-semibold">Ethical principle:</span>{' '}
                    {lesson.ethicalPrinciple}
                  </p>

                  <ul className="space-y-1 text-xs text-[#334155]">
                    {lesson.howToApply.map((item, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-[#2563EB] font-bold">·</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/75 p-3 space-y-1.5 text-xs">
                    {lesson.dialogueExample.map((turn, i) => (
                      <p key={i} className="text-[#334155]">
                        <span className="font-bold text-[#0F172A]">{turn.speaker}:</span>{' '}
                        &ldquo;{turn.text}&rdquo;
                      </p>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-rose-200/80 bg-rose-50/70 p-2.5 text-xs text-rose-900 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  <span>
                    <span className="font-semibold">Red line:</span> {lesson.redLineWarning}
                  </span>
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <GlassCard className="p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] px-1">
              6 Practice Scenarios
            </p>
            <div className="space-y-1.5">
              {PERSUASION_EXERCISES.map((ex, idx) => {
                const best = bestForExercise(ex.id);
                const selected = idx === activeIdx;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => selectExercise(idx)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                      selected
                        ? 'bg-[#EFF6FF] border-[#93C5FD]'
                        : 'bg-white/65 border-slate-200/75 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#2563EB] truncate">
                        {ex.principleFocus}
                      </span>
                      {best !== null ? (
                        <span className="font-mono font-bold text-emerald-700 shrink-0 tabular-nums">
                          {best}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs font-bold text-[#0F172A]">{ex.title}</p>
                  </button>
                );
              })}
            </div>
          </GlassCard>

          <div className="lg:col-span-2 space-y-5">
            <GlassCard className="p-6 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#2563EB]">{exercise.principleFocus}</p>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">{exercise.title}</h3>
                <p className="text-xs text-[#475569]">{exercise.scenario}</p>
              </div>

              <div className="rounded-xl border border-slate-200/85 bg-white/85 p-4 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Buyer says
                </p>
                <p className="text-sm font-medium text-[#0F172A]">
                  &ldquo;{exercise.buyerStatement}&rdquo;
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-emerald-50/75 border border-emerald-200/80 p-3 text-emerald-950">
                  <span className="font-semibold">Goal:</span> {exercise.ethicalGoal}
                </div>
                <div className="rounded-lg bg-rose-50/75 border border-rose-200/80 p-3 text-rose-950">
                  <span className="font-semibold">Avoid:</span> {exercise.avoidTrap}
                </div>
              </div>

              <form onSubmit={handleEvaluate} className="space-y-3">
                <textarea
                  rows={4}
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder="Write your ethical, value-based response..."
                  className="w-full px-4 py-3 rounded-xl bg-white/85 border border-slate-200/90 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                />
                {error ? (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                ) : null}
                <GlassButton type="submit" disabled={!responseText.trim() || submitting}>
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  <span>{submitting ? 'Reviewing...' : 'Evaluate ethics & value'}</span>
                </GlassButton>
              </form>
            </GlassCard>

            {result ? (
              <GlassCard className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/75 pb-4">
                  <div>
                    <p className="text-xs text-[#64748B]">Verdict</p>
                    <p
                      className={`font-display text-lg font-bold ${
                        result.verdict === 'Ethical Pass'
                          ? 'text-emerald-700'
                          : result.verdict === 'Manipulation Risk'
                            ? 'text-rose-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {result.verdict}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wide text-[#64748B]">Overall</p>
                    <p className="font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
                      {Math.round(result.overallScore)}/100
                    </p>
                  </div>
                </div>

                {result.ethicalFlags.length > 0 ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 space-y-1">
                    <p className="font-semibold">Red-line tactics flagged</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {result.ethicalFlags.map((flag, i) => (
                        <li key={i}>{flag}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    { label: 'Clarity', val: result.clarityScore },
                    { label: 'Value', val: result.valueScore },
                    { label: 'Ethics', val: result.ethicsScore },
                    { label: 'Empathy', val: result.empathyScore },
                    { label: 'Evidence', val: result.evidenceScore },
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

                <p className="text-sm text-[#334155] leading-relaxed">{result.feedback}</p>

                <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/75 p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#1E3A8A]">Stronger ethical response</p>
                  <p className="text-sm font-medium text-[#0F172A]">
                    &ldquo;{result.strongerVersion}&rdquo;
                  </p>
                  <p className="text-xs text-[#334155] leading-relaxed">{result.whyStronger}</p>
                </div>
              </GlassCard>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};

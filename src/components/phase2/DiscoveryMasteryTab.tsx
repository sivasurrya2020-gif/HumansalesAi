import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Heart,
  Layers,
  Loader2,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import {
  DISCOVERY_FRAMEWORKS,
  EMOTIONAL_BOUNDARIES,
  EMOTIONAL_DISCOVERY_QUESTIONS,
  OPEN_ENDED_LESSONS,
  QUESTION_BUILDER_PROMPTS,
  QUESTION_CATEGORIES,
} from '../../data/discoveryMasteryData';
import {
  QuestionBuilderAttempt,
  QuestionEvaluationResult,
} from '../../types/phase2Mastery';
import { evaluatePhase2Question } from '../../utils/api';
import { GlassButton, GlassCard } from '../ui';

type DiscoverySubTab = 'open' | 'emotional' | 'categories' | 'frameworks' | 'builder';

interface DiscoveryMasteryTabProps {
  completedLessons: string[];
  questionAttempts: QuestionBuilderAttempt[];
  onToggleLesson: (lessonId: string) => void;
  onRecordQuestionAttempt: (attempt: QuestionBuilderAttempt) => void;
}

export const DiscoveryMasteryTab: React.FC<DiscoveryMasteryTabProps> = ({
  completedLessons,
  questionAttempts,
  onToggleLesson,
  onRecordQuestionAttempt,
}) => {
  const [subTab, setSubTab] = useState<DiscoverySubTab>('open');
  const [promptIdx, setPromptIdx] = useState(0);
  const [draftQuestion, setDraftQuestion] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<QuestionEvaluationResult | null>(null);

  const activePrompt = QUESTION_BUILDER_PROMPTS[promptIdx];

  const handleEvaluateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftQuestion.trim() || evaluating) return;
    setEvalError(null);
    setEvaluating(true);
    try {
      const res = await evaluatePhase2Question({
        prompt: activePrompt,
        userQuestion: draftQuestion.trim(),
      });
      setEvaluation(res);
      onRecordQuestionAttempt({
        promptId: activePrompt.id,
        userQuestion: draftQuestion.trim(),
        overallScore: Math.round(res.overallScore),
        evaluatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Could not evaluate question right now.');
    } finally {
      setEvaluating(false);
    }
  };

  const selectPrompt = (idx: number) => {
    setPromptIdx(idx);
    setDraftQuestion('');
    setEvaluation(null);
    setEvalError(null);
  };

  const subTabs: { id: DiscoverySubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'open', label: 'Open-ended', icon: MessageSquare },
    { id: 'emotional', label: 'Emotional discovery', icon: Heart },
    { id: 'categories', label: '10 categories', icon: Layers },
    { id: 'frameworks', label: 'SPIN & frameworks', icon: Compass },
    { id: 'builder', label: 'Question Builder', icon: Sparkles },
  ];

  const bestForPrompt = (id: string) => {
    const matches = questionAttempts.filter((a) => a.promptId === id);
    if (matches.length === 0) return null;
    return Math.max(...matches.map((m) => m.overallScore));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'open' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {OPEN_ENDED_LESSONS.map((lesson) => {
            const done = completedLessons.includes(lesson.id);
            return (
              <GlassCard key={lesson.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      {lesson.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onToggleLesson(lesson.id)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 cursor-pointer ${
                        done ? 'text-emerald-700' : 'text-[#64748B] hover:text-[#2563EB]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {done ? 'Done' : 'Mark done'}
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    {lesson.summary}
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#334155]">
                    {lesson.points.map((pt, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-[#2563EB] font-bold">·</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="grid grid-cols-1 gap-2 pt-1">
                    <div className="rounded-lg border border-rose-200/80 bg-rose-50/70 p-2.5 text-xs">
                      <span className="font-semibold text-rose-800">Weak: </span>
                      <span className="text-rose-900">&ldquo;{lesson.weakExample}&rdquo;</span>
                    </div>
                    <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-2.5 text-xs">
                      <span className="font-semibold text-emerald-800">Better: </span>
                      <span className="text-emerald-900">&ldquo;{lesson.strongExample}&rdquo;</span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#64748B] border-t border-slate-200/70 pt-2.5">
                  <span className="font-semibold text-[#334155]">Why it works:</span>{' '}
                  {lesson.whyItWorks}
                </p>
              </GlassCard>
            );
          })}
        </div>
      ) : null}

      {subTab === 'emotional' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {EMOTIONAL_DISCOVERY_QUESTIONS.map((item) => (
              <GlassCard key={item.question} className="p-5 space-y-2.5">
                <p className="font-display text-sm font-bold text-[#0F172A]">
                  &ldquo;{item.question}&rdquo;
                </p>
                <p className="text-xs text-[#475569] leading-relaxed">
                  <span className="font-semibold text-[#334155]">When to use:</span>{' '}
                  {item.whenToUse}
                </p>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  <span className="font-semibold text-[#2563EB]">Why it feels safe:</span>{' '}
                  {item.whyItFeelsSafe}
                </p>
              </GlassCard>
            ))}
          </div>

          <GlassCard className="p-6 space-y-4 border-amber-200/80 bg-amber-50/55">
            <div className="flex items-center gap-2 text-amber-800">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                When NOT to ask personal or emotionally sensitive questions
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EMOTIONAL_BOUNDARIES.map((b) => (
                <div
                  key={b.title}
                  className="rounded-xl border border-amber-200/70 bg-white/80 p-4 space-y-1"
                >
                  <p className="text-xs font-bold text-[#0F172A]">{b.title}</p>
                  <p className="text-xs text-[#475569] leading-relaxed">{b.guidance}</p>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      ) : null}

      {subTab === 'categories' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {QUESTION_CATEGORIES.map((cat, idx) => (
            <GlassCard key={cat.id} className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  {idx + 1}. {cat.label} questions
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{cat.purpose}</p>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/80 p-2.5 text-xs text-[#64748B]">
                <span className="font-semibold text-[#334155]">Avoid: </span>
                &ldquo;{cat.weakExample}&rdquo;
              </div>
              <div className="space-y-1.5">
                {cat.strongExamples.map((ex, i) => (
                  <p
                    key={i}
                    className="text-xs text-[#0F172A] bg-[#EFF6FF]/75 border border-[#BFDBFE]/80 rounded-lg p-2.5"
                  >
                    &ldquo;{ex}&rdquo;
                  </p>
                ))}
              </div>
              <p className="text-xs text-[#64748B]">
                <span className="font-semibold text-[#2563EB]">Tip:</span> {cat.tip}
              </p>
            </GlassCard>
          ))}
        </div>
      ) : null}

      {subTab === 'frameworks' ? (
        <div className="space-y-5">
          {DISCOVERY_FRAMEWORKS.map((fw) => (
            <GlassCard key={fw.id} className="p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-[#0F172A]">{fw.name}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{fw.summary}</p>
                <p className="text-xs text-[#64748B]">
                  <span className="font-semibold text-[#2563EB]">Best for:</span> {fw.bestFor}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {fw.stages.map((st) => (
                  <div
                    key={st.label}
                    className="rounded-xl border border-slate-200/80 bg-white/75 p-3.5 space-y-1.5"
                  >
                    <p className="text-xs font-bold text-[#0F172A]">{st.label}</p>
                    <p className="text-[11px] text-[#64748B]">{st.focus}</p>
                    <p className="text-xs text-[#1E40AF] italic">&ldquo;{st.exampleQuestion}&rdquo;</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-slate-200/75 bg-slate-50/75 p-4 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Example exchange
                </p>
                {fw.sampleExchange.map((turn, i) => (
                  <p key={i} className="text-xs text-[#334155]">
                    <span className="font-bold text-[#0F172A]">{turn.speaker}:</span>{' '}
                    &ldquo;{turn.text}&rdquo;
                  </p>
                ))}
              </div>
            </GlassCard>
          ))}
        </div>
      ) : null}

      {subTab === 'builder' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <GlassCard className="p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] px-1">
              12 Practice Prompts
            </p>
            <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
              {QUESTION_BUILDER_PROMPTS.map((p, idx) => {
                const best = bestForPrompt(p.id);
                const selected = idx === promptIdx;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPrompt(idx)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition-colors border cursor-pointer flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]'
                        : 'bg-white/65 border-slate-200/70 text-[#334155] hover:bg-white'
                    }`}
                  >
                    <span className="font-semibold truncate">
                      {idx + 1}. {p.title}
                    </span>
                    {best !== null ? (
                      <span className="font-mono text-[11px] font-bold text-emerald-700 shrink-0 tabular-nums">
                        {best}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </GlassCard>

          <div className="lg:col-span-2 space-y-5">
            <GlassCard className="p-6 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#2563EB] uppercase tracking-wide">
                  Prompt {promptIdx + 1} · {activePrompt.recommendedCategory.replace('_', '-')} focus
                </p>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  {activePrompt.title}
                </h3>
                <p className="text-xs text-[#64748B]">{activePrompt.context}</p>
              </div>

              <div className="rounded-xl border border-slate-200/85 bg-white/85 p-4 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Prospect says
                </p>
                <p className="text-sm font-medium text-[#0F172A] leading-relaxed">
                  &ldquo;{activePrompt.prospectStatement}&rdquo;
                </p>
              </div>

              <p className="text-xs text-[#475569]">
                <span className="font-semibold text-[#0F172A]">Coach hint:</span>{' '}
                {activePrompt.focusHint}
              </p>

              <form onSubmit={handleEvaluateQuestion} className="space-y-3">
                <textarea
                  rows={3}
                  value={draftQuestion}
                  onChange={(e) => setDraftQuestion(e.target.value)}
                  placeholder="Type the exact next question you would ask..."
                  className="w-full px-4 py-3 rounded-xl bg-white/85 border border-slate-200/90 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                />
                {evalError ? (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {evalError}
                  </p>
                ) : null}
                <GlassButton type="submit" disabled={!draftQuestion.trim() || evaluating}>
                  {evaluating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>{evaluating ? 'Evaluating...' : 'Evaluate my question'}</span>
                </GlassButton>
              </form>
            </GlassCard>

            {evaluation ? (
              <GlassCard className="p-6 space-y-5">
                <div className="flex items-center justify-between gap-4 border-b border-slate-200/75 pb-4">
                  <div>
                    <p className="text-xs font-semibold text-[#64748B]">Question evaluation</p>
                    <p className="font-display text-lg font-bold text-[#0F172A]">
                      8-Dimension Breakdown
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wide text-[#64748B]">Overall</p>
                    <p className="font-mono text-2xl font-bold tabular-nums text-[#2563EB]">
                      {Math.round(evaluation.overallScore)}/100
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Relevance', val: evaluation.scores.relevance },
                    { label: 'Naturalness', val: evaluation.scores.naturalness },
                    { label: 'Clarity', val: evaluation.scores.clarity },
                    { label: 'Open-ended', val: evaluation.scores.openEndedQuality },
                    { label: 'Emotional IQ', val: evaluation.scores.emotionalIntelligence },
                    { label: 'Listening', val: evaluation.scores.listening },
                    { label: 'Follow-up', val: evaluation.scores.followUpQuality },
                    {
                      label: 'Pressure (lower=better)',
                      val: evaluation.scores.pressureLevel,
                      invert: true,
                    },
                  ].map((item) => {
                    const rounded = Math.round(item.val);
                    const good = item.invert ? rounded <= 25 : rounded >= 75;
                    return (
                      <div
                        key={item.label}
                        className="rounded-xl border border-slate-200/80 bg-white/75 p-3"
                      >
                        <p className="text-[11px] text-[#64748B] truncate">{item.label}</p>
                        <p
                          className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                            good ? 'text-emerald-700' : 'text-[#0F172A]'
                          }`}
                        >
                          {rounded}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-emerald-700">Strengths</p>
                    <ul className="space-y-1 text-xs text-[#334155]">
                      {evaluation.strengths.map((s, i) => (
                        <li key={i}>· {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-amber-700">What to tighten</p>
                    <ul className="space-y-1 text-xs text-[#334155]">
                      {evaluation.issues.map((s, i) => (
                        <li key={i}>· {s}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/75 p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#1E3A8A]">Better version</p>
                  <p className="text-sm font-medium text-[#0F172A]">
                    &ldquo;{evaluation.betterVersion}&rdquo;
                  </p>
                  <p className="text-xs text-[#334155] leading-relaxed">{evaluation.whyBetter}</p>
                </div>
              </GlassCard>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};

import React from 'react';
import { AlertTriangle, CheckCircle2, MessageSquareQuote, Sparkles } from 'lucide-react';
import { Phase2Scorecard, Phase2ScoreDimensions } from '../../types/phase2Mastery';
import { GlassCard, GlassProgressRing } from '../ui';

interface Phase2ScorecardPanelProps {
  scorecard: Phase2Scorecard;
}

const DIMENSION_LABELS: { key: keyof Phase2ScoreDimensions; label: string }[] = [
  { key: 'discovery', label: 'Discovery' },
  { key: 'listening', label: 'Listening' },
  { key: 'questionQuality', label: 'Question Quality' },
  { key: 'emotionalIntelligence', label: 'Emotional Intelligence' },
  { key: 'negotiation', label: 'Negotiation' },
  { key: 'valueCommunication', label: 'Value Communication' },
  { key: 'ethicalPersuasion', label: 'Ethical Persuasion' },
  { key: 'professionalism', label: 'Professionalism' },
];

export const Phase2ScorecardPanel: React.FC<Phase2ScorecardPanelProps> = ({ scorecard }) => {
  return (
    <div className="space-y-5">
      <GlassCard className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/75 pb-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              Performance Scorecard
            </p>
            <h3 className="font-display text-xl font-bold text-[#0F172A]">
              Conversation Evaluation
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">{scorecard.executiveSummary}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <GlassProgressRing value={scorecard.overallScore} size={74} strokeWidth={6} />
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Overall
              </p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
                {Math.round(scorecard.overallScore)}/100
              </p>
            </div>
          </div>
        </div>

        {scorecard.ethicalFlags.length > 0 ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50/85 p-4 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs text-rose-900">
              <p className="font-semibold">Ethical guardrails triggered</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {scorecard.ethicalFlags.map((flag, idx) => (
                  <li key={idx}>{flag}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {DIMENSION_LABELS.map(({ key, label }) => {
            const val = Math.max(0, Math.min(100, Math.round(scorecard.dimensions[key] ?? 0)));
            const barColor =
              val >= 75 ? 'bg-emerald-500' : val >= 55 ? 'bg-[#2563EB]' : 'bg-amber-500';
            return (
              <div
                key={key}
                className="rounded-xl border border-slate-200/80 bg-white/70 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#334155]">{label}</span>
                  <span className="font-mono font-bold tabular-nums text-[#0F172A]">{val}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${barColor}`}
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/75 p-4 space-y-1">
          <p className="text-xs font-semibold text-[#1E3A8A]">Buyer motivation revealed</p>
          <p className="text-sm text-[#1E40AF] leading-relaxed">{scorecard.revealedMotivation}</p>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <GlassCard className="p-5 space-y-3">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            <h4 className="font-display text-sm font-bold text-[#0F172A]">What worked well</h4>
          </div>
          <ul className="space-y-2 text-sm text-[#334155] leading-relaxed">
            {scorecard.strengths.map((s, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="text-emerald-600 font-bold">·</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-700">
            <Sparkles className="w-4 h-4" />
            <h4 className="font-display text-sm font-bold text-[#0F172A]">Focus next</h4>
          </div>
          <ul className="space-y-2 text-sm text-[#334155] leading-relaxed">
            {scorecard.improvements.map((s, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="text-amber-600 font-bold">·</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>

      {scorecard.conversationExamples.length > 0 ? (
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="w-4 h-4 text-[#2563EB]" />
            <h4 className="font-display text-base font-bold text-[#0F172A]">
              Evidence from your actual conversation
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {scorecard.conversationExamples.map((ex, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200/80 bg-white/75 p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-[#475569]">{ex.speaker}</span>
                  <span className={ex.impact === 'strength' ? 'text-emerald-700' : 'text-amber-700'}>
                    {ex.impact === 'strength' ? 'Strength' : 'Improve'}
                  </span>
                </div>
                <blockquote className="text-xs italic text-[#0F172A] border-l-2 border-[#2563EB]/50 pl-3">
                  &ldquo;{ex.quote}&rdquo;
                </blockquote>
                <p className="text-xs text-[#475569] leading-relaxed">{ex.note}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      ) : null}

      {scorecard.rewrites.length > 0 ? (
        <GlassCard className="p-6 space-y-4">
          <h4 className="font-display text-base font-bold text-[#0F172A]">Suggested rewrites</h4>
          <div className="space-y-3">
            {scorecard.rewrites.map((rw, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200/80 bg-white/75 p-4 grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                    You said
                  </p>
                  <p className="text-xs text-[#334155]">&ldquo;{rw.original}&rdquo;</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2563EB]">
                    Stronger version
                  </p>
                  <p className="text-xs font-medium text-[#0F172A]">&ldquo;{rw.better}&rdquo;</p>
                  <p className="text-xs text-[#64748B]">{rw.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      ) : null}
    </div>
  );
};

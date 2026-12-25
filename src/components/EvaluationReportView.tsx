import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Download,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { RecommendedNextSession, SavedSession } from '../types';
import { formatMoney, getModeLabel } from '../data/constants';
import { Avatar } from './Avatar';
import { GlassButton, GlassCard, GlassProgressRing, LiquidGlassPanel } from './ui/glass';
import { ComparisonBars } from './ui/charts';

interface EvaluationReportViewProps {
  session: SavedSession;
  onBack: () => void;
  onPracticeAgain: () => void;
  onStartRecommended: (rec: RecommendedNextSession) => void;
  onOpenInCoach: (session: SavedSession) => void;
  onOpenBreakdown?: (session: SavedSession) => void;
}

export const EvaluationReportView: React.FC<EvaluationReportViewProps> = ({
  session,
  onBack,
  onPracticeAgain,
  onStartRecommended,
  onOpenInCoach,
  onOpenBreakdown,
}) => {
  const [showTranscript, setShowTranscript] = useState(false);
  const { report, prospect } = session;

  const ringColor: 'emerald' | 'amber' | 'blue' =
    report.totalScore >= 75 ? 'emerald' : report.totalScore >= 50 ? 'amber' : 'blue';

  const heroAccent: 'emerald' | 'amber' | 'blue' =
    report.totalScore >= 75 ? 'emerald' : report.totalScore >= 50 ? 'amber' : 'blue';

  const barColor = (score: number) =>
    score >= 8 ? '#10b981' : score >= 6 ? '#8b5cf6' : score >= 4 ? '#f59e0b' : '#f43f5e';

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      {/* Header back bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/[0.08] print:hidden">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to dashboard
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenBreakdown && session.messages.filter((m) => !m.isSystemNote).length >= 2 && (
            <GlassButton variant="primary" size="sm" onClick={() => onOpenBreakdown(session)}>
              10-Stage Call Breakdown
            </GlassButton>
          )}
          <GlassButton variant="glass" size="sm" onClick={() => onOpenInCoach(session)}>
            <Sparkles className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
            Review with AI Coach
          </GlassButton>
          <GlassButton
            variant="glass"
            size="sm"
            onClick={() => {
              const lines = [
                `HumanSales AI — Transcript`,
                `Prospect: ${prospect.fullName} (${session.personality})`,
                `Offer: ${session.industry} (${formatMoney(session.offerPrice, session.currency)})`,
                `Score: ${report.totalScore}/100 (${report.outcomeVerdict})`,
                '',
                ...session.messages.map(
                  (m) => `[${m.timestamp}] ${m.sender === 'user' ? 'You' : prospect.fullName}: ${m.text}`
                ),
              ];
              const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `humansales-${session.id}.txt`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Download transcript
          </GlassButton>
          <GlassButton variant="glass" size="sm" onClick={onPracticeAgain}>
            <RotateCcw className="w-3.5 h-3.5" />
            Try again
          </GlassButton>
        </div>
      </div>

      {/* Hero Score Overview */}
      <LiquidGlassPanel
        accent={heroAccent}
        className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-3">
            <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="md" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {session.title || prospect.fullName} · {session.personality}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {getModeLabel(session.mode)} · {session.industry}
                {session.offerPrice > 0
                  ? ` · ${formatMoney(session.offerPrice, session.currency)}`
                  : ''}{' '}
                · {session.market || 'UK'} · {session.difficulty}
              </p>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {report.outcomeVerdict}
          </h1>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {report.executiveSummary}
          </p>
          {report.callSummary && (
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 pt-1">
              {report.callSummary}
            </p>
          )}
          {report.honestNotice && (
            <p className="text-xs text-cyan-800 dark:text-cyan-300/90 bg-cyan-500/10 border border-cyan-500/25 rounded-xl p-3">
              {report.honestNotice}
            </p>
          )}
          {report.verdictReasons && report.verdictReasons.length > 0 && (
            <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1 pt-1">
              {report.verdictReasons.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          )}
          {report.objectionsRaised && report.objectionsRaised.length > 0 && (
            <p className="text-xs text-amber-700 dark:text-amber-300/90 pt-1">
              Objections tracked: {report.objectionsRaised.join(' · ')}
            </p>
          )}
        </div>

        <div className="shrink-0 flex flex-col items-center md:items-end gap-2 border-t md:border-t-0 md:border-l border-slate-200/70 dark:border-white/[0.08] pt-5 md:pt-0 md:pl-8">
          <GlassProgressRing
            value={report.totalScore}
            size={120}
            strokeWidth={9}
            color={ringColor}
            label={`${report.totalScore}`}
            sublabel="/100"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums text-center md:text-right">
            Final trust {session.finalState.trustScore}/100 · {session.finalState.emotion}
          </p>
        </div>
      </LiquidGlassPanel>

      {/* Category Breakdown */}
      <LiquidGlassPanel className="p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Skill-by-skill breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Honest scores out of 10 across every core stage
          </p>
        </div>

        <ComparisonBars
          items={report.categories.map((cat) => ({
            label: cat.name,
            value: cat.score,
            max: 10,
            color: barColor(cat.score),
            display: `${cat.score}/10`,
          }))}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 pt-2 border-t border-slate-200/70 dark:border-white/[0.08]">
          {report.categories.map((cat) => (
            <p
              key={cat.name}
              className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed"
            >
              <strong className="text-slate-900 dark:text-slate-200">{cat.name}:</strong>{' '}
              {cat.comment}
            </p>
          ))}
        </div>
      </LiquidGlassPanel>

      {/* Observable Presentation & Delivery Feedback (Live Calls) */}
      {report.presentationFeedback && report.presentationFeedback.length > 0 && (
        <LiquidGlassPanel className="p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Observable presentation &amp; delivery
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Grounded only in measurable speaking clarity, pauses, and pacing — never hidden emotion
              guesses.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.presentationFeedback.map((pf, idx) => (
              <div key={idx} className="p-4 rounded-xl hs-neu-inset space-y-1.5">
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {pf.area}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {pf.observation}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Tip: {pf.tip}
                </p>
              </div>
            ))}
          </div>
        </LiquidGlassPanel>
      )}

      {/* Strengths, Mistakes, Missed Opportunities */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <GlassCard className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            What you did well
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {report.didWell.map((item, i) => (
              <li
                key={i}
                className="pb-2.5 border-b border-slate-200/70 dark:border-white/[0.06] last:border-b-0 last:pb-0"
              >
                {item}
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-rose-600 dark:text-rose-400">
            Biggest mistakes
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {report.biggestMistakes.map((item, i) => (
              <li
                key={i}
                className="pb-2.5 border-b border-slate-200/70 dark:border-white/[0.06] last:border-b-0 last:pb-0"
              >
                {item}
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-amber-600 dark:text-amber-400">
            Missed opportunities
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {report.missedOpportunities.map((item, i) => (
              <li
                key={i}
                className="pb-2.5 border-b border-slate-200/70 dark:border-white/[0.06] last:border-b-0 last:pb-0"
              >
                {item}
              </li>
            ))}
          </ul>
        </GlassCard>
      </section>

      {/* Better Responses Comparison */}
      {report.betterResponses.length > 0 && (
        <LiquidGlassPanel className="overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200/70 dark:border-white/[0.08]">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Better responses you could have used
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Natural conversational rewrites matched to your market
            </p>
          </div>
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.07]">
            {report.betterResponses.map((item, idx) => (
              <div key={idx} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      What you sent
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      &ldquo;{item.yourMessage}&rdquo;
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-violet-600 dark:text-violet-400">
                      Stronger reply
                    </p>
                    <p className="text-sm text-slate-900 dark:text-white font-medium leading-relaxed">
                      &ldquo;{item.betterMessage}&rdquo;
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Why it works: {item.whyItWorks}
                </p>
              </div>
            ))}
          </div>
        </LiquidGlassPanel>
      )}

      {/* Exact messages that need improvement */}
      {report.exactImprovements.length > 0 && (
        <LiquidGlassPanel className="overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200/70 dark:border-white/[0.08]">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Exact messages to sharpen
            </h2>
          </div>
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.07]">
            {report.exactImprovements.map((item, idx) => (
              <div key={idx} className="p-6 space-y-2">
                <p className="text-sm text-slate-900 dark:text-slate-200">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <p className="text-xs text-rose-600 dark:text-rose-300/90">Issue: {item.issue}</p>
                <p className="text-xs text-emerald-700 dark:text-emerald-300/95">
                  Rewrite: &ldquo;{item.suggestedRewrite}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </LiquidGlassPanel>
      )}

      {/* Prospect Behind-the-Scenes Debrief */}
      <GlassCard className="p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Behind the scenes: {prospect.fullName}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hidden context you were working with during the conversation
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs leading-relaxed">
          <div className="space-y-2">
            <p className="font-medium text-slate-900 dark:text-slate-200">Hidden backstory</p>
            <p className="text-slate-600 dark:text-slate-400">{prospect.hiddenBackstory}</p>
            <p className="font-medium text-slate-900 dark:text-slate-200 pt-2">
              Financial concerns
            </p>
            <p className="text-slate-600 dark:text-slate-400">{prospect.financialConcerns}</p>
          </div>
          <div className="space-y-2">
            <p className="font-medium text-slate-900 dark:text-slate-200">Hidden objections</p>
            <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
              {prospect.hiddenObjections.map((obj, idx) => (
                <li key={idx}>• {obj}</li>
              ))}
            </ul>
          </div>
        </div>
      </GlassCard>

      {/* Recommended Next Practice Session */}
      <LiquidGlassPanel
        accent="violet"
        className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 print:hidden"
      >
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
            Recommended next practice session
          </p>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {getModeLabel(report.recommendedNextSession.mode)} ·{' '}
            {report.recommendedNextSession.industry} · {report.recommendedNextSession.difficulty}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Objective: {report.recommendedNextSession.objective} —{' '}
            {report.recommendedNextSession.reason}
          </p>
        </div>
        <GlassButton
          variant="primary"
          size="lg"
          onClick={() => onStartRecommended(report.recommendedNextSession)}
        >
          Start recommended drill
          <ArrowRight className="w-4 h-4" />
        </GlassButton>
      </LiquidGlassPanel>

      {/* Collapsible Full Transcript */}
      <GlassCard className="overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-200/40 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
        >
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            Full conversation transcript ({session.messages.length} messages)
          </span>
          {showTranscript ? (
            <ChevronUp className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          )}
        </button>
        {showTranscript && (
          <div className="px-6 py-4 border-t border-slate-200/70 dark:border-white/[0.08] space-y-3 max-h-96 overflow-y-auto">
            {session.messages.map((m) => (
              <div key={m.id} className="text-xs leading-relaxed">
                <span
                  className={`font-semibold ${
                    m.sender === 'user'
                      ? 'text-violet-600 dark:text-violet-400'
                      : 'text-blue-600 dark:text-blue-300'
                  }`}
                >
                  {m.sender === 'user' ? 'You' : prospect.fullName}
                </span>
                <span className="text-slate-400 dark:text-slate-500 ml-2 tabular-nums">
                  {m.timestamp}
                </span>
                <p className="text-slate-700 dark:text-slate-300 mt-0.5">{m.text}</p>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
};

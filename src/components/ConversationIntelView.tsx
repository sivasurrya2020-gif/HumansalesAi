import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, Loader2, Sparkles } from 'lucide-react';
import { ConversationIntelReport, SavedSession } from '../types';
import { computeTranscriptMetrics } from '../utils/conversationIntel';
import { analyzeConversationIntel } from '../utils/api';
import { historyDb } from '../utils/historyDb';
import { getModeLabel } from '../data/constants';
import { ComparisonBars, DonutChart, GlassButton, GlassCard, GlassChartContainer, GlassKPI, GlassModuleHero, GlassProgressRing, LiquidGlassPanel } from './ui';

interface ConversationIntelViewProps {
  sessions: SavedSession[];
  initialSessionId?: string | null;
}

export const ConversationIntelView: React.FC<ConversationIntelViewProps> = ({
  sessions,
  initialSessionId,
}) => {
  const [selectedId, setSelectedId] = useState<string>(initialSessionId || sessions[0]?.id || '');
  const [report, setReport] = useState<ConversationIntelReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const session = useMemo(
    () => sessions.find((s) => s.id === selectedId) || sessions[0] || null,
    [sessions, selectedId]
  );

  const liveMetrics = useMemo(() => (session ? computeTranscriptMetrics(session) : null), [session]);

  useEffect(() => {
    if (initialSessionId) setSelectedId(initialSessionId);
  }, [initialSessionId]);

  useEffect(() => {
    let active = true;
    setReport(null);
    setError(null);
    if (!session) return;
    historyDb.getConversationIntel(session.id).then((cached) => {
      if (active && cached) setReport(cached);
    });
    return () => {
      active = false;
    };
  }, [session?.id]);

  const handleAnalyze = async () => {
    if (!session || !liveMetrics) return;
    setIsLoading(true);
    setError(null);
    try {
      const next = await analyzeConversationIntel({
        sessionId: session.id,
        industry: session.industry,
        personality: session.personality,
        difficulty: session.difficulty,
        messages: session.messages,
        metrics: liveMetrics,
      });
      await historyDb.saveConversationIntel(next);
      setReport(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not run conversation intelligence.');
    } finally {
      setIsLoading(false);
    }
  };

  if (sessions.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-12 animate-fade-up">
        <GlassModuleHero
          accent="blue"
          kicker="AI Intelligence · Verified Transcript Metrics"
          title="Conversation Intelligence Pro"
          description="Complete any DM, Closer, Discovery, or Live Voice call first so real transcript metrics can be analysed."
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Elite Sales Training · Verified Transcript Metrics Only"
        title="Conversation Intelligence Pro"
        description="Deep talk-to-listen diagnostics, filler-word tracking, mistake breakdown, and rewritten responses built strictly from saved session transcripts."
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={session?.id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="px-3 py-2 rounded-xl hs-neu-inset text-xs text-slate-900 dark:text-white max-w-[260px] bg-transparent"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.prospect.fullName} · {getModeLabel(s.mode)} · {s.report.totalScore}/100
                </option>
              ))}
            </select>
            <GlassButton
              variant="primary"
              size="sm"
              disabled={isLoading || !session}
              onClick={handleAnalyze}
            >
              {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {report ? 'Re-analyse' : 'Run AI Analysis'}
            </GlassButton>
          </div>
        }
      />

      {liveMetrics && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <GlassChartContainer
            title="Talk-to-Listen Ratio"
            subtitle={`${liveMetrics.userWordCount + liveMetrics.prospectWordCount} total transcript words`}
          >
            <DonutChart
              segments={[
                { label: 'You', value: liveMetrics.userWordCount, color: '#3b82f6' },
                { label: 'Prospect', value: liveMetrics.prospectWordCount, color: '#22d3ee' },
              ]}
              centerValue={`${liveMetrics.talkToListenUserPct}%`}
              centerLabel="your share"
              size={128}
            />
          </GlassChartContainer>

          <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4 content-stretch">
            <GlassKPI
              label="Questions asked"
              value={liveMetrics.questionsAsked}
              tone="blue"
              sublabel={`${liveMetrics.openEndedQuestions} open · ${liveMetrics.closedEndedQuestions} closed`}
            />
            <GlassKPI
              label="Filler words"
              value={liveMetrics.fillerWordCount}
              tone={liveMetrics.fillerWordCount > 5 ? 'amber' : 'emerald'}
              sublabel={
                liveMetrics.fillerWordsFound.length > 0
                  ? liveMetrics.fillerWordsFound.slice(0, 2).map((f) => `${f.word} (${f.count})`).join(', ')
                  : 'None detected'
              }
            />
            <GlassKPI
              label="Audio pace"
              value={liveMetrics.avgWordsPerMinute ? `${liveMetrics.avgWordsPerMinute}` : 'Text'}
              suffix={liveMetrics.avgWordsPerMinute ? 'wpm' : undefined}
              sublabel={
                liveMetrics.longestPauseSeconds ? `Longest pause ${liveMetrics.longestPauseSeconds}s` : 'Not captured in text'
              }
            />
          </div>
        </div>
      )}

      {error && <p className="text-xs text-rose-500 dark:text-rose-400">{error}</p>}

      {!report ? (
        <GlassCard className="p-10 text-center space-y-2.5 border-dashed">
          <BarChart3 className="w-7 h-7 text-blue-500 mx-auto" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Ready to generate deep AI intelligence
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Click &ldquo;Run AI Analysis&rdquo; to produce a timeline, discovery &amp; closing scores, exact transcript mistakes, missed opportunities, better rewrites, and your improvement plan.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-5">
          <LiquidGlassPanel accent="blue" className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <GlassProgressRing
                  value={report.overallScore}
                  size={84}
                  strokeWidth={7}
                  color="blue"
                  label={`${report.overallScore}`}
                  sublabel="/100"
                />
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Overall Conversation Score</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                    Transcript-Verified Rubric
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                {report.honestNotice}
              </p>
            </div>

            <ComparisonBars
              items={[
                { label: 'Response clarity', value: report.dimensionScores.responseClarity, color: '#3b82f6' },
                { label: 'Discovery quality', value: report.dimensionScores.discoveryQuality, color: '#22d3ee' },
                { label: 'Objection handling', value: report.dimensionScores.objectionHandling, color: '#8b5cf6' },
                { label: 'Emotional rapport', value: report.dimensionScores.emotionalRapport, color: '#10b981' },
                { label: 'Closing effectiveness', value: report.dimensionScores.closingEffectiveness, color: '#6366f1' },
              ]}
            />
            <p className="text-xs text-slate-600 dark:text-slate-300">{report.dimensionScores.tonalityNote}</p>
          </LiquidGlassPanel>

          <div className="grid md:grid-cols-2 gap-4">
            <GlassCard className="p-5 space-y-2.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Mistakes Made</h2>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4 leading-relaxed">
                {report.mistakes.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </GlassCard>
            <GlassCard className="p-5 space-y-2.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Missed Opportunities</h2>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4 leading-relaxed">
                {report.missedOpportunities.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </GlassCard>
          </div>

          <GlassCard className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Conversation Timeline</h2>
            <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              {report.timeline.map((item, i) => (
                <div key={i} className="py-2.5 text-xs space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">{item.label} · {item.speaker}</p>
                  <p className="text-slate-500 dark:text-slate-400 italic">&ldquo;{item.excerpt}&rdquo;</p>
                  <p className="text-slate-700 dark:text-slate-300">{item.note}</p>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Better Alternative Responses</h2>
            {report.betterResponses.map((b, i) => (
              <div key={i} className="p-3.5 rounded-xl hs-neu-inset text-xs space-y-1.5">
                <p className="text-slate-500 dark:text-slate-400">Original: &ldquo;{b.original}&rdquo;</p>
                <p className="text-emerald-700 dark:text-emerald-300 font-medium">Stronger: &ldquo;{b.improved}&rdquo;</p>
                <p className="text-slate-600 dark:text-slate-300">{b.reason}</p>
              </div>
            ))}
          </GlassCard>

          <GlassCard className="p-5 space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Personal Improvement Plan</h2>
            <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-decimal pl-4 leading-relaxed">
              {report.improvementPlan.map((step, i) => <li key={i}>{step}</li>)}
            </ol>
          </GlassCard>
        </div>
      )}
    </div>
  );
};

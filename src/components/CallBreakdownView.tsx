import React, { useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Loader2, Sparkles } from 'lucide-react';
import { CallBreakdownReport, SavedSession } from '../types';
import { analyzeCallBreakdown } from '../utils/api';
import { historyDb } from '../utils/historyDb';
import { getModeLabel } from '../data/constants';
import { ComparisonBars, SmoothAreaChart } from './ui/charts';
import { GlassButton, GlassCard, GlassChartContainer, GlassModuleHero, GlassProgressRing, LiquidGlassPanel } from './ui/glass';

interface CallBreakdownViewProps {
  sessions: SavedSession[];
  initialSessionId?: string | null;
}

export const CallBreakdownView: React.FC<CallBreakdownViewProps> = ({ sessions, initialSessionId }) => {
  const eligible = sessions.filter((s) => s.messages.filter((m) => !m.isSystemNote).length >= 2);
  const [selectedId, setSelectedId] = useState<string>(initialSessionId || eligible[0]?.id || '');
  const [breakdown, setBreakdown] = useState<CallBreakdownReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openStageIdx, setOpenStageIdx] = useState<number>(0);

  const selectedSession = eligible.find((s) => s.id === selectedId) || null;

  useEffect(() => {
    if (initialSessionId && eligible.some((s) => s.id === initialSessionId)) {
      setSelectedId(initialSessionId);
    }
  }, [initialSessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!selectedId) {
      setBreakdown(null);
      return;
    }
    historyDb.getCallBreakdown(selectedId).then((cached) => {
      setBreakdown(cached);
      setError(null);
    });
  }, [selectedId]);

  const handleAnalyze = async () => {
    if (!selectedSession) return;
    setIsLoading(true);
    setError(null);
    try {
      const report = await analyzeCallBreakdown(selectedSession);
      await historyDb.saveCallBreakdown(report);
      setBreakdown(report);
      setOpenStageIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not analyze this call.');
    } finally {
      setIsLoading(false);
    }
  };

  const emotionHistory = selectedSession?.finalState?.emotionHistory || [];

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="10-Stage Transcript Analysis · Grounded strictly in real saved messages"
        title="Full Sales Call Breakdown"
        description="Inspect every turn from Opening to Close with evidence-backed coaching recommendations pulled strictly from your transcript."
        rightSlot={
          eligible.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="px-3 py-2 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white max-w-xs"
              >
                {eligible.map((s) => (
                  <option key={s.id} value={s.id} className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white">
                    {getModeLabel(s.mode)} · {s.prospect.fullName} ({s.report.totalScore}/100)
                  </option>
                ))}
              </select>
              <GlassButton
                variant="primary"
                size="sm"
                disabled={isLoading || !selectedSession}
                onClick={handleAnalyze}
              >
                {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {breakdown ? 'Re-analyse call' : 'Generate 10-stage breakdown'}
              </GlassButton>
            </div>
          ) : undefined
        }
      />

      {eligible.length === 0 ? (
        <GlassCard className="p-12 text-center space-y-2">
          <p className="text-base font-semibold text-slate-900 dark:text-white">No saved transcripts ready yet</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Complete a DM Setter, Closer, Live Voice Call, or Discovery Lab session first to analyse it across all 10 sales stages.
          </p>
        </GlassCard>
      ) : (
        <>
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {!breakdown && !isLoading && (
            <GlassCard className="p-10 text-center space-y-3 border-dashed">
              <p className="text-sm text-slate-900 dark:text-white font-semibold">
                Ready to analyse {selectedSession?.prospect.fullName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedSession?.messages.filter((m) => !m.isSystemNote).length} recorded messages will be broken down into Opening → Closing.
              </p>
              <GlassButton variant="primary" size="sm" onClick={handleAnalyze}>
                Run Breakdown
              </GlassButton>
            </GlassCard>
          )}

          {breakdown && (
            <div className="space-y-6">
              <LiquidGlassPanel accent="blue" className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-3xl">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Overall Breakdown Summary</p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{breakdown.summary}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{breakdown.honestNotice}</p>
                </div>
                <GlassProgressRing
                  value={breakdown.overallScore}
                  size={104}
                  color={breakdown.overallScore >= 75 ? 'emerald' : breakdown.overallScore >= 50 ? 'blue' : 'amber'}
                  label={`${breakdown.overallScore}`}
                  sublabel="/100"
                />
              </LiquidGlassPanel>

              <GlassChartContainer
                title="10-Stage Score Profile"
                subtitle="Evidence-scored performance across each sales stage"
              >
                <ComparisonBars
                  items={breakdown.stages.map((st, idx) => ({
                    label: `${idx + 1}. ${st.stage}`,
                    value: st.score,
                    max: 10,
                    color: st.score >= 7 ? '#10b981' : st.score >= 4 ? '#f59e0b' : '#f43f5e',
                    display: `${st.score}/10`,
                  }))}
                />
              </GlassChartContainer>

              {/* Conversation timeline flags */}
              <GlassCard elevated className="p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  Supported Conversation Events ({breakdown.events.length})
                </h2>
                {breakdown.events.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No major issues were supported directly by this transcript.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                    {breakdown.events.map((ev, idx) => (
                      <div key={idx} className="py-2.5 text-xs space-y-1">
                        <p className="font-semibold text-amber-700 dark:text-amber-300">
                          {ev.type}{ev.timestampRef ? ` · ${ev.timestampRef}` : ''}
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">Evidence: {ev.evidence}</p>
                        <p className="text-slate-500 dark:text-slate-400">Fix: {ev.suggestion}</p>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>

              {/* Optional saved emotional state timeline */}
              {emotionHistory.length > 1 && (
                <GlassChartContainer
                  title="Simulated Prospect Trust Timeline (Post-Call)"
                  subtitle="AI-simulated internal states tracked during roleplay — not real human emotion detection."
                >
                  <SmoothAreaChart
                    data={emotionHistory.map((pt) => ({
                      label: `T${pt.turn}`,
                      value: pt.trust,
                      secondary: `${pt.emotion} · Interest ${pt.interest}`,
                    }))}
                    maxVal={100}
                    height={165}
                    strokeColor="#8b5cf6"
                    unit="/100"
                  />
                </GlassChartContainer>
              )}

              {/* 10 Stage Accordion */}
              <div className="space-y-2">
                {breakdown.stages.map((st, idx) => {
                  const open = openStageIdx === idx;
                  return (
                    <GlassCard key={st.stage} elevated className="overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenStageIdx(open ? -1 : idx)}
                        className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-100/60 dark:hover:bg-white/[0.03] cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500 w-5">{idx + 1}.</span>
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{st.stage}</span>
                          {st.timestampRef && (
                            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{st.timestampRef}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`font-mono tabular-nums text-xs font-semibold ${
                              st.score >= 7
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : st.score >= 4
                                ? 'text-amber-600 dark:text-amber-300'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {st.score}/10
                          </span>
                          {open ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </button>
                      {open && (
                        <div className="p-4 pt-3 border-t border-slate-200/70 dark:border-white/[0.06] space-y-3 text-xs">
                          <div className="grid md:grid-cols-2 gap-3">
                            <div>
                              <p className="text-slate-500 dark:text-slate-400 font-medium">What you said</p>
                              <p className="text-slate-800 dark:text-slate-200 mt-0.5">{st.userSaid}</p>
                            </div>
                            <div>
                              <p className="text-slate-500 dark:text-slate-400 font-medium">What prospect said</p>
                              <p className="text-slate-800 dark:text-slate-200 mt-0.5">{st.prospectSaid}</p>
                            </div>
                            <div>
                              <p className="text-emerald-600 dark:text-emerald-400 font-medium">What worked</p>
                              <p className="text-slate-700 dark:text-slate-300 mt-0.5">{st.whatWorked}</p>
                            </div>
                            <div>
                              <p className="text-rose-600 dark:text-rose-400 font-medium">What did not work</p>
                              <p className="text-slate-700 dark:text-slate-300 mt-0.5">{st.whatDidNotWork}</p>
                            </div>
                          </div>
                          {st.missedOpportunities.length > 0 && (
                            <div>
                              <p className="text-slate-500 dark:text-slate-400 font-medium">Missed opportunities</p>
                              <ul className="text-slate-700 dark:text-slate-300 mt-0.5 list-disc list-inside">
                                {st.missedOpportunities.map((x, i) => <li key={i}>{x}</li>)}
                              </ul>
                            </div>
                          )}
                          {st.betterQuestions.length > 0 && (
                            <div>
                              <p className="text-violet-600 dark:text-violet-300 font-medium">Better questions</p>
                              <ul className="text-slate-800 dark:text-slate-200 mt-0.5 list-disc list-inside">
                                {st.betterQuestions.map((x, i) => <li key={i}>{x}</li>)}
                              </ul>
                            </div>
                          )}
                          {st.betterResponses.length > 0 && (
                            <div>
                              <p className="text-blue-600 dark:text-blue-300 font-medium">Better responses</p>
                              <ul className="text-slate-800 dark:text-slate-200 mt-0.5 list-disc list-inside">
                                {st.betterResponses.map((x, i) => <li key={i}>{x}</li>)}
                              </ul>
                            </div>
                          )}
                          <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                            <p className="text-slate-600 dark:text-slate-300">
                              <span className="text-slate-900 dark:text-white font-semibold">Recommendation:</span> {st.coachingRecommendation}
                            </p>
                          </div>
                        </div>
                      )}
                    </GlassCard>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

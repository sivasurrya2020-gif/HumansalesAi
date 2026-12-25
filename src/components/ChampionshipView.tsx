import React, { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { ChampionshipRecord, NavRoute, SavedSession } from '../types';
import { CHAMPIONSHIP_CHALLENGES } from '../data/enterpriseConstants';
import { GlassButton, GlassCard, GlassChartContainer, GlassModuleHero, GlassTabs, InteractiveBarChart } from './ui';

interface ChampionshipViewProps {
  sessions: SavedSession[];
  records: ChampionshipRecord[];
  onSaveRecord: (rec: ChampionshipRecord) => Promise<void>;
  onNavigate: (route: NavRoute) => void;
}

export const ChampionshipView: React.FC<ChampionshipViewProps> = ({
  sessions,
  records,
  onSaveRecord,
  onNavigate,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [notice, setNotice] = useState<string | null>(null);

  const visibleChallenges = useMemo(
    () =>
      categoryFilter === 'All'
        ? CHAMPIONSHIP_CHALLENGES
        : CHAMPIONSHIP_CHALLENGES.filter((c) => c.category === categoryFilter),
    [categoryFilter]
  );

  const recordRunFromLatestSession = async (challengeId: string) => {
    const ch = CHAMPIONSHIP_CHALLENGES.find((c) => c.id === challengeId);
    if (!ch) return;
    const matched = sessions.filter((s) => s.mode === ch.mode || (ch.mode === 'objections' && s.objectionType));
    const latest = matched[0] || sessions[0];
    if (!latest) {
      setNotice('Complete a matching roleplay first to enter your real score into this AI simulation challenge.');
      return;
    }
    const userScore = latest.report.totalScore || 0;
    const aiCompetitorScores = ch.competitors.map((comp) => ({
      name: comp.name,
      style: comp.style,
      score: comp.baseline,
    }));
    const allScores = [userScore, ...aiCompetitorScores.map((a) => a.score)].sort((a, b) => b - a);
    const rank = allScores.indexOf(userScore) + 1;
    const verdict = rank === 1 ? '1st Place (AI Simulation)' : `Rank #${rank} of ${allScores.length}`;

    await onSaveRecord({
      id: `ch-${Date.now()}`,
      challengeId: ch.id,
      challengeTitle: ch.title,
      category: ch.category,
      userScore,
      aiCompetitorScores,
      rank,
      verdict,
      createdAt: new Date().toISOString(),
    });
    setNotice(`Submitted your latest real session score (${userScore}/100) to ${ch.title}.`);
  };

  const personalBest = records.length > 0 ? Math.max(...records.map((r) => r.userScore)) : null;

  const latestRecord = records[0] || null;

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="amber"
        kicker="Elite Sales Training · AI Simulation Challenges (Not Real-User Multiplayer)"
        title="Global Sales Championship"
        description="Benchmark your latest real session score against calibrated AI sales challengers across daily, weekly, and category sprints."
        rightSlot={
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">Personal Best</p>
            <p className="font-mono text-3xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {personalBest !== null ? `${personalBest}/100` : '—'}
            </p>
          </div>
        }
      />

      <GlassTabs
        items={['All', 'Daily', 'Weekly', 'Setter', 'Closer', 'Objection', 'Cold Call', 'Full Call'].map((cat) => ({
          id: cat,
          label: cat,
        }))}
        active={categoryFilter}
        onChange={setCategoryFilter}
      />

      {notice && (
        <GlassCard className="px-4 py-2.5 text-xs text-blue-700 dark:text-blue-300 border-blue-500/25">
          {notice}
        </GlassCard>
      )}

      {latestRecord && (
        <GlassChartContainer
          title={`Latest Benchmark · ${latestRecord.challengeTitle}`}
          subtitle={`${latestRecord.verdict} · Your score vs AI competitor baselines`}
        >
          <InteractiveBarChart
            data={[
              { label: 'You', value: latestRecord.userScore },
              ...latestRecord.aiCompetitorScores.map((c) => ({ label: c.name, value: c.score, secondary: c.style })),
            ]}
            maxVal={100}
            barColor="violet"
          />
        </GlassChartContainer>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {visibleChallenges.map((ch) => (
          <GlassCard key={ch.id} lift className="p-5 space-y-3">
            <div>
              <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                {ch.category} · Target {ch.targetScore}+
              </p>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mt-0.5">{ch.title}</h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ch.description}</p>
            <div className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
              <p className="font-medium text-slate-700 dark:text-slate-200">AI Competitor Benchmarks:</p>
              {ch.competitors.map((c) => (
                <p key={c.name} className="font-mono tabular-nums">
                  {c.name} · {c.style} · {c.baseline}/100
                </p>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <GlassButton variant="glass" size="sm" onClick={() => onNavigate(ch.mode as NavRoute)}>
                Play Practice Round
              </GlassButton>
              <GlassButton variant="primary" size="sm" onClick={() => recordRunFromLatestSession(ch.id)}>
                Submit Latest Score
              </GlassButton>
            </div>
          </GlassCard>
        ))}
      </div>

      <GlassCard elevated className="p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-500" />
          Tournament History
        </h2>
        {records.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No challenge entries submitted yet. Complete any roleplay and submit your real score above.
          </p>
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
            {records.map((r) => (
              <div key={r.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{r.challengeTitle}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {r.category} · {new Date(r.createdAt).toLocaleDateString('en-GB')}
                  </p>
                </div>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {r.userScore}/100 · {r.verdict}
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
};

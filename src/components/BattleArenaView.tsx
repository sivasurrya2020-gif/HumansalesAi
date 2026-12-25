import React, { useState } from 'react';
import { Loader2, Swords } from 'lucide-react';
import { BattleArenaResult } from '../types';
import { BATTLE_ARENA_COMPETITORS } from '../data/enterpriseConstants';
import { evaluateBattleArena } from '../utils/api';
import { ComparisonBars } from './ui/charts';
import { GlassButton, GlassCard, GlassModuleHero, LiquidGlassPanel } from './ui/glass';

interface BattleArenaViewProps {
  results: BattleArenaResult[];
  onSaveResult: (rec: BattleArenaResult) => Promise<void>;
}

const ARENA_SCENARIOS = [
  {
    title: 'Price Pushback on £3,500 Coaching Offer',
    prompt: '“Look, I like what you shared, but £3,500 is a big jump. Another programme quoted me £1,200. Why would I pay nearly triple?”',
  },
  {
    title: 'Cold DM Reply Asking For Price Too Early',
    prompt: '“Just tell me how much it costs. I don’t have time for a call unless it’s under £500.”',
  },
  {
    title: 'Burned By Past Agency',
    prompt: '“I spent £6,000 last year with an agency that promised leads and disappeared. Honestly I don’t trust sales calls anymore.”',
  },
];

const selectCls =
  'w-full px-3.5 py-2.5 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500/45';
const optionCls = 'bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white';

export const BattleArenaView: React.FC<BattleArenaViewProps> = ({ results, onSaveResult }) => {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [compId, setCompId] = useState(BATTLE_ARENA_COMPETITORS[1].id);
  const [userResponse, setUserResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [latest, setLatest] = useState<(BattleArenaResult & { competitorReply: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scenario = ARENA_SCENARIOS[scenarioIdx];
  const competitor = BATTLE_ARENA_COMPETITORS.find((c) => c.id === compId) || BATTLE_ARENA_COMPETITORS[0];

  const handleBattle = async () => {
    if (!userResponse.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await evaluateBattleArena({
        scenarioTitle: scenario.title,
        scenarioPrompt: scenario.prompt,
        userResponse: userResponse.trim(),
        competitor,
      });
      const rec: BattleArenaResult = {
        id: `bat-${Date.now()}`,
        scenarioTitle: scenario.title,
        userScore: res.userScore,
        competitorName: competitor.name,
        competitorStrategy: competitor.strategy,
        competitorScore: res.competitorScore,
        winner: res.winner,
        whatCompetitorDidBetter: res.whatCompetitorDidBetter,
        whatUserDidBetter: res.whatUserDidBetter,
        strategyBreakdown: res.strategyBreakdown,
        createdAt: new Date().toISOString(),
      };
      await onSaveResult(rec);
      setLatest({ ...rec, competitorReply: res.competitorReply });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Battle evaluation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="amber"
        kicker="Elite Sales Training · Head-to-head AI strategy simulation"
        title="AI Competitor Battle Arena"
        description="Test your exact objection response head-to-head against distinct AI selling styles and inspect side-by-side scoring."
      />

      <div className="grid md:grid-cols-2 gap-4 text-xs">
        <label className="space-y-1.5 block">
          <span className="font-medium text-slate-700 dark:text-slate-300">Buyer Scenario</span>
          <select value={scenarioIdx} onChange={(e) => setScenarioIdx(Number(e.target.value))} className={selectCls}>
            {ARENA_SCENARIOS.map((s, i) => (
              <option key={s.title} value={i} className={optionCls}>{s.title}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 block">
          <span className="font-medium text-slate-700 dark:text-slate-300">AI Competitor Strategy</span>
          <select value={compId} onChange={(e) => setCompId(e.target.value)} className={selectCls}>
            {BATTLE_ARENA_COMPETITORS.map((c) => (
              <option key={c.id} value={c.id} className={optionCls}>{c.name} — {c.strategy}</option>
            ))}
          </select>
        </label>
      </div>

      <GlassCard elevated className="p-5 sm:p-6 space-y-3.5">
        <p className="text-xs text-slate-500 dark:text-slate-400">Prospect says:</p>
        <p className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">{scenario.prompt}</p>
        <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
          Opponent style ({competitor.strategy}): {competitor.description}
        </p>
        <textarea
          rows={4}
          value={userResponse}
          onChange={(e) => setUserResponse(e.target.value)}
          placeholder="Write your exact response to beat the AI competitor..."
          className="w-full p-3.5 rounded-xl hs-neu-inset bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-none focus:outline-none focus:ring-1 focus:ring-amber-500/45"
        />
        {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        <GlassButton variant="primary" size="md" disabled={isLoading || !userResponse.trim()} onClick={handleBattle}>
          {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Swords className="w-3.5 h-3.5" />}
          Compare Against {competitor.name}
        </GlassButton>
      </GlassCard>

      {latest && (
        <LiquidGlassPanel accent="amber" className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Winner: {latest.winner}</h2>
            <p className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">
              You {latest.userScore}/100 vs {latest.competitorName} {latest.competitorScore}/100
            </p>
          </div>
          <ComparisonBars
            items={[
              { label: 'Your Response', value: latest.userScore, color: '#3b82f6' },
              { label: latest.competitorName, value: latest.competitorScore, color: '#f59e0b' },
            ]}
          />
          <div className="p-3.5 rounded-xl hs-neu-inset text-xs space-y-1">
            <p className="font-semibold text-slate-900 dark:text-white">
              {latest.competitorName}’s ({latest.competitorStrategy}) response:
            </p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{latest.competitorReply}</p>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{latest.strategyBreakdown}</p>
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">What You Did Better</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                {latest.whatUserDidBetter.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-amber-700 dark:text-amber-400 mb-1">What {latest.competitorName} Did Better</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                {latest.whatCompetitorDidBetter.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </div>
          </div>
        </LiquidGlassPanel>
      )}

      {results.length > 0 && (
        <GlassCard elevated className="p-5 space-y-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Battle History</h2>
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
            {results.slice(0, 10).map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-700 dark:text-slate-200 truncate">
                  {r.scenarioTitle} vs {r.competitorName} ({r.competitorStrategy})
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                  {r.userScore}–{r.competitorScore} · {r.winner}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { EthicsAssessmentRecord } from '../types';
import { ETHICS_SCENARIOS } from '../data/enterpriseConstants';
import { evaluateEthicsScenario } from '../utils/api';
import { ComparisonBars } from './ui/charts';
import { GlassButton, GlassCard, GlassModuleHero, GlassProgressRing, LiquidGlassPanel } from './ui/glass';

interface EthicsLabViewProps {
  records: EthicsAssessmentRecord[];
  onSaveRecord: (rec: EthicsAssessmentRecord) => Promise<void>;
}

export const EthicsLabView: React.FC<EthicsLabViewProps> = ({ records, onSaveRecord }) => {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [userResponse, setUserResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [latest, setLatest] = useState<(EthicsAssessmentRecord & { modelResponse: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scenario = ETHICS_SCENARIOS[scenarioIdx];

  const handleSubmit = async () => {
    if (!userResponse.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await evaluateEthicsScenario({
        scenario: scenario as unknown as Record<string, unknown>,
        userResponse: userResponse.trim(),
      });
      const rec: EthicsAssessmentRecord = {
        id: `eth-${Date.now()}`,
        scenarioTitle: scenario.title,
        honestyScore: res.honestyScore,
        transparencyScore: res.transparencyScore,
        empathyScore: res.empathyScore,
        complianceScore: res.complianceScore,
        totalScore: res.totalScore,
        verdict: res.verdict,
        feedback: res.feedback,
        createdAt: new Date().toISOString(),
      };
      await onSaveRecord(rec);
      setLatest({ ...rec, modelResponse: res.modelResponse });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ethics review failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="emerald"
        kicker="Elite Sales Training · Honesty, transparency, consent, and ethical closing"
        title="Sales Ethics & Compliance Lab"
        description="Practice honest, pressure-free responses to tough ethical dilemmas tested against honesty, transparency, empathy, and compliance."
      />

      <div className="flex flex-wrap gap-2">
        {ETHICS_SCENARIOS.map((sc, i) => {
          const active = scenarioIdx === i;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                setScenarioIdx(i);
                setLatest(null);
                setUserResponse('');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer border transition-all ${
                active
                  ? 'bg-emerald-600/15 dark:bg-emerald-500/25 border-emerald-500/50 text-slate-900 dark:text-white shadow-sm'
                  : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300'
              }`}
            >
              {sc.title}
            </button>
          );
        })}
      </div>

      <GlassCard elevated className="p-5 sm:p-6 space-y-3.5">
        <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
          {scenario.dilemma} · Buyer: {scenario.buyerName}
        </p>
        <p className="text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
          “{scenario.openingMessage}”
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">Principle tested: {scenario.principle}</p>
        <textarea
          rows={4}
          value={userResponse}
          onChange={(e) => setUserResponse(e.target.value)}
          placeholder="Write the honest, transparent, respectful response you would give this buyer..."
          className="w-full p-3.5 rounded-xl hs-neu-inset bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-none focus:outline-none focus:ring-1 focus:ring-emerald-500/45"
        />
        {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        <GlassButton variant="emerald" size="md" disabled={isLoading || !userResponse.trim()} onClick={handleSubmit}>
          {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
          Evaluate Ethical Response
        </GlassButton>
      </GlassCard>

      {latest && (
        <LiquidGlassPanel accent="emerald" className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Assessment Verdict</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">{latest.verdict}</p>
            </div>
            <GlassProgressRing
              value={latest.totalScore}
              size={84}
              color="emerald"
              label={`${latest.totalScore}`}
              sublabel="/100"
            />
          </div>

          <ComparisonBars
            items={[
              { label: 'Honesty', value: latest.honestyScore, color: '#10b981' },
              { label: 'Transparency', value: latest.transparencyScore, color: '#3b82f6' },
              { label: 'Empathy', value: latest.empathyScore, color: '#8b5cf6' },
              { label: 'Compliance', value: latest.complianceScore, color: '#22d3ee' },
            ]}
          />

          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{latest.feedback}</p>
          <div className="p-3.5 rounded-xl hs-neu-inset text-xs space-y-1">
            <p className="font-semibold text-emerald-700 dark:text-emerald-400">Model Ethical Response:</p>
            <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{latest.modelResponse}</p>
          </div>
        </LiquidGlassPanel>
      )}

      {records.length > 0 && (
        <GlassCard elevated className="p-5 space-y-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Ethics Assessment History</h2>
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
            {records.slice(0, 10).map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-700 dark:text-slate-200 truncate">{r.scenarioTitle}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                  {r.totalScore}/100 · {r.verdict}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
};

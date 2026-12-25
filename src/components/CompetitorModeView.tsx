import React, { useState } from 'react';
import { ArrowRight, Loader2, Mic } from 'lucide-react';
import {
  AccentPreference,
  DifficultyLevel,
  MarketCountry,
  SessionConfig,
} from '../types';
import {
  COMPETITOR_SCENARIOS,
  FICTIONAL_COMPETITORS,
  getCurrencyForMarket,
  INDUSTRIES,
  MARKETS,
  OFFER_PRICES,
} from '../data/constants';
import { GlassButton, GlassCard, GlassModuleHero, GlassTabs } from './ui/glass';

interface CompetitorModeViewProps {
  defaultIndustry: string;
  defaultMarket: MarketCountry;
  defaultDifficulty: DifficultyLevel;
  defaultOfferPrice: number;
  defaultAccent: AccentPreference;
  isGenerating: boolean;
  error: string | null;
  onStartSession: (config: SessionConfig) => void;
  onClearError: () => void;
}

const selectCls =
  'w-full px-3 py-2 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-violet-500/45';
const optionCls = 'bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white';

export const CompetitorModeView: React.FC<CompetitorModeViewProps> = ({
  defaultIndustry,
  defaultMarket,
  defaultDifficulty,
  defaultOfferPrice,
  defaultAccent,
  isGenerating,
  error,
  onStartSession,
  onClearError,
}) => {
  const [scenario, setScenario] = useState(COMPETITOR_SCENARIOS[0]);
  const [compIdx, setCompIdx] = useState(0);
  const [industry, setIndustry] = useState(defaultIndustry);
  const [market, setMarket] = useState<MarketCountry>(defaultMarket);
  const [offerPrice, setOfferPrice] = useState(defaultOfferPrice);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(defaultDifficulty);
  const [format, setFormat] = useState<'voice' | 'text'>('voice');

  const competitor = FICTIONAL_COMPETITORS[compIdx];

  const handleLaunch = () => {
    onStartSession({
      mode: format === 'voice' ? 'competitor' : 'closer',
      industry,
      market,
      currency: getCurrencyForMarket(market),
      offerPrice,
      personality: 'Analytical entrepreneur',
      difficulty,
      competitorName: competitor.name,
      competitorOffer: competitor.claim,
      scenario: `AI Competitor Comparison (${competitor.name}): ${scenario}`,
      objective: 'Understand the comparison, differentiate value clearly, avoid attacking competitors, and avoid unsupported claims.',
      gender: 'any',
      ageRange: 'any',
      accent: defaultAccent,
      voicePersonality: 'Skeptical',
      objectionType: scenario,
      drillFocus: 'competitor',
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="violet"
        kicker="Clearly Labelled Fictional Practice Data"
        title="AI Competitor Mode"
        description="Practise staying calm when prospects compare you with fictional rival providers. Differentiate on fit and value without attacking competitors or making unsupported claims."
        rightSlot={
          <GlassTabs<'voice' | 'text'>
            active={format}
            onChange={setFormat}
            items={[
              { id: 'voice', label: 'Live Voice' },
              { id: 'text', label: 'Text Closer' },
            ]}
          />
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between text-xs text-red-700 dark:text-red-200">
          <span>{error}</span>
          <button onClick={onClearError} className="underline cursor-pointer">Dismiss</button>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">1. Pick the comparison objection</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {COMPETITOR_SCENARIOS.map((sc) => {
            const active = scenario === sc;
            return (
              <button
                key={sc}
                type="button"
                onClick={() => setScenario(sc)}
                className={`text-left p-4 rounded-2xl border text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-600/12 dark:bg-violet-500/20 border-violet-500/50 text-slate-900 dark:text-white shadow-sm'
                    : 'hs-glass border-transparent text-slate-700 dark:text-slate-300 hover:border-slate-300/60 dark:hover:border-white/[0.12]'
                }`}
              >
                “{sc}”
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">2. Fictional rival provider</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {FICTIONAL_COMPETITORS.map((c, idx) => {
            const active = compIdx === idx;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => setCompIdx(idx)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-600/12 dark:bg-blue-500/20 border-blue-500/50 text-slate-900 dark:text-white shadow-sm'
                    : 'hs-glass border-transparent text-slate-700 dark:text-slate-300 hover:border-slate-300/60 dark:hover:border-white/[0.12]'
                }`}
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-white">{c.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{c.claim}</p>
              </button>
            );
          })}
        </div>
      </section>

      <GlassCard elevated className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Industry</label>
          <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={selectCls}>
            {INDUSTRIES.map((i) => <option key={i} value={i} className={optionCls}>{i}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Country</label>
          <select value={market} onChange={(e) => setMarket(e.target.value as MarketCountry)} className={selectCls}>
            {MARKETS.map((m) => <option key={m.code} value={m.code} className={optionCls}>{m.label}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Offer price</label>
          <select value={offerPrice} onChange={(e) => setOfferPrice(Number(e.target.value))} className={`${selectCls} font-mono tabular-nums`}>
            {OFFER_PRICES.map((p) => <option key={p} value={p} className={optionCls}>{p.toLocaleString('en-GB')}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Difficulty</label>
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)} className={selectCls}>
            <option value="Beginner" className={optionCls}>Beginner</option>
            <option value="Intermediate" className={optionCls}>Intermediate</option>
            <option value="Advanced" className={optionCls}>Advanced</option>
            <option value="Expert" className={optionCls}>Expert</option>
            <option value="Elite" className={optionCls}>Elite</option>
          </select>
        </div>
        <div className="flex items-end">
          <GlassButton variant="primary" size="sm" disabled={isGenerating} onClick={handleLaunch} className="w-full h-[38px]">
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : format === 'voice' ? <Mic className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            Start drill
          </GlassButton>
        </div>
      </GlassCard>
    </div>
  );
};

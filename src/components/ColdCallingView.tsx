import React, { useState } from 'react';
import { ArrowRight, Loader2, Mic, PhoneOutgoing } from 'lucide-react';
import {
  AccentPreference,
  CurrencyCode,
  DifficultyLevel,
  MarketCountry,
  SessionConfig,
} from '../types';
import {
  ACCENT_OPTIONS,
  COLD_CALL_INDUSTRIES,
  COLD_CALL_SCENARIOS,
  CURRENCIES,
  DIFFICULTY_LEVELS,
  getCurrencyForMarket,
  getDefaultAccentForMarket,
  MARKETS,
  OFFER_PRICES,
} from '../data/constants';
import { GlassButton, GlassCard, GlassModuleHero } from './ui';
import { ModuleSceneSlot } from './three/ModuleSceneSlot';

interface ColdCallingViewProps {
  defaultMarket: MarketCountry;
  defaultDifficulty: DifficultyLevel;
  defaultOfferPrice: number;
  defaultAccent: AccentPreference;
  isGenerating: boolean;
  error: string | null;
  onStartCall: (config: SessionConfig) => void;
  onClearError: () => void;
}

export const ColdCallingView: React.FC<ColdCallingViewProps> = ({
  defaultMarket,
  defaultDifficulty,
  defaultOfferPrice,
  defaultAccent,
  isGenerating,
  error,
  onStartCall,
  onClearError,
}) => {
  const [scenarioId, setScenarioId] = useState(COLD_CALL_SCENARIOS[0].id);
  const [industry, setIndustry] = useState(COLD_CALL_INDUSTRIES[0]);
  const [market, setMarket] = useState<MarketCountry>(defaultMarket);
  const [currency, setCurrency] = useState<CurrencyCode>(getCurrencyForMarket(defaultMarket));
  const [offerPrice, setOfferPrice] = useState(defaultOfferPrice);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(defaultDifficulty);
  const [accent, setAccent] = useState<AccentPreference>(defaultAccent);

  const selected = COLD_CALL_SCENARIOS.find((s) => s.id === scenarioId) || COLD_CALL_SCENARIOS[0];

  const handleStart = () => {
    onStartCall({
      mode: 'cold_calling',
      industry,
      market,
      currency,
      offerPrice,
      personality:
        scenarioId === 'busy_prospect'
          ? 'Busy CEO'
          : scenarioId === 'skeptical'
          ? 'Skeptical prospect'
          : scenarioId === 'immediate_hangup'
          ? 'Short-answer prospect'
          : 'Random surprise',
      difficulty,
      coldCallScenario: selected.label,
      scenario: `Cold Calling (${selected.label}): ${selected.desc}`,
      objective:
        scenarioId === 'voicemail'
          ? 'Leave a concise, natural voicemail that invites a callback.'
          : scenarioId === 'gatekeeper'
          ? 'Respect the gatekeeper and politely earn transfer or callback info.'
          : 'Earn attention in the first 10 seconds, uncover relevance, and book a follow-up call.',
      gender: 'any',
      ageRange: 'any',
      accent,
      voicePersonality: scenarioId === 'busy_prospect' ? 'Serious' : scenarioId === 'curious' ? 'Friendly' : 'Skeptical',
      objectionType: 'Natural mix (hidden during call)',
      drillFocus: 'cold_call',
    });
  };

  const selectClass =
    'w-full px-3 py-2 rounded-xl hs-neu-inset text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500/70 bg-transparent';

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Live Outbound Voice Simulator"
        title="Cold Calling Simulator"
        description="Dial real-sounding strangers, gatekeepers, decision-makers, busy owners, and voicemail boxes over live voice. Earn a booked follow-up, track objections raised, and review your full transcript and outcome."
        rightSlot={
          <div className="flex items-center gap-4">
            <ModuleSceneSlot variant="cold_call" className="w-36 h-24 hidden lg:block" />
            <GlassButton variant="primary" size="lg" disabled={isGenerating} onClick={handleStart}>
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
              {isGenerating ? 'Dialling...' : 'Place live cold call'}
              {!isGenerating && <ArrowRight className="w-4 h-4" />}
            </GlassButton>
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-200">
          <span>{error}</span>
          <button onClick={onClearError} className="underline cursor-pointer">Dismiss</button>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <PhoneOutgoing className="w-4 h-4 text-blue-500" />
          1. Choose cold call scenario ({COLD_CALL_SCENARIOS.length} real situations)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {COLD_CALL_SCENARIOS.map((sc) => {
            const isSelected = scenarioId === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenarioId(sc.id)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-1 hs-surface-lift ${
                  isSelected
                    ? 'hs-liquid-panel hs-module-hero-blue border-blue-500/45 text-slate-900 dark:text-white'
                    : 'hs-glass text-slate-800 dark:text-slate-200 hover:border-blue-500/30'
                }`}
              >
                <p className="text-sm font-semibold">{sc.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{sc.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      <GlassCard elevated className="p-6 space-y-5">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          2. Configure industry &amp; caller profile
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Industry</label>
            <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={selectClass}>
              {COLD_CALL_INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Country</label>
            <select
              value={market}
              onChange={(e) => {
                const m = e.target.value as MarketCountry;
                setMarket(m);
                setCurrency(getCurrencyForMarket(m));
                setAccent(getDefaultAccentForMarket(m));
              }}
              className={selectClass}
            >
              {MARKETS.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Offer value</label>
            <select value={offerPrice} onChange={(e) => setOfferPrice(Number(e.target.value))} className={selectClass}>
              {OFFER_PRICES.map((p) => (
                <option key={p} value={p}>
                  {CURRENCIES.find((c) => c.code === currency)?.symbol}{p.toLocaleString('en-GB')}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Difficulty</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)} className={selectClass}>
              {DIFFICULTY_LEVELS.map((d) => <option key={d.id} value={d.id}>L{d.levelNumber} · {d.id}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Accent</label>
            <select value={accent} onChange={(e) => setAccent(e.target.value as AccentPreference)} className={selectClass}>
              {ACCENT_OPTIONS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              <option value="random">Random</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-200/70 dark:border-white/[0.08]">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selected: <strong className="text-slate-900 dark:text-white">{selected.label}</strong> · {industry} · {market}
          </p>
          <GlassButton variant="primary" disabled={isGenerating} onClick={handleStart}>
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
            {isGenerating ? 'Dialling...' : 'Place live cold call'}
            {!isGenerating && <ArrowRight className="w-4 h-4" />}
          </GlassButton>
        </div>
      </GlassCard>
    </div>
  );
};

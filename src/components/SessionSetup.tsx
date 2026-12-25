import React from 'react';
import { ArrowRight, Loader2, MessageCircle, PhoneCall, Shuffle } from 'lucide-react';
import { CurrencyCode, DifficultyLevel, MarketCountry, SessionConfig, TrainingMode } from '../types';
import {
  CLOSER_OBJECTIVES,
  CLOSER_SCENARIOS,
  CURRENCIES,
  DIFFICULTY_LEVELS,
  DM_OBJECTIVES,
  DM_SCENARIOS,
  getCurrencyForMarket,
  getDefaultAccentForMarket,
  INDUSTRIES,
  isFinancialEducationIndustry,
  MARKETS,
  OFFER_PRICES,
  PERSONALITIES,
} from '../data/constants';
import { GlassButton, GlassCard, GlassModuleHero } from './ui/glass';
import { ModuleSceneSlot } from './three/ModuleSceneSlot';

interface SessionSetupProps {
  config: SessionConfig;
  isGenerating: boolean;
  error: string | null;
  onChange: (next: SessionConfig) => void;
  onStart: () => void;
  onClearError: () => void;
}

const selectCls =
  'w-full px-3.5 py-2.5 rounded-xl hs-neu-inset bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-violet-500/45 transition-colors';
const optionCls = 'bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white';

export const SessionSetup: React.FC<SessionSetupProps> = ({
  config,
  isGenerating,
  error,
  onChange,
  onStart,
  onClearError,
}) => {
  const isDM = config.mode === 'dm_setter';
  const scenarios = isDM ? DM_SCENARIOS : CLOSER_SCENARIOS;
  const objectives = isDM ? DM_OBJECTIVES : CLOSER_OBJECTIVES;

  const switchMode = (mode: TrainingMode) => {
    if (mode === config.mode) return;
    onChange({
      ...config,
      mode,
      scenario: mode === 'dm_setter' ? DM_SCENARIOS[0] : CLOSER_SCENARIOS[0],
      objective: mode === 'dm_setter' ? DM_OBJECTIVES[0] : CLOSER_OBJECTIVES[0],
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent={isDM ? 'violet' : 'blue'}
        kicker={isDM ? 'Mode A · Instagram DM Simulator' : 'Mode B · Consultation Call Simulator'}
        title={isDM ? 'Set up your DM Setter session' : 'Set up your High Ticket Closer call'}
        description="Every prospect is generated fresh with a hidden backstory, real emotional state, financial concerns, and natural phrasing matched to your target market. Earn trust before asking for the call or the sale."
        rightSlot={<ModuleSceneSlot variant={isDM ? 'dm_setter' : 'closer'} className="w-48 h-28 hidden sm:block" />}
      />

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/25 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-red-700 dark:text-red-200">Could not start roleplay</p>
            <p className="text-xs text-red-600 dark:text-red-300/90 leading-relaxed">{error}</p>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="text-xs text-red-600 dark:text-red-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <GlassCard elevated className="p-5 sm:p-6 space-y-6">
        {/* Training Mode Switch */}
        <div className="space-y-2.5">
          <label className="text-sm font-semibold text-slate-900 dark:text-white">Training mode</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => switchMode('dm_setter')}
              className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3.5 cursor-pointer ${
                isDM
                  ? 'bg-violet-600/12 dark:bg-violet-500/20 border-violet-500/50 text-slate-900 dark:text-white shadow-sm'
                  : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300'
              }`}
            >
              <MessageCircle className={`w-5 h-5 mt-0.5 shrink-0 ${isDM ? 'text-violet-500 dark:text-violet-400' : 'text-slate-400'}`} />
              <div>
                <p className="text-sm font-semibold">High Ticket DM Setter</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Instagram DM chat with typing, seen receipts, and story replies</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => switchMode('closer')}
              className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3.5 cursor-pointer ${
                !isDM
                  ? 'bg-blue-600/12 dark:bg-blue-500/20 border-blue-500/50 text-slate-900 dark:text-white shadow-sm'
                  : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300'
              }`}
            >
              <PhoneCall className={`w-5 h-5 mt-0.5 shrink-0 ${!isDM ? 'text-blue-500 dark:text-blue-400' : 'text-slate-400'}`} />
              <div>
                <p className="text-sm font-semibold">High Ticket Closer</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Realistic consultation call from discovery through closing</p>
              </div>
            </button>
          </div>
        </div>

        {/* Industry, Market, Currency & Offer Price */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-2 md:col-span-2">
            <label htmlFor="industry-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Industry &amp; coaching offer (40 niches)
            </label>
            <select
              id="industry-select"
              value={config.industry}
              onChange={(e) => onChange({ ...config, industry: e.target.value })}
              className={selectCls}
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind} className={optionCls}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="market-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Target market
            </label>
            <select
              id="market-select"
              value={config.market}
              onChange={(e) => {
                const m = e.target.value as MarketCountry;
                onChange({
                  ...config,
                  market: m,
                  currency: getCurrencyForMarket(m),
                  accent: getDefaultAccentForMarket(m),
                });
              }}
              className={selectCls}
            >
              {MARKETS.map((m) => (
                <option key={m.code} value={m.code} className={optionCls}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isFinancialEducationIndustry(config.industry) && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed">
            Ethical trading &amp; finance education mode: practise transparent discovery without promising guaranteed profits or acting as a financial adviser.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-2">
            <label htmlFor="currency-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">Currency</label>
            <select
              id="currency-select"
              value={config.currency}
              onChange={(e) => onChange({ ...config, currency: e.target.value as CurrencyCode })}
              className={selectCls}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className={optionCls}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Offer price</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {OFFER_PRICES.map((price) => {
                const active = config.offerPrice === price;
                return (
                  <button
                    key={price}
                    type="button"
                    onClick={() => onChange({ ...config, offerPrice: price })}
                    className={`py-2.5 rounded-xl font-mono tabular-nums text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-violet-600/15 dark:bg-violet-500/25 border-violet-500/55 text-slate-900 dark:text-white font-semibold'
                        : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {price >= 1000 ? `${price / 1000}k` : price}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Difficulty Level */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Difficulty level (5 tiers)</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {DIFFICULTY_LEVELS.map((lvl) => {
              const active = config.difficulty === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => onChange({ ...config, difficulty: lvl.id as DifficultyLevel })}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-br from-violet-600/15 to-blue-600/10 border-violet-500/55 text-slate-900 dark:text-white shadow-sm'
                      : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <p className="text-xs font-semibold">L{lvl.levelNumber} · {lvl.id}</p>
                  <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400 mt-1">{lvl.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Personality */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="personality-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Prospect personality
            </label>
            <button
              type="button"
              onClick={() => {
                const real = PERSONALITIES.filter((p) => p !== 'Random surprise');
                const pick = real[Math.floor(Math.random() * real.length)];
                onChange({ ...config, personality: pick });
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline transition-colors cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Pick random
            </button>
          </div>
          <select
            id="personality-select"
            value={config.personality}
            onChange={(e) => onChange({ ...config, personality: e.target.value })}
            className={selectCls}
          >
            {PERSONALITIES.map((p) => (
              <option key={p} value={p} className={optionCls}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {/* Scenario & Training Objective */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label htmlFor="scenario-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Scenario
            </label>
            <select
              id="scenario-select"
              value={config.scenario}
              onChange={(e) => onChange({ ...config, scenario: e.target.value })}
              className={selectCls}
            >
              {scenarios.map((s) => (
                <option key={s} value={s} className={optionCls}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="objective-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Training objective
            </label>
            <select
              id="objective-select"
              value={config.objective}
              onChange={(e) => onChange({ ...config, objective: e.target.value })}
              className={selectCls}
            >
              {objectives.map((o) => (
                <option key={o} value={o} className={optionCls}>
                  {o}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Start Action Bar */}
        <div className="pt-4 border-t border-slate-200/70 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {config.industry} · £{config.offerPrice.toLocaleString('en-GB')} · {config.difficulty} · {config.personality}
          </p>
          <GlassButton variant="primary" size="lg" onClick={onStart} disabled={isGenerating}>
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating realistic prospect...
              </>
            ) : (
              <>
                Start Roleplay
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </GlassButton>
        </div>
      </GlassCard>
    </div>
  );
};

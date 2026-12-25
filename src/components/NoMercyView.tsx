import React, { useState } from 'react';
import { ArrowRight, Flame, Loader2, Mic, PhoneCall, ShieldAlert } from 'lucide-react';
import {
  AccentPreference,
  CurrencyCode,
  MarketCountry,
  NoMercyDifficulty,
  SessionConfig,
} from '../types';
import {
  ACCENT_OPTIONS,
  CURRENCIES,
  getCurrencyForMarket,
  getDefaultAccentForMarket,
  INDUSTRIES,
  MARKETS,
  NO_MERCY_DIFFICULTIES,
  NO_MERCY_SCENARIOS,
  OFFER_PRICES,
} from '../data/constants';
import {
  GlassButton,
  GlassCard,
  GlassDropdown,
  GlassModuleHero,
  GlassTabs,
  LiquidGlassPanel,
} from './ui/glass';

interface NoMercyViewProps {
  defaultIndustry: string;
  defaultMarket: MarketCountry;
  defaultOfferPrice: number;
  defaultAccent: AccentPreference;
  isGenerating: boolean;
  error: string | null;
  onStartSession: (config: SessionConfig) => void;
  onClearError: () => void;
}

export const NoMercyView: React.FC<NoMercyViewProps> = ({
  defaultIndustry,
  defaultMarket,
  defaultOfferPrice,
  defaultAccent,
  isGenerating,
  error,
  onStartSession,
  onClearError,
}) => {
  const [difficulty, setDifficulty] = useState<NoMercyDifficulty>('Difficult');
  const [selectedScenarioId, setSelectedScenarioId] = useState(NO_MERCY_SCENARIOS[0].id);
  const [industry, setIndustry] = useState(defaultIndustry);
  const [market, setMarket] = useState<MarketCountry>(defaultMarket);
  const [currency, setCurrency] = useState<CurrencyCode>(getCurrencyForMarket(defaultMarket));
  const [offerPrice, setOfferPrice] = useState(defaultOfferPrice);
  const [accent, setAccent] = useState<AccentPreference>(defaultAccent);
  const [format, setFormat] = useState<'voice' | 'text'>('voice');

  const activeScenario =
    NO_MERCY_SCENARIOS.find((s) => s.id === selectedScenarioId) || NO_MERCY_SCENARIOS[0];

  const handleLaunch = () => {
    const mappedDifficulty =
      difficulty === 'Elite'
        ? 'Elite'
        : difficulty === 'Expert'
        ? 'Expert'
        : difficulty === 'Very Difficult'
        ? 'Advanced'
        : 'Advanced';
    onStartSession({
      mode: format === 'voice' ? 'no_mercy' : 'closer',
      industry,
      market,
      currency,
      offerPrice,
      personality: activeScenario.personality,
      difficulty: mappedDifficulty,
      noMercyDifficulty: difficulty,
      noMercyScenario: activeScenario.label,
      scenario: `No Mercy Mode (${difficulty}) — ${activeScenario.label}: ${activeScenario.desc}`,
      objective:
        'Survive real-world resistance with zero hints, maintain composure, and earn trust honestly.',
      gender: 'any',
      ageRange: 'any',
      accent,
      voicePersonality: difficulty === 'Elite' ? 'Serious' : 'Skeptical',
      objectionType: 'Natural mix (hidden during call)',
      drillFocus: 'no_mercy',
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8 animate-fade-up">
      <GlassModuleHero
        accent="amber"
        kicker="High-Pressure Training · Zero Hints"
        title="No Mercy Mode"
        description="Face demanding, skeptical, or frustrated buyers who remember every objection, challenge weak questions, give zero hints, and may reject the offer or walk away if trust isn’t earned."
        rightSlot={
          <GlassTabs
            items={[
              { id: 'voice', label: 'Live Voice' },
              { id: 'text', label: 'Text Call' },
            ]}
            active={format}
            onChange={(id) => setFormat(id)}
          />
        }
      >
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-400">
            <Flame className="w-3.5 h-3.5" />
            {difficulty} resistance
          </span>
          <span className="text-slate-300 dark:text-white/20">·</span>
          <span className="inline-flex items-center gap-1.5">
            {format === 'voice' ? <Mic className="w-3.5 h-3.5" /> : <PhoneCall className="w-3.5 h-3.5" />}
            {format === 'voice' ? 'Live voice session' : 'Text call simulation'}
          </span>
          <span className="text-slate-300 dark:text-white/20">·</span>
          <span className="truncate">{activeScenario.label}</span>
        </div>
      </GlassModuleHero>

      {error && (
        <GlassCard className="p-4 border-rose-500/35 bg-rose-500/[0.08] flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-200">
          <span>{error}</span>
          <button type="button" onClick={onClearError} className="underline cursor-pointer shrink-0">
            Dismiss
          </button>
        </GlassCard>
      )}

      {/* Difficulty Tier */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          1. Choose resistance level
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {NO_MERCY_DIFFICULTIES.map((tier) => {
            const active = difficulty === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setDifficulty(tier.id)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer hs-surface-lift ${
                  active
                    ? 'bg-amber-500/[0.12] dark:bg-amber-500/[0.16] border-amber-500/50 text-slate-900 dark:text-white shadow-[0_8px_24px_-12px_rgba(245,158,11,0.45)]'
                    : 'hs-glass text-slate-700 dark:text-slate-200 hover:border-amber-500/35'
                }`}
              >
                <p className="text-sm font-semibold">{tier.id}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {tier.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Scenario Grid */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          2. Select a tough buyer scenario
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {NO_MERCY_SCENARIOS.map((sc) => {
            const active = selectedScenarioId === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setSelectedScenarioId(sc.id)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-1.5 hs-surface-lift ${
                  active
                    ? 'bg-violet-500/[0.12] dark:bg-violet-500/[0.16] border-violet-500/50 text-slate-900 dark:text-white shadow-[0_8px_24px_-12px_rgba(139,92,246,0.45)]'
                    : 'hs-glass text-slate-700 dark:text-slate-200 hover:border-violet-500/35'
                }`}
              >
                <p className="text-sm font-semibold leading-snug">{sc.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {sc.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Universal Parameters */}
      <LiquidGlassPanel className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
        <GlassDropdown
          label="Industry"
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
        >
          {INDUSTRIES.map((i) => (
            <option
              key={i}
              value={i}
              className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
            >
              {i}
            </option>
          ))}
        </GlassDropdown>

        <GlassDropdown
          label="Country"
          value={market}
          onChange={(e) => {
            const m = e.target.value as MarketCountry;
            setMarket(m);
            setCurrency(getCurrencyForMarket(m));
            setAccent(getDefaultAccentForMarket(m));
          }}
        >
          {MARKETS.map((m) => (
            <option
              key={m.code}
              value={m.code}
              className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
            >
              {m.label}
            </option>
          ))}
        </GlassDropdown>

        <GlassDropdown
          label="Offer price"
          value={offerPrice}
          onChange={(e) => setOfferPrice(Number(e.target.value))}
          className="font-mono tabular-nums"
        >
          {OFFER_PRICES.map((p) => (
            <option
              key={p}
              value={p}
              className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
            >
              {CURRENCIES.find((c) => c.code === currency)?.symbol}
              {p.toLocaleString('en-GB')}
            </option>
          ))}
        </GlassDropdown>

        <GlassDropdown
          label="Accent"
          value={accent}
          onChange={(e) => setAccent(e.target.value as AccentPreference)}
        >
          {ACCENT_OPTIONS.map((a) => (
            <option
              key={a.id}
              value={a.id}
              className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
            >
              {a.label}
            </option>
          ))}
          <option
            value="random"
            className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
          >
            Random accent
          </option>
        </GlassDropdown>

        <GlassButton
          variant="danger"
          size="md"
          disabled={isGenerating}
          onClick={handleLaunch}
          className="w-full h-[38px]"
        >
          {isGenerating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ArrowRight className="w-3.5 h-3.5" />
          )}
          {isGenerating ? 'Preparing...' : 'Enter No Mercy'}
        </GlassButton>
      </LiquidGlassPanel>

      <GlassCard className="p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
        <ShieldAlert className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Evaluated strictly after the call on{' '}
          <strong className="text-slate-900 dark:text-slate-200">
            Confidence, Rapport, Discovery, Listening, Tonality, Objection handling, Call control,
          </strong>{' '}
          and <strong className="text-slate-900 dark:text-slate-200">Closing</strong>. Hidden
          objections stay hidden until you earn them.
        </p>
      </GlassCard>
    </div>
  );
};

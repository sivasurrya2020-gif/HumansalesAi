import React, { useState } from 'react';
import { ArrowRight, Loader2, Mic, Shuffle } from 'lucide-react';
import {
  AccentPreference,
  DifficultyLevel,
  MarketCountry,
  SessionConfig,
} from '../types';
import {
  ACCENT_OPTIONS,
  DIFFICULTY_LEVELS,
  getCurrencyForMarket,
  getDefaultAccentForMarket,
  INDUSTRIES,
  MARKETS,
  OBJECTION_DRILLS,
  OFFER_PRICES,
  PERSONALITIES,
} from '../data/constants';
import {
  GlassButton,
  GlassCard,
  GlassDropdown,
  GlassModuleHero,
  LiquidGlassPanel,
} from './ui/glass';

interface ObjectionsViewProps {
  defaultIndustry: string;
  defaultMarket: MarketCountry;
  defaultDifficulty: DifficultyLevel;
  defaultAccent: AccentPreference;
  defaultOfferPrice: number;
  isGenerating: boolean;
  error: string | null;
  onStartDrill: (config: SessionConfig) => void;
  onClearError: () => void;
}

export const ObjectionsView: React.FC<ObjectionsViewProps> = ({
  defaultIndustry,
  defaultMarket,
  defaultDifficulty,
  defaultAccent,
  defaultOfferPrice,
  isGenerating,
  error,
  onStartDrill,
  onClearError,
}) => {
  const [industry, setIndustry] = useState(defaultIndustry);
  const [market, setMarket] = useState<MarketCountry>(defaultMarket);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(defaultDifficulty);
  const [accent, setAccent] = useState<AccentPreference>(defaultAccent);
  const [offerPrice, setOfferPrice] = useState(defaultOfferPrice);
  const [personality, setPersonality] = useState('Random surprise');
  const [activeDrillId, setActiveDrillId] = useState<string | null>(null);

  const launchObjection = (objection: string, drillId: string) => {
    setActiveDrillId(drillId);
    onStartDrill({
      mode: 'live_call',
      industry,
      market,
      currency: getCurrencyForMarket(market),
      offerPrice,
      personality,
      difficulty,
      scenario: `Mid-call objection practice immediately after presenting the offer: "${objection}"`,
      objective: `Handle "${objection}" calmly without sounding pushy or defensive`,
      gender: 'any',
      ageRange: 'any',
      accent,
      voicePersonality: 'Skeptical',
      objectionType: objection,
      drillFocus: 'objection_drill',
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8 animate-fade-up">
      <GlassModuleHero
        accent="violet"
        kicker="Dedicated Voice Drills · 14 Core Objections"
        title="Objection Handling Simulator"
        description="Jump straight into the toughest moment of the call — right after the price drops — and practise responding out loud to a real human voice prospect."
        rightSlot={
          <GlassButton
            variant="primary"
            size="lg"
            disabled={isGenerating}
            onClick={() => {
              const pick = OBJECTION_DRILLS[Math.floor(Math.random() * OBJECTION_DRILLS.length)];
              launchObjection(pick.objection, pick.id);
            }}
          >
            <Shuffle className="w-4 h-4" />
            Surprise objection call
          </GlassButton>
        }
      />

      {error && (
        <GlassCard className="p-4 border-rose-500/35 bg-rose-500/[0.08] flex items-start justify-between gap-4">
          <p className="text-xs text-rose-700 dark:text-rose-200 leading-relaxed">{error}</p>
          <button
            type="button"
            onClick={onClearError}
            className="text-xs text-rose-600 dark:text-rose-300 hover:underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </GlassCard>
      )}

      {/* Drill Context Toolbar */}
      <LiquidGlassPanel className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2">
          <GlassDropdown
            id="obj-ind"
            label="Industry (40 niches)"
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
        </div>

        <div className="space-y-1.5">
          <label htmlFor="obj-mkt" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Market &amp; price
          </label>
          <div className="flex gap-2">
            <select
              id="obj-mkt"
              value={market}
              onChange={(e) => {
                const m = e.target.value as MarketCountry;
                setMarket(m);
                if (accent !== 'random') setAccent(getDefaultAccentForMarket(m));
              }}
              className="flex-1 min-w-0 px-2.5 py-2.5 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500/45"
            >
              {MARKETS.map((m) => (
                <option
                  key={m.code}
                  value={m.code}
                  className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
                >
                  {m.code}
                </option>
              ))}
            </select>
            <select
              aria-label="Offer price"
              value={offerPrice}
              onChange={(e) => setOfferPrice(Number(e.target.value))}
              className="w-24 px-2 py-2.5 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white font-mono tabular-nums focus:outline-none focus:ring-1 focus:ring-blue-500/45"
            >
              {OFFER_PRICES.map((p) => (
                <option
                  key={p}
                  value={p}
                  className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
                >
                  {p.toLocaleString('en-GB')}
                </option>
              ))}
            </select>
          </div>
        </div>

        <GlassDropdown
          id="obj-diff"
          label="Difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
        >
          {DIFFICULTY_LEVELS.map((d) => (
            <option
              key={d.id}
              value={d.id}
              className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
            >
              Level {d.levelNumber} · {d.id}
            </option>
          ))}
        </GlassDropdown>

        <GlassDropdown
          id="obj-acc"
          label="Voice accent"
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

        <div className="sm:col-span-2 lg:col-span-5 max-w-md">
          <GlassDropdown
            id="obj-pers"
            label="Buyer personality"
            value={personality}
            onChange={(e) => setPersonality(e.target.value)}
          >
            {PERSONALITIES.map((p) => (
              <option
                key={p}
                value={p}
                className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
              >
                {p}
              </option>
            ))}
          </GlassDropdown>
        </div>
      </LiquidGlassPanel>

      {/* 14 Objection Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {OBJECTION_DRILLS.map((drill) => {
          const busy = isGenerating && activeDrillId === drill.id;
          return (
            <GlassCard
              key={drill.id}
              lift
              className="p-5 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2">
                <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
                  {drill.category}
                </p>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                  &ldquo;{drill.objection}&rdquo;
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {drill.tip}
                </p>
              </div>

              <GlassButton
                variant="glass"
                size="md"
                disabled={isGenerating}
                onClick={() => launchObjection(drill.objection, drill.id)}
                className="w-full justify-between"
              >
                <span className="inline-flex items-center gap-2">
                  {busy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
                  )}
                  {busy ? 'Setting up call...' : 'Start voice drill'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 opacity-70" />
              </GlassButton>
            </GlassCard>
          );
        })}
      </section>
    </div>
  );
};

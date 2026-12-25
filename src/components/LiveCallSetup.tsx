import React from 'react';
import { ArrowRight, Info, Loader2, Mic, ShieldAlert, Shuffle } from 'lucide-react';
import {
  AccentPreference,
  AgeRangePreference,
  CallDrillFocus,
  CurrencyCode,
  DifficultyLevel,
  GenderPreference,
  LiveVoiceOption,
  MarketCountry,
  SessionConfig,
  VoicePersonality,
} from '../types';
import {
  ACCENT_OPTIONS,
  CURRENCIES,
  DIFFICULTY_LEVELS,
  getCurrencyForMarket,
  getDefaultAccentForMarket,
  INDUSTRIES,
  isFinancialEducationIndustry,
  LIVE_CALL_SCENARIOS,
  LIVE_SCENARIO_PRESETS,
  MARKETS,
  OBJECTION_TYPES,
  OFFER_PRICES,
  PERSONALITIES,
  VOICE_PERSONALITIES,
} from '../data/constants';
import { GlassButton, GlassCard, GlassModuleHero, LiquidGlassPanel } from './ui/glass';

interface LiveCallSetupProps {
  config: SessionConfig;
  isGenerating: boolean;
  error: string | null;
  voiceSource?: 'api' | 'fallback';
  voices?: LiveVoiceOption[];
  onChange: (next: SessionConfig) => void;
  onStart: () => void;
  onClearError: () => void;
}

const selectCls =
  'w-full px-3 py-2.5 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-violet-500/45';
const optionCls = 'bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white';

export const LiveCallSetup: React.FC<LiveCallSetupProps> = ({
  config,
  isGenerating,
  error,
  voiceSource,
  voices = [],
  onChange,
  onStart,
  onClearError,
}) => {
  const isFinance = isFinancialEducationIndustry(config.industry);

  const applyPreset = (presetConfig: Partial<SessionConfig>) => {
    onChange({
      ...config,
      ...presetConfig,
      mode: 'live_call',
    });
  };

  const filteredVoices = voices.filter((v) => {
    if (config.gender !== 'any' && v.gender && v.gender.trim() !== config.gender) return false;
    if (config.accent !== 'random') {
      const targetLang =
        config.accent === 'british'
          ? 'en-gb'
          : config.accent === 'american'
          ? 'en-us'
          : config.accent === 'australian'
          ? 'en-au'
          : 'en-ca';
      if (v.language_code && v.language_code.toLowerCase() !== targetLang) return false;
    }
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="violet"
        kicker="Real-Time Audio Call Simulator · Gemini Live Voice"
        title="Set up your Live Voice Sales Call"
        description="Practise realistic phone and Zoom-style audio conversations with human-sounding buyers. Speak naturally into your microphone with real-time interruptions, live captions, 4 English accents, and honest post-call scoring."
      />

      <LiquidGlassPanel className="p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-blue-500 dark:text-blue-400 mt-0.5 shrink-0" />
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <span className="text-slate-900 dark:text-white font-semibold">Audio-only realism — no third-party avatar keys required.</span>{' '}
          Calls run directly through your server&apos;s Gemini Live API connection using real-time microphone audio and live voice output. Free-tier keys support shorter sessions and daily rate limits; if a limit is reached, wait a moment and reconnect cleanly without losing your transcript.
        </p>
      </LiquidGlassPanel>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-200">Could not start live voice call</p>
            <p className="text-xs text-rose-600 dark:text-rose-300/90 leading-relaxed">{error}</p>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="text-xs text-rose-600 dark:text-rose-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Quick Realistic Scenario Presets */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Quick realistic call scenarios</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {LIVE_SCENARIO_PRESETS.map((preset) => (
            <GlassCard key={preset.id} lift className="p-0 overflow-hidden">
              <button
                type="button"
                onClick={() => applyPreset(preset.config)}
                className="w-full p-4 text-left cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-white">{preset.label}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">{preset.summary}</p>
              </button>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Call Focus */}
      <GlassCard elevated className="p-5 sm:p-6 space-y-6">
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">1. Call format</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                {
                  id: 'full_call' as CallDrillFocus,
                  title: 'Full Sales Closing Call',
                  desc: 'Start from hello, run discovery, uncover hidden pain, handle objections, and ask for the decision.',
                },
                {
                  id: 'objection_drill' as CallDrillFocus,
                  title: 'Objection Handling Drill',
                  desc: 'Jump straight into the moment after the price drops so you can drill a specific objection fast.',
                },
              ]
            ).map((opt) => {
              const active = (config.drillFocus || 'full_call') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...config, drillFocus: opt.id })}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-violet-600/12 dark:bg-violet-500/20 border-violet-500/50 text-slate-900 dark:text-white shadow-sm'
                      : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300 hover:border-slate-300/60 dark:hover:border-white/[0.12]'
                  }`}
                >
                  <p className="text-sm font-semibold">{opt.title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Natural Accent & Voice Selection */}
        <section className="space-y-4 pt-5 border-t border-slate-200/70 dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">2. Accent, voice &amp; speaking style</h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {voiceSource === 'api' ? 'Gemini Live voices ready' : 'Locked consistently all call'}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
            {ACCENT_OPTIONS.map((acc) => {
              const active = config.accent === acc.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => onChange({ ...config, accent: acc.id, preferredVoiceId: undefined })}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-blue-600/12 dark:bg-blue-500/20 border-blue-500/50 text-slate-900 dark:text-white shadow-sm'
                      : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300 hover:border-slate-300/60 dark:hover:border-white/[0.12]'
                  }`}
                >
                  <p className="text-xs font-semibold">{acc.label}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{acc.desc}</p>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onChange({ ...config, accent: 'random' as AccentPreference, preferredVoiceId: undefined })}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                config.accent === 'random'
                  ? 'bg-blue-600/12 dark:bg-blue-500/20 border-blue-500/50 text-slate-900 dark:text-white shadow-sm'
                  : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300 hover:border-slate-300/60 dark:hover:border-white/[0.12]'
              }`}
            >
              <p className="text-xs font-semibold">Random Accent</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">UK, US, AU, or CA randomly each call.</p>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="voice-gender" className="text-xs font-medium text-slate-700 dark:text-slate-300">Prospect voice</label>
              <select
                id="voice-gender"
                value={config.gender}
                onChange={(e) => onChange({ ...config, gender: e.target.value as GenderPreference, preferredVoiceId: undefined })}
                className={selectCls}
              >
                <option value="any" className={optionCls}>Any / Random</option>
                <option value="male" className={optionCls}>Male voice</option>
                <option value="female" className={optionCls}>Female voice</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="voice-preset" className="text-xs font-medium text-slate-700 dark:text-slate-300">Specific voice</label>
              <select
                id="voice-preset"
                value={config.preferredVoiceId || ''}
                onChange={(e) => onChange({ ...config, preferredVoiceId: e.target.value || undefined })}
                className={selectCls}
              >
                <option value="" className={optionCls}>Auto-match accent &amp; gender</option>
                {filteredVoices.slice(0, 16).map((v) => (
                  <option key={v.id} value={v.id} className={optionCls}>
                    {v.display_name}{v.gender ? ` (${v.gender})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="voice-pers" className="text-xs font-medium text-slate-700 dark:text-slate-300">Speaking personality</label>
              <select
                id="voice-pers"
                value={config.voicePersonality}
                onChange={(e) => onChange({ ...config, voicePersonality: e.target.value as VoicePersonality })}
                className={selectCls}
              >
                {VOICE_PERSONALITIES.map((vp) => (
                  <option key={vp} value={vp} className={optionCls}>{vp}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="age-sel" className="text-xs font-medium text-slate-700 dark:text-slate-300">Age range</label>
              <select
                id="age-sel"
                value={config.ageRange}
                onChange={(e) => onChange({ ...config, ageRange: e.target.value as AgeRangePreference })}
                className={selectCls}
              >
                <option value="any" className={optionCls}>Any / Natural</option>
                <option value="young_adult" className={optionCls}>Young adult (24–34)</option>
                <option value="mid_career" className={optionCls}>Mid-career (35–44)</option>
                <option value="mature" className={optionCls}>Mature (45+)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Industry, Market, Currency, Offer & Buyer Psychology */}
        <section className="space-y-4 pt-5 border-t border-slate-200/70 dark:border-white/[0.08]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">3. Industry, prospect psychology &amp; offer</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="live-ind" className="text-xs font-medium text-slate-700 dark:text-slate-300">Industry (40 niches)</label>
              <select
                id="live-ind"
                value={config.industry}
                onChange={(e) => onChange({ ...config, industry: e.target.value })}
                className={selectCls}
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind} className={optionCls}>{ind}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="live-market" className="text-xs font-medium text-slate-700 dark:text-slate-300">Target market</label>
              <select
                id="live-market"
                value={config.market}
                onChange={(e) => {
                  const m = e.target.value as MarketCountry;
                  onChange({
                    ...config,
                    market: m,
                    currency: getCurrencyForMarket(m),
                    accent: config.accent === 'random' ? 'random' : getDefaultAccentForMarket(m),
                  });
                }}
                className={selectCls}
              >
                {MARKETS.map((m) => (
                  <option key={m.code} value={m.code} className={optionCls}>{m.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="live-curr" className="text-xs font-medium text-slate-700 dark:text-slate-300">Currency</label>
              <select
                id="live-curr"
                value={config.currency}
                onChange={(e) => onChange({ ...config, currency: e.target.value as CurrencyCode })}
                className={selectCls}
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code} className={optionCls}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          {isFinance && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200/90">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500 dark:text-amber-300" />
              <span>
                Ethical finance education mode: practise transparent sales conversations with zero guaranteed-profit claims or personalised financial advice.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="pers-sel" className="text-xs font-medium text-slate-700 dark:text-slate-300">Buyer personality (20 archetypes)</label>
                <button
                  type="button"
                  onClick={() => {
                    const real = PERSONALITIES.filter((p) => p !== 'Random surprise');
                    onChange({ ...config, personality: real[Math.floor(Math.random() * real.length)] });
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" />
                  Surprise me
                </button>
              </div>
              <select
                id="pers-sel"
                value={config.personality}
                onChange={(e) => onChange({ ...config, personality: e.target.value })}
                className={selectCls}
              >
                {PERSONALITIES.map((p) => (
                  <option key={p} value={p} className={optionCls}>{p}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="obj-type" className="text-xs font-medium text-slate-700 dark:text-slate-300">Primary objection focus</label>
              <select
                id="obj-type"
                value={config.objectionType}
                onChange={(e) => onChange({ ...config, objectionType: e.target.value })}
                className={selectCls}
              >
                {OBJECTION_TYPES.map((o) => (
                  <option key={o} value={o} className={optionCls}>{o}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Offer price</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {OFFER_PRICES.map((p) => {
                  const active = config.offerPrice === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onChange({ ...config, offerPrice: p })}
                      className={`py-2 rounded-xl font-mono tabular-nums text-xs border transition-colors cursor-pointer ${
                        active
                          ? 'bg-violet-600/15 dark:bg-violet-500/25 border-violet-500/55 text-slate-900 dark:text-white font-semibold'
                          : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {p >= 1000 ? `${p / 1000}k` : p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="live-scen" className="text-xs font-medium text-slate-700 dark:text-slate-300">Call scenario</label>
              <select
                id="live-scen"
                value={config.scenario}
                onChange={(e) => onChange({ ...config, scenario: e.target.value })}
                className={selectCls}
              >
                {LIVE_CALL_SCENARIOS.map((s) => (
                  <option key={s} value={s} className={optionCls}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Difficulty level (5 tiers)</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {DIFFICULTY_LEVELS.map((d) => {
                const active = config.difficulty === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChange({ ...config, difficulty: d.id as DifficultyLevel })}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-gradient-to-br from-violet-600/15 to-blue-600/10 border-violet-500/55 text-slate-900 dark:text-white shadow-sm'
                        : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <p className="text-xs font-semibold">L{d.levelNumber} · {d.id}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{d.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Start Live Voice Call CTA */}
        <div className="pt-5 border-t border-slate-200/70 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your browser will ask for microphone permission when the call connects. Audio only — no camera needed.
          </p>
          <GlassButton variant="primary" size="lg" onClick={onStart} disabled={isGenerating}>
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating human prospect...
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                Start Live Voice Call
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </GlassButton>
        </div>
      </GlassCard>
    </div>
  );
};

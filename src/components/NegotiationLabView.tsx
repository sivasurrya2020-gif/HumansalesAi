import React, { useState } from 'react';
import { CheckCircle2, Handshake, Loader2, Send } from 'lucide-react';
import { ChatMessage, CurrencyCode, MarketCountry, NoMercyDifficulty, SavedSession } from '../types';
import { formatMoney, getCurrencyForMarket, INDUSTRIES, MARKETS, NEGOTIATION_SCENARIOS, NO_MERCY_DIFFICULTIES } from '../data/constants';
import { evaluateNegotiation, sendNegotiationTurn } from '../utils/api';
import { ComparisonBars, GlassButton, GlassCard, GlassInput, GlassModuleHero, GlassProgressRing, LiquidGlassPanel } from './ui';
import { ModuleSceneSlot } from './three/ModuleSceneSlot';

interface NegotiationLabViewProps {
  defaultIndustry: string;
  defaultMarket: MarketCountry;
  defaultOfferPrice: number;
  onSessionSaved: (session: SavedSession) => void;
}

function nowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export const NegotiationLabView: React.FC<NegotiationLabViewProps> = ({
  defaultIndustry,
  defaultMarket,
  defaultOfferPrice,
  onSessionSaved,
}) => {
  const [scenario, setScenario] = useState(NEGOTIATION_SCENARIOS[0]);
  const [industry, setIndustry] = useState(defaultIndustry);
  const [market, setMarket] = useState<MarketCountry>(defaultMarket);
  const [currency, setCurrency] = useState<CurrencyCode>(getCurrencyForMarket(defaultMarket));
  const [offerPrice, setOfferPrice] = useState(defaultOfferPrice);
  const [prospectBudget, setProspectBudget] = useState(Math.round(defaultOfferPrice * 0.78));
  const [maxDiscountPct, setMaxDiscountPct] = useState(10);
  const [paymentPlansAllowed, setPaymentPlansAllowed] = useState(true);
  const [decisionAuthority, setDecisionAuthority] = useState('Sole decision maker');
  const [difficulty, setDifficulty] = useState<NoMercyDifficulty>('Difficult');

  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [buyerStance, setBuyerStance] = useState('Testing flexibility');
  const [trustScore, setTrustScore] = useState(40);
  const [outcome, setOutcome] = useState<'ongoing' | 'closed_won' | 'lost'>('ongoing');
  const [isSending, setIsSending] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startMs, setStartMs] = useState(0);

  const startNegotiation = async () => {
    setError(null);
    setStarted(true);
    setStartMs(Date.now());
    setOutcome('ongoing');
    setTrustScore(40);
    setMessages([
      {
        id: `sys-${Date.now()}`,
        sender: 'prospect',
        text: `Negotiation started · Listed price ${formatMoney(offerPrice, currency)} · Max allowed discount ${maxDiscountPct}%`,
        timestamp: nowTime(),
        isSystemNote: true,
      },
      {
        id: `b-open-${Date.now()}`,
        sender: 'prospect',
        text:
          scenario === 'Prospect requests a discount'
            ? `Look, I like what you laid out, I really do — but ${formatMoney(offerPrice, currency)} is steep. Can you do anything better on price?`
            : scenario === 'Prospect wants instalments'
            ? `I'm interested, honestly, just not keen on putting ${formatMoney(offerPrice, currency)} out in one go. What kind of payment options do you actually offer?`
            : `I'm weighing this up seriously, though ${scenario.toLowerCase()}. How do you usually handle that?`,
        timestamp: nowTime(),
      },
    ]);
  };

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || isSending || outcome !== 'ongoing') return;
    setDraft('');
    setError(null);
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text, timestamp: nowTime() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setIsSending(true);
    try {
      const res = await sendNegotiationTurn({
        scenario,
        industry,
        market,
        offerPrice,
        currency,
        prospectBudget,
        maxDiscountPct,
        paymentPlansAllowed,
        decisionAuthority,
        difficulty,
        history: updated,
        userMessage: text,
      });
      setBuyerStance(res.buyerStance);
      setTrustScore(res.trustScore);
      setOutcome(res.outcome);
      setMessages((prev) => [
        ...prev,
        { id: `b-${Date.now()}`, sender: 'prospect', text: res.reply, timestamp: nowTime() },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not receive buyer reply.');
    } finally {
      setIsSending(false);
    }
  };

  const handleEvaluate = async () => {
    setIsEvaluating(true);
    setError(null);
    try {
      const report = await evaluateNegotiation({
        scenario,
        industry,
        market,
        offerPrice,
        currency,
        prospectBudget,
        maxDiscountPct,
        paymentPlansAllowed,
        decisionAuthority,
        difficulty,
        history: messages,
        outcome,
      });
      const saved: SavedSession = {
        id: `hs-neg-${Date.now()}`,
        title: `Negotiation · ${scenario}`,
        createdAt: new Date().toISOString(),
        durationSeconds: Math.max(10, Math.round((Date.now() - startMs) / 1000)),
        mode: 'negotiation',
        industry,
        market,
        currency,
        offerPrice,
        personality: 'Difficult negotiator',
        difficulty: difficulty === 'Elite' ? 'Elite' : difficulty === 'Expert' ? 'Expert' : 'Advanced',
        scenario,
        objective: `Protect value and max ${maxDiscountPct}% discount limit while earning fair agreement.`,
        prospect: {
          fullName: 'Negotiation Buyer',
          handle: '@buyer',
          age: 41,
          location: market,
          occupation: 'Decision Maker',
          bio: `${decisionAuthority} · Budget ${formatMoney(prospectBudget, currency)}`,
          followerCount: '—',
          onlineStatus: 'Negotiating',
          personalitySummary: scenario,
          communicationStyle: 'Commercially sharp',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: '',
          startingEmotion: 'Skeptical',
          startingTrust: 40,
          startingInterest: 60,
          personalGoals: ['Secure fair value and low risk'],
          personalProblems: [scenario],
          financialConcerns: `Private budget around ${formatMoney(prospectBudget, currency)}`,
          buyingMotivations: ['Clear ROI without pushy sales tactics'],
          hiddenBackstory: scenario,
          hiddenObjections: [scenario],
          avatarUrl: '',
        },
        messages,
        finalState: {
          emotion: outcome === 'closed_won' ? 'Ready to buy' : outcome === 'lost' ? 'Defensive' : 'Skeptical',
          privateThought: '',
          trustScore,
          interestScore: trustScore,
          stage: buyerStance,
          revealedFacts: [],
          turnCount: messages.filter((m) => m.sender === 'user').length,
          outcome: outcome === 'ongoing' ? 'ended_early' : outcome,
          leftOnReadActive: false,
          emotionHistory: [],
        },
        report,
      };
      onSessionSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate negotiation.');
    } finally {
      setIsEvaluating(false);
    }
  };

  const selectClass =
    'w-full px-3 py-2 rounded-xl hs-neu-inset text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500/70 bg-transparent';

  if (!started) {
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
        <GlassModuleHero
          accent="emerald"
          kicker="Commercial Value & Terms Training"
          title="Negotiation Lab"
          description="Protect your margins, avoid premature discounts, and never rely on fake urgency. Configure budget, discount limits, payment plans, and authority before stepping into the room."
          rightSlot={
            <div className="flex items-center gap-4">
              <ModuleSceneSlot variant="negotiation" className="w-36 h-24 hidden lg:block" />
              <GlassButton variant="emerald" size="lg" onClick={startNegotiation}>
                <Handshake className="w-4 h-4" />
                Start negotiation
              </GlassButton>
            </div>
          }
        />

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {NEGOTIATION_SCENARIOS.map((sc) => {
            const isActive = scenario === sc;
            return (
              <button
                key={sc}
                type="button"
                onClick={() => setScenario(sc)}
                className={`text-left p-4 rounded-2xl border text-sm font-medium transition-all cursor-pointer hs-surface-lift ${
                  isActive
                    ? 'hs-liquid-panel hs-module-hero-emerald border-emerald-500/45 text-slate-900 dark:text-white'
                    : 'hs-glass text-slate-700 dark:text-slate-300 hover:border-emerald-500/30'
                }`}
              >
                {sc}
              </button>
            );
          })}
        </section>

        <GlassCard elevated className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Industry</label>
            <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={selectClass}>
              {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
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
              }}
              className={selectClass}
            >
              {MARKETS.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Offer price</label>
            <input type="number" min={500} value={offerPrice} onChange={(e) => setOfferPrice(Number(e.target.value) || 0)} className={selectClass} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Prospect budget (hidden)</label>
            <input type="number" min={0} value={prospectBudget} onChange={(e) => setProspectBudget(Number(e.target.value) || 0)} className={selectClass} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Max discount allowed (%)</label>
            <input type="number" min={0} max={50} value={maxDiscountPct} onChange={(e) => setMaxDiscountPct(Number(e.target.value) || 0)} className={selectClass} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Payment plans allowed?</label>
            <select value={paymentPlansAllowed ? 'yes' : 'no'} onChange={(e) => setPaymentPlansAllowed(e.target.value === 'yes')} className={selectClass}>
              <option value="yes">Yes — instalments allowed</option>
              <option value="no">No — paid in full only</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Decision authority</label>
            <select value={decisionAuthority} onChange={(e) => setDecisionAuthority(e.target.value)} className={selectClass}>
              <option>Sole decision maker</option>
              <option>Joint decision with spouse/partner</option>
              <option>Needs board/co-founder approval</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 dark:text-slate-400">Difficulty</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as NoMercyDifficulty)} className={selectClass}>
              {NO_MERCY_DIFFICULTIES.map((d) => <option key={d.id} value={d.id}>{d.id}</option>)}
            </select>
          </div>
        </GlassCard>
      </div>
    );
  }

  const floorPrice = Math.round(offerPrice * (1 - maxDiscountPct / 100));

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-6 space-y-4 min-h-[calc(100vh-56px)] flex flex-col">
      <LiquidGlassPanel accent="emerald" className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <GlassProgressRing value={trustScore} size={62} strokeWidth={6} color="emerald" label={`${trustScore}`} sublabel="trust" />
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 truncate">
              {scenario} · {buyerStance}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
              Listed {formatMoney(offerPrice, currency)} · Floor {formatMoney(floorPrice, currency)} ({maxDiscountPct}% max) · Plans: {paymentPlansAllowed ? 'Allowed' : 'No'}
            </p>
          </div>
        </div>
        <GlassButton
          variant="emerald"
          size="sm"
          disabled={isEvaluating || messages.filter((m) => m.sender === 'user').length < 1}
          onClick={handleEvaluate}
        >
          {isEvaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
          End &amp; score negotiation
        </GlassButton>
      </LiquidGlassPanel>

      <GlassCard className="p-4">
        <ComparisonBars
          items={[
            {
              label: 'Listed offer price',
              value: offerPrice,
              max: Math.max(offerPrice, 1),
              color: '#10b981',
              display: formatMoney(offerPrice, currency),
            },
            {
              label: `Minimum walk-away floor (${maxDiscountPct}% max discount)`,
              value: floorPrice,
              max: Math.max(offerPrice, 1),
              color: '#3b82f6',
              display: formatMoney(floorPrice, currency),
            },
          ]}
        />
      </GlassCard>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      <GlassCard elevated className="flex-1 min-h-[280px] max-h-[420px] overflow-y-auto p-5 space-y-3">
        {messages.map((m) =>
          m.isSystemNote ? (
            <p key={m.id} className="text-center text-[11px] text-slate-500 dark:text-slate-400 py-1">{m.text}</p>
          ) : (
            <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'} gap-1`}>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 px-1">{m.sender === 'user' ? 'You' : 'Buyer'} · {m.timestamp}</span>
              <div
                className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-[0_8px_20px_-8px_rgba(16,185,129,0.55)]'
                    : 'hs-neu-inset text-slate-800 dark:text-slate-100'
                }`}
              >
                {m.text}
              </div>
            </div>
          )
        )}
        {isSending && <p className="text-xs text-slate-500 dark:text-slate-400 px-1">Buyer is weighing your offer...</p>}
      </GlassCard>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2.5"
      >
        <GlassInput
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={isSending || isEvaluating || outcome !== 'ongoing'}
          placeholder={outcome === 'ongoing' ? 'Respond calmly with value and clear terms...' : `Negotiation ended (${outcome}) — click End & score`}
          className="flex-1"
        />
        <GlassButton
          type="submit"
          variant="emerald"
          disabled={!draft.trim() || isSending || isEvaluating || outcome !== 'ongoing'}
        >
          <Send className="w-4 h-4" />
          Send
        </GlassButton>
      </form>
    </div>
  );
};

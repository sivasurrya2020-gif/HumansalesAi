import React, { useState } from 'react';
import { Loader2, Lock, Send } from 'lucide-react';
import { ChatMessage, SavedSession } from '../types';
import { DEAL_RESCUE_SCENARIOS, DealRescueScenario } from '../data/ultimateConstants';
import { evaluateDealRescue, sendDealRescueTurn } from '../utils/api';
import { formatMoney, getCurrencyForMarket, pickAvatarForPersonality } from '../data/constants';
import { GlassButton, GlassCard, GlassInput, GlassModuleHero, LiquidGlassPanel } from './ui/glass';

interface DealRescueViewProps {
  onSessionSaved: (session: SavedSession) => Promise<void>;
}

export const DealRescueView: React.FC<DealRescueViewProps> = ({ onSessionSaved }) => {
  const [selectedId, setSelectedId] = useState(DEAL_RESCUE_SCENARIOS[0].id);
  const [active, setActive] = useState<DealRescueScenario | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [outcome, setOutcome] = useState('ongoing');
  const [isSending, setIsSending] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const spec = DEAL_RESCUE_SCENARIOS.find((s) => s.id === selectedId) || DEAL_RESCUE_SCENARIOS[0];

  const startRescue = () => {
    setActive(spec);
    setOutcome('ongoing');
    setError(null);
    setMessages([
      {
        id: `dr-open-${Date.now()}`,
        sender: 'prospect',
        text: spec.openingLine,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleSend = async () => {
    if (!active || !input.trim() || isSending) return;
    const text = input.trim();
    setInput('');
    setMessages((prev) => [
      ...prev,
      { id: `dru-${Date.now()}`, sender: 'user', text, timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) },
    ]);
    setIsSending(true);
    setError(null);
    try {
      const res = await sendDealRescueTurn({ scenario: active, history: messages, userMessage: text });
      setOutcome(res.outcome);
      setMessages((prev) => [
        ...prev,
        { id: `drp-${Date.now()}`, sender: 'prospect', text: res.reply, timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to receive reply.');
    } finally {
      setIsSending(false);
    }
  };

  const handleEvaluate = async () => {
    if (!active || isEvaluating) return;
    setIsEvaluating(true);
    setError(null);
    try {
      const report = await evaluateDealRescue({ scenario: active, messages, outcome });
      const avatar = pickAvatarForPersonality('Skeptical prospect');
      await onSessionSaved({
        id: `hs-rescue-${Date.now()}`,
        createdAt: new Date().toISOString(),
        durationSeconds: Math.max(60, messages.length * 25),
        mode: 'deal_rescue',
        industry: active.industry,
        market: active.market,
        currency: getCurrencyForMarket(active.market),
        offerPrice: active.offerPrice,
        personality: 'At-Risk Client',
        difficulty: 'Advanced',
        scenario: active.label,
        objective: 'Diagnose true hidden cause ethically',
        prospect: {
          id: `dr-${active.id}`,
          fullName: 'At-Risk Client',
          handle: '@deal-rescue',
          age: 38,
          location: active.market,
          occupation: active.industry,
          bio: active.surfaceSituation,
          followerCount: '—',
          onlineStatus: 'Completed',
          personalitySummary: active.label,
          communicationStyle: 'Guarded until heard calmly.',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: active.openingLine,
          startingEmotion: 'Hesitant',
          startingTrust: 32,
          startingInterest: 35,
          personalGoals: [],
          personalProblems: [active.hiddenTrueReason],
          financialConcerns: '',
          buyingMotivations: [],
          hiddenBackstory: active.hiddenTrueReason,
          hiddenObjections: [active.surfaceSituation],
          avatarUrl: avatar.url,
        },
        messages,
        finalState: {
          emotion: 'Hesitant',
          privateThought: '',
          trustScore: 50,
          interestScore: 50,
          stage: 'Deal Rescue',
          revealedFacts: [active.hiddenTrueReason],
          turnCount: messages.length,
          outcome:
            report.outcomeVerdict === 'Deal Recovered'
              ? 'deal_recovered'
              : report.outcomeVerdict === 'Follow-up Agreed'
              ? 'follow_up'
              : report.outcomeVerdict === 'Decision Postponed'
              ? 'decision_postponed'
              : 'lost',
          leftOnReadActive: false,
          emotionHistory: [],
        },
        report,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate deal rescue.');
    } finally {
      setIsEvaluating(false);
    }
  };

  if (!active) {
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
        <GlassModuleHero
          accent="amber"
          kicker="Advanced Closing Lab · Real root cause hidden until discovered"
          title="Deal Rescue Simulator"
          description="Calmly diagnose why a stalled or at-risk deal went cold without pressuring the buyer or guessing the root cause."
        />
        <div className="grid md:grid-cols-2 gap-4">
          {DEAL_RESCUE_SCENARIOS.map((sc) => {
            const selected = selectedId === sc.id;
            return (
              <GlassCard
                key={sc.id}
                lift
                elevated={selected}
                className={`p-0 overflow-hidden ${selected ? 'ring-1 ring-amber-500/60' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(sc.id)}
                  className="w-full p-5 text-left space-y-2 cursor-pointer"
                >
                  <p className="text-[11px] font-medium text-amber-600 dark:text-amber-300 tabular-nums">
                    {sc.industry} · {sc.market} · {formatMoney(sc.offerPrice, getCurrencyForMarket(sc.market))}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{sc.label}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{sc.surfaceSituation}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> True reason hidden until investigated
                  </p>
                </button>
              </GlassCard>
            );
          })}
        </div>
        <GlassButton variant="primary" size="md" onClick={startRescue}>
          Start Deal Rescue
        </GlassButton>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-5 animate-fade-up">
      <LiquidGlassPanel accent="amber" className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">{active.label}</p>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{active.surfaceSituation}</p>
        </div>
        <div className="flex gap-2">
          <GlassButton variant="glass" size="sm" onClick={() => setActive(null)}>Exit</GlassButton>
          <GlassButton
            variant="primary"
            size="sm"
            disabled={isEvaluating || messages.length < 3}
            onClick={handleEvaluate}
          >
            {isEvaluating && <Loader2 className="w-3.5 h-3.5 animate-spin" />} End &amp; Evaluate Rescue
          </GlassButton>
        </div>
      </LiquidGlassPanel>

      <GlassCard elevated className="p-5 space-y-3 max-h-[420px] overflow-y-auto">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`p-3.5 rounded-2xl text-xs max-w-[82%] ${
              m.sender === 'user'
                ? 'ml-auto bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm'
                : 'hs-glass text-slate-800 dark:text-slate-100'
            }`}
          >
            <p className={`text-[10px] mb-1 ${m.sender === 'user' ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
              {m.sender === 'user' ? 'You' : 'Client'} · {m.timestamp}
            </p>
            <p className="leading-relaxed">{m.text}</p>
          </div>
        ))}
      </GlassCard>
      {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      <div className="flex gap-2">
        <GlassInput
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Respond calmly and investigate the real reason..."
          className="flex-1"
        />
        <GlassButton variant="primary" size="md" disabled={isSending || !input.trim()} onClick={handleSend}>
          <Send className="w-3.5 h-3.5" /> Send
        </GlassButton>
      </div>
    </div>
  );
};

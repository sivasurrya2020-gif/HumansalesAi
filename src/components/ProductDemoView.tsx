import React, { useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { ChatMessage, SavedSession } from '../types';
import { PRODUCT_DEMO_SCENARIOS } from '../data/enterpriseConstants';
import { evaluateProductDemo, sendProductDemoTurn } from '../utils/api';
import { formatMoney, pickAvatarForPersonality } from '../data/constants';
import { GlassButton, GlassCard, GlassInput, GlassModuleHero, LiquidGlassPanel } from './ui';

interface ProductDemoViewProps {
  onSessionSaved: (session: SavedSession) => Promise<void>;
}

export const ProductDemoView: React.FC<ProductDemoViewProps> = ({ onSessionSaved }) => {
  const [scenarioId, setScenarioId] = useState(PRODUCT_DEMO_SCENARIOS[0].id);
  const [active, setActive] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [signal, setSignal] = useState('');
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scenario = PRODUCT_DEMO_SCENARIOS.find((s) => s.id === scenarioId) || PRODUCT_DEMO_SCENARIOS[0];

  const start = () => {
    setActive(true);
    setSignal('');
    setError(null);
    setMessages([
      {
        id: `pd-0-${Date.now()}`,
        sender: 'prospect',
        text: `Thanks for setting up the demo of ${scenario.productName}. I have 20 minutes — can you walk us through how this actually helps our situation before diving into every screen?`,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const send = async () => {
    if (!input.trim() || isSending) return;
    const text = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { id: `pdu-${Date.now()}`, sender: 'user', text, timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }]);
    setIsSending(true);
    setError(null);
    try {
      const res = await sendProductDemoTurn({ scenario: scenario as unknown as Record<string, unknown>, history: messages, userMessage: text });
      setSignal(res.buyerSignal);
      setMessages((prev) => [...prev, { id: `pdp-${Date.now()}`, sender: 'prospect', text: res.reply, timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo turn failed.');
    } finally {
      setIsSending(false);
    }
  };

  const finish = async () => {
    setIsEvaluating(true);
    setError(null);
    try {
      const report = await evaluateProductDemo({ scenario: scenario as unknown as Record<string, unknown>, messages });
      const avatar = pickAvatarForPersonality('Analytical entrepreneur');
      await onSessionSaved({
        id: `hs-demo-${Date.now()}`,
        createdAt: new Date().toISOString(),
        durationSeconds: Math.max(90, messages.length * 30),
        mode: 'product_demo',
        industry: scenario.industry,
        currency: scenario.currency,
        offerPrice: scenario.offerPrice,
        personality: scenario.buyerRole,
        difficulty: scenario.difficulty as any,
        scenario: scenario.context,
        objective: `Demo ${scenario.productName}`,
        prospect: {
          id: scenario.id,
          fullName: scenario.buyerName,
          handle: '@demo-buyer',
          age: 40,
          location: scenario.companyName,
          occupation: scenario.buyerRole,
          bio: scenario.context,
          followerCount: '—',
          onlineStatus: 'Completed',
          personalitySummary: scenario.competitorNote,
          communicationStyle: 'Outcome-driven',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: '',
          startingEmotion: 'Curious',
          startingTrust: 50,
          startingInterest: 55,
          personalGoals: [],
          personalProblems: [],
          financialConcerns: '',
          buyingMotivations: [],
          hiddenBackstory: '',
          hiddenObjections: [],
          avatarUrl: avatar.url,
        },
        messages,
        finalState: { emotion: 'Curious', privateThought: signal, trustScore: 60, interestScore: 60, stage: 'Product Demo', revealedFacts: [], turnCount: messages.length, outcome: 'completed', leftOnReadActive: false, emotionHistory: [] },
        report,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Elite Sales Training · Fictional B2B Products & Buyer Q&A"
        title="Product Demo Simulator"
        description="Connect capabilities directly to buyer outcomes, handle tough technical Q&A, and earn a clear next step without feature-dumping."
        rightSlot={
          !active ? (
            <GlassButton variant="primary" size="lg" onClick={start}>
              Launch Live Demo
            </GlassButton>
          ) : undefined
        }
      />

      {!active ? (
        <div className="space-y-5">
          <div className="grid md:grid-cols-3 gap-4">
            {PRODUCT_DEMO_SCENARIOS.map((s) => {
              const isSelected = scenarioId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setScenarioId(s.id)}
                  className={`text-left p-5 rounded-2xl border cursor-pointer space-y-2 transition-all hs-surface-lift ${
                    isSelected
                      ? 'hs-liquid-panel hs-module-hero-blue border-blue-500/45'
                      : 'hs-glass hover:border-blue-500/30'
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{s.productName}</p>
                  <p className="text-xs font-medium text-blue-600 dark:text-blue-400 font-mono tabular-nums">
                    {s.companyName} · {formatMoney(s.offerPrice, s.currency)}{s.unit}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{s.context}</p>
                </button>
              );
            })}
          </div>
          <GlassCard elevated className="p-5 space-y-2.5 text-xs">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Demo Prep Sheet — {scenario.productName}
            </p>
            <ul className="list-disc pl-4 space-y-1.5 text-slate-600 dark:text-slate-300 leading-relaxed">
              {scenario.keyFeatures.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
            <p className="text-slate-500 dark:text-slate-400 pt-1">
              Competitive context: {scenario.competitorNote}
            </p>
          </GlassCard>
        </div>
      ) : (
        <div className="space-y-4">
          <LiquidGlassPanel accent="blue" className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{scenario.productName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {scenario.buyerName} · {scenario.buyerRole} · {formatMoney(scenario.offerPrice, scenario.currency)}{scenario.unit}
              </p>
            </div>
            <div className="flex gap-2">
              <GlassButton variant="glass" size="sm" onClick={() => setActive(false)}>
                Exit
              </GlassButton>
              <GlassButton
                variant="primary"
                size="sm"
                disabled={isEvaluating || messages.length < 3}
                onClick={finish}
              >
                {isEvaluating && <Loader2 className="w-3.5 h-3.5 animate-spin" />} End &amp; Score Demo
              </GlassButton>
            </div>
          </LiquidGlassPanel>

          {signal && (
            <GlassCard className="px-4 py-2.5 text-xs text-blue-700 dark:text-blue-300 border-blue-500/25">
              Buyer reaction: {signal}
            </GlassCard>
          )}

          <GlassCard elevated className="p-5 space-y-3 max-h-[380px] overflow-y-auto">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3.5 rounded-2xl text-xs max-w-[82%] leading-relaxed ${
                  m.sender === 'user'
                    ? 'ml-auto bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,0.55)]'
                    : 'hs-neu-inset text-slate-800 dark:text-slate-100'
                }`}
              >
                <p
                  className={`text-[10px] mb-1 ${
                    m.sender === 'user' ? 'text-blue-100/80' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {m.sender === 'user' ? 'You' : scenario.buyerName} · {m.timestamp}
                </p>
                <p>{m.text}</p>
              </div>
            ))}
          </GlassCard>

          {error && <p className="text-xs text-rose-500 dark:text-rose-400">{error}</p>}

          <div className="flex gap-2.5">
            <GlassInput
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Connect features directly to business problems, handle Q&A, ask for next step..."
              className="flex-1"
            />
            <GlassButton variant="primary" disabled={isSending || !input.trim()} onClick={send}>
              <Send className="w-3.5 h-3.5" /> Send
            </GlassButton>
          </div>
        </div>
      )}
    </div>
  );
};

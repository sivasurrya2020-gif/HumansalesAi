import React, { useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { ChatMessage, SavedSession } from '../types';
import { RETENTION_SCENARIOS } from '../data/enterpriseConstants';
import { evaluateRetention, sendRetentionTurn } from '../utils/api';
import { formatMoney, pickAvatarForPersonality } from '../data/constants';
import {
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModuleHero,
  GlassProgressRing,
  LiquidGlassPanel,
} from './ui/glass';

interface RetentionLabViewProps {
  onSessionSaved: (session: SavedSession) => Promise<void>;
}

export const RetentionLabView: React.FC<RetentionLabViewProps> = ({ onSessionSaved }) => {
  const [scenarioId, setScenarioId] = useState(RETENTION_SCENARIOS[0].id);
  const [active, setActive] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [satisfaction, setSatisfaction] = useState(42);
  const [outcome, setOutcome] = useState<'ongoing' | 'retained' | 'upsold' | 'cancelled'>('ongoing');
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scenario = RETENTION_SCENARIOS.find((s) => s.id === scenarioId) || RETENTION_SCENARIOS[0];

  const start = (targetId?: string) => {
    const chosen =
      (targetId ? RETENTION_SCENARIOS.find((s) => s.id === targetId) : scenario) || scenario;
    setActive(true);
    setSatisfaction(42);
    setOutcome('ongoing');
    setError(null);
    setMessages([
      {
        id: `ret-0-${Date.now()}`,
        sender: 'prospect',
        text: chosen.openingMessage,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const send = async () => {
    if (!input.trim() || isSending) return;
    const text = input.trim();
    setInput('');
    setMessages((prev) => [
      ...prev,
      {
        id: `ru-${Date.now()}`,
        sender: 'user',
        text,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setIsSending(true);
    setError(null);
    try {
      const res = await sendRetentionTurn({
        scenario: scenario as unknown as Record<string, unknown>,
        history: messages,
        userMessage: text,
      });
      setSatisfaction(Math.max(0, Math.min(100, Math.round(res.satisfaction))));
      setOutcome(res.outcome);
      setMessages((prev) => [
        ...prev,
        {
          id: `rp-${Date.now()}`,
          sender: 'prospect',
          text: res.reply,
          timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to receive customer reply.');
    } finally {
      setIsSending(false);
    }
  };

  const finish = async () => {
    setIsEvaluating(true);
    setError(null);
    try {
      const report = await evaluateRetention({
        scenario: scenario as unknown as Record<string, unknown>,
        outcome,
        messages,
      });
      const avatar = pickAvatarForPersonality('Previous coaching buyer');
      await onSessionSaved({
        id: `hs-ret-${Date.now()}`,
        createdAt: new Date().toISOString(),
        durationSeconds: Math.max(60, messages.length * 25),
        mode: 'retention_lab',
        industry: 'Customer Retention',
        currency: scenario.currency,
        offerPrice: scenario.accountValue,
        personality: scenario.issueType,
        difficulty: 'Intermediate',
        scenario: scenario.title,
        objective: 'Handle customer retention ethically',
        prospect: {
          id: scenario.id,
          fullName: scenario.customerName,
          handle: '@customer',
          age: 38,
          location: 'Existing Account',
          occupation: scenario.issueType,
          bio: scenario.openingMessage,
          followerCount: '—',
          onlineStatus: 'Completed',
          personalitySummary: scenario.issueType,
          communicationStyle: 'Direct',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: '',
          startingEmotion: 'Frustrated',
          startingTrust: 42,
          startingInterest: 42,
          personalGoals: [],
          personalProblems: [],
          financialConcerns: '',
          buyingMotivations: [],
          hiddenBackstory: '',
          hiddenObjections: [],
          avatarUrl: avatar.url,
        },
        messages,
        finalState: {
          emotion: outcome === 'cancelled' ? 'Frustrated' : 'Trusting',
          privateThought: '',
          trustScore: satisfaction,
          interestScore: satisfaction,
          stage: 'Retention',
          revealedFacts: [],
          turnCount: messages.length,
          outcome: 'completed',
          leftOnReadActive: false,
          emotionHistory: [],
        },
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
        accent="emerald"
        kicker="Elite Sales Training · Post-sale retention, refunds, renewals, and ethical upselling"
        title="Customer Retention & Upsell Simulator"
        description="Calm frustrated customers, uncover root causes before offering discounts, and earn renewals through honest problem-solving."
        rightSlot={
          active ? (
            <div className="flex items-center gap-4">
              <GlassProgressRing
                value={satisfaction}
                size={76}
                strokeWidth={6}
                color={satisfaction >= 65 ? 'emerald' : satisfaction >= 40 ? 'amber' : 'blue'}
                label={`${satisfaction}`}
                sublabel="trust"
              />
            </div>
          ) : undefined
        }
      />

      {!active ? (
        <div className="grid md:grid-cols-2 gap-4">
          {RETENTION_SCENARIOS.map((s) => (
            <GlassCard key={s.id} lift className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {s.issueType} · {formatMoney(s.accountValue, s.currency)}
                  {s.unit}
                </p>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {s.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 italic leading-relaxed">
                  &ldquo;{s.openingMessage}&rdquo;
                </p>
              </div>
              <GlassButton
                variant="emerald"
                size="sm"
                className="w-fit"
                onClick={() => {
                  setScenarioId(s.id);
                  start(s.id);
                }}
              >
                Handle {s.customerName}
              </GlassButton>
            </GlassCard>
          ))}
        </div>
      ) : (
        <LiquidGlassPanel className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.08]">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {scenario.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                {scenario.customerName} · Satisfaction {satisfaction}/100 · Status: {outcome}
              </p>
            </div>
            <div className="flex gap-2">
              <GlassButton variant="glass" size="sm" onClick={() => setActive(false)}>
                All Scenarios
              </GlassButton>
              <GlassButton
                variant="emerald"
                size="sm"
                disabled={isEvaluating || messages.length < 3}
                onClick={finish}
              >
                {isEvaluating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                End &amp; Score
              </GlassButton>
            </div>
          </div>

          <div className="p-4 rounded-xl hs-neu-inset space-y-3 max-h-[380px] overflow-y-auto">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3 rounded-xl text-xs max-w-[82%] ${
                  m.sender === 'user'
                    ? 'bg-gradient-to-br from-emerald-500/20 to-cyan-500/15 border border-emerald-500/25 ml-auto text-slate-900 dark:text-white'
                    : 'hs-glass text-slate-800 dark:text-slate-200'
                }`}
              >
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 tabular-nums">
                  {m.sender === 'user' ? 'You' : scenario.customerName} · {m.timestamp}
                </p>
                <p className="leading-relaxed">{m.text}</p>
              </div>
            ))}
          </div>

          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex gap-2.5">
            <GlassInput
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Listen calmly, uncover the root cause, offer realistic solutions..."
              className="flex-1"
            />
            <GlassButton
              variant="emerald"
              size="md"
              disabled={isSending || !input.trim()}
              onClick={send}
            >
              <Send className="w-3.5 h-3.5" /> Send
            </GlassButton>
          </div>
        </LiquidGlassPanel>
      )}
    </div>
  );
};

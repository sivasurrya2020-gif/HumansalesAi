import React, { useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { ChatMessage, MarketCountry, SavedSession } from '../types';
import { SALARY_INTERVIEWERS, SALARY_SCENARIOS } from '../data/ultimateConstants';
import { evaluateSalaryNegotiation, sendSalaryTurn } from '../utils/api';
import { getCurrencyForMarket, MARKETS, pickAvatarForPersonality } from '../data/constants';
import {
  GlassButton,
  GlassDropdown,
  GlassInput,
  GlassModuleHero,
  LiquidGlassPanel,
} from './ui/glass';

interface SalaryNegotiationViewProps {
  defaultMarket: MarketCountry;
  onSessionSaved: (session: SavedSession) => Promise<void>;
}

export const SalaryNegotiationView: React.FC<SalaryNegotiationViewProps> = ({
  defaultMarket,
  onSessionSaved,
}) => {
  const [interviewerRole, setInterviewerRole] = useState(SALARY_INTERVIEWERS[0]);
  const [scenario, setScenario] = useState(SALARY_SCENARIOS[0]);
  const [market, setMarket] = useState<MarketCountry>(defaultMarket);
  const [active, setActive] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currency = getCurrencyForMarket(market);

  const start = async () => {
    setActive(true);
    setError(null);
    setMessages([
      {
        id: `sal-0-${Date.now()}`,
        sender: 'prospect',
        text: `Thanks for speaking today. We'd like to discuss terms for the sales role — specifically ${scenario.toLowerCase()}. What questions or expectations would you like to raise?`,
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
        id: `su-${Date.now()}`,
        sender: 'user',
        text,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setIsSending(true);
    setError(null);
    try {
      const res = await sendSalaryTurn({
        interviewerRole,
        scenario,
        market,
        currency,
        history: messages,
        userMessage: text,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `sp-${Date.now()}`,
          sender: 'prospect',
          text: res.reply,
          timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to receive reply.');
    } finally {
      setIsSending(false);
    }
  };

  const finish = async () => {
    setIsEvaluating(true);
    setError(null);
    try {
      const report = await evaluateSalaryNegotiation({
        interviewerRole,
        scenario,
        market,
        currency,
        messages,
      });
      const avatar = pickAvatarForPersonality('Analytical entrepreneur');
      await onSessionSaved({
        id: `hs-sal-${Date.now()}`,
        createdAt: new Date().toISOString(),
        durationSeconds: Math.max(60, messages.length * 25),
        mode: 'salary_negotiation',
        industry: 'Sales Career',
        market,
        currency,
        offerPrice: 0,
        personality: interviewerRole,
        difficulty: 'Intermediate',
        scenario,
        objective: 'Negotiate compensation professionally',
        prospect: {
          id: `sal-p-${Date.now()}`,
          fullName: interviewerRole,
          handle: '@hiring-team',
          age: 41,
          location: market,
          occupation: interviewerRole,
          bio: scenario,
          followerCount: '—',
          onlineStatus: 'Completed',
          personalitySummary: 'Realistic commercial interviewer.',
          communicationStyle: 'Polite and budget-aware.',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: '',
          startingEmotion: 'Curious',
          startingTrust: 55,
          startingInterest: 60,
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
          emotion: 'Curious',
          privateThought: '',
          trustScore: 60,
          interestScore: 60,
          stage: 'Compensation',
          revealedFacts: [],
          turnCount: messages.length,
          outcome: 'completed',
          leftOnReadActive: false,
          emotionHistory: [],
        },
        report,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate salary negotiation.');
    } finally {
      setIsEvaluating(false);
    }
  };

  if (!active) {
    return (
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
        <GlassModuleHero
          accent="emerald"
          kicker="Career Suite · Realistic pay discussions"
          title="Salary & Commission Negotiation Trainer"
          description="Practise base salary, commission tier, quota, and clawback conversations with realistic hiring leaders — grounded in commercial reality, never inflated promises."
        />

        <LiquidGlassPanel className="p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <GlassDropdown
              label="Interviewer Role"
              value={interviewerRole}
              onChange={(e) => setInterviewerRole(e.target.value)}
            >
              {SALARY_INTERVIEWERS.map((r) => (
                <option
                  key={r}
                  value={r}
                  className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
                >
                  {r}
                </option>
              ))}
            </GlassDropdown>

            <GlassDropdown
              label="Country / Currency"
              value={market}
              onChange={(e) => setMarket(e.target.value as MarketCountry)}
            >
              {MARKETS.map((m) => (
                <option
                  key={m.code}
                  value={m.code}
                  className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
                >
                  {m.label} ({m.defaultCurrency})
                </option>
              ))}
            </GlassDropdown>

            <div className="sm:col-span-2">
              <GlassDropdown
                label="Negotiation Scenario"
                value={scenario}
                onChange={(e) => setScenario(e.target.value)}
              >
                {SALARY_SCENARIOS.map((s) => (
                  <option
                    key={s}
                    value={s}
                    className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white"
                  >
                    {s}
                  </option>
                ))}
              </GlassDropdown>
            </div>
          </div>

          <div className="pt-1">
            <GlassButton variant="emerald" size="lg" onClick={start}>
              Start Salary Discussion
            </GlassButton>
          </div>
        </LiquidGlassPanel>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 space-y-5 animate-fade-up">
      <LiquidGlassPanel accent="emerald" className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.08]">
          <div>
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {interviewerRole} · {market} ({currency})
            </p>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {scenario}
            </h1>
          </div>
          <div className="flex gap-2">
            <GlassButton variant="glass" size="sm" onClick={() => setActive(false)}>
              Exit
            </GlassButton>
            <GlassButton
              variant="emerald"
              size="sm"
              disabled={isEvaluating || messages.length < 3}
              onClick={finish}
            >
              {isEvaluating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              End &amp; Evaluate
            </GlassButton>
          </div>
        </div>

        <div className="p-4 rounded-xl hs-neu-inset space-y-3 max-h-[400px] overflow-y-auto">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`p-3 rounded-xl text-xs max-w-[82%] ${
                m.sender === 'user'
                  ? 'bg-gradient-to-br from-emerald-500/20 to-blue-500/15 border border-emerald-500/25 ml-auto text-slate-900 dark:text-white'
                  : 'hs-glass text-slate-800 dark:text-slate-200'
              }`}
            >
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 tabular-nums">
                {m.sender === 'user' ? 'You' : interviewerRole} · {m.timestamp}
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
            placeholder="Ask calmly about base pay, targets, clawbacks, or payment frequency..."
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
    </div>
  );
};

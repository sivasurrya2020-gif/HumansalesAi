import React, { useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { ChatMessage, SavedSession } from '../types';
import { BUYER_PSYCHOLOGY_TYPES } from '../data/enterpriseConstants';
import { evaluateBuyerPsychology, sendBuyerPsychologyTurn } from '../utils/api';
import { pickAvatarForPersonality } from '../data/constants';
import { GlassButton, GlassCard, GlassInput, GlassModuleHero, GlassProgressRing, LiquidGlassPanel } from './ui';

interface BuyerPsychologyViewProps {
  defaultIndustry: string;
  onSessionSaved: (session: SavedSession) => Promise<void>;
}

export const BuyerPsychologyView: React.FC<BuyerPsychologyViewProps> = ({
  defaultIndustry,
  onSessionSaved,
}) => {
  const [selectedId, setSelectedId] = useState(BUYER_PSYCHOLOGY_TYPES[0].id);
  const [active, setActive] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [emotion, setEmotion] = useState('Skeptical');
  const [trust, setTrust] = useState(45);
  const [lastNote, setLastNote] = useState('');
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buyerType = BUYER_PSYCHOLOGY_TYPES.find((b) => b.id === selectedId) || BUYER_PSYCHOLOGY_TYPES[0];

  const start = () => {
    setActive(true);
    setEmotion('Skeptical');
    setTrust(45);
    setLastNote('');
    setError(null);
    setMessages([
      {
        id: `bp-0-${Date.now()}`,
        sender: 'prospect',
        text: `Hi — I have about ten minutes. I have looked at a few options in ${defaultIndustry} already, so tell me briefly what makes this worth discussing.`,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const send = async () => {
    if (!input.trim() || isSending) return;
    const text = input.trim();
    setInput('');
    const userMsg: ChatMessage = { id: `bpu-${Date.now()}`, sender: 'user', text, timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) };
    setMessages((prev) => [...prev, userMsg]);
    setIsSending(true);
    setError(null);
    try {
      const res = await sendBuyerPsychologyTurn({ buyerType, currentEmotion: emotion, trustScore: trust, industry: defaultIndustry, history: messages, userMessage: text });
      setEmotion(res.emotion);
      setTrust(res.trustScore);
      setLastNote(res.psychologyNote);
      setMessages((prev) => [...prev, { id: `bpp-${Date.now()}`, sender: 'prospect', text: res.reply, timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to receive response.');
    } finally {
      setIsSending(false);
    }
  };

  const finish = async () => {
    setIsEvaluating(true);
    setError(null);
    try {
      const report = await evaluateBuyerPsychology({ buyerType, finalTrust: trust, messages });
      const avatar = pickAvatarForPersonality(buyerType.label);
      await onSessionSaved({
        id: `hs-bp-${Date.now()}`,
        createdAt: new Date().toISOString(),
        durationSeconds: Math.max(60, messages.length * 25),
        mode: 'buyer_psychology',
        industry: defaultIndustry,
        offerPrice: 3000,
        personality: buyerType.label,
        difficulty: 'Intermediate',
        scenario: buyerType.decisionPattern,
        objective: `Adapt honestly to a ${buyerType.label}`,
        prospect: {
          id: `bp-p-${buyerType.id}`,
          fullName: `${buyerType.label} Prospect`,
          handle: `@${buyerType.id}`,
          age: 39,
          location: 'United Kingdom',
          occupation: 'Decision Maker',
          bio: buyerType.decisionPattern,
          followerCount: '—',
          onlineStatus: 'Completed',
          personalitySummary: buyerType.decisionPattern,
          communicationStyle: buyerType.triggersOpen,
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: '',
          startingEmotion: 'Skeptical',
          startingTrust: 45,
          startingInterest: 45,
          personalGoals: [],
          personalProblems: [],
          financialConcerns: '',
          buyingMotivations: [],
          hiddenBackstory: '',
          hiddenObjections: [],
          avatarUrl: avatar.url,
        },
        messages,
        finalState: { emotion: emotion as any, privateThought: lastNote, trustScore: trust, interestScore: trust, stage: 'Buyer Psychology', revealedFacts: [], turnCount: messages.length, outcome: 'completed', leftOnReadActive: false, emotionHistory: [] },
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
        accent="violet"
        kicker="Elite Sales Training · Responsive Buyer Archetypes"
        title="Buyer Psychology Simulator"
        description="Adapt your pacing, proof, and discovery questions across 10 decision-making buyer profiles. Displayed emotional states are AI-generated simulation estimates."
        rightSlot={
          !active ? (
            <GlassButton variant="primary" size="lg" onClick={start}>
              Start {buyerType.label}
            </GlassButton>
          ) : undefined
        }
      />

      {!active ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BUYER_PSYCHOLOGY_TYPES.map((b) => {
            const isSelected = selectedId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedId(b.id)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-1.5 hs-surface-lift ${
                  isSelected
                    ? 'hs-liquid-panel hs-module-hero-violet border-violet-500/45 text-slate-900 dark:text-white'
                    : 'hs-glass text-slate-800 dark:text-slate-200 hover:border-violet-500/30'
                }`}
              >
                <p className="text-sm font-semibold">{b.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{b.decisionPattern}</p>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <LiquidGlassPanel accent="violet" className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <GlassProgressRing value={trust} size={62} strokeWidth={6} color="violet" label={`${trust}`} sublabel="trust" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{buyerType.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Estimated state: {emotion} (AI simulation estimate)
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <GlassButton variant="glass" size="sm" onClick={() => setActive(false)}>
                Change Archetype
              </GlassButton>
              <GlassButton
                variant="primary"
                size="sm"
                disabled={isEvaluating || messages.length < 3}
                onClick={finish}
              >
                {isEvaluating && <Loader2 className="w-3.5 h-3.5 animate-spin" />} End &amp; Evaluate
              </GlassButton>
            </div>
          </LiquidGlassPanel>

          {lastNote && (
            <GlassCard className="px-4 py-2.5 text-xs text-violet-700 dark:text-violet-300 border-violet-500/25">
              {lastNote}
            </GlassCard>
          )}

          <GlassCard elevated className="p-5 space-y-3 max-h-[380px] overflow-y-auto">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3.5 rounded-2xl text-xs max-w-[82%] leading-relaxed ${
                  m.sender === 'user'
                    ? 'ml-auto bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow-[0_8px_20px_-8px_rgba(124,58,237,0.6)]'
                    : 'hs-neu-inset text-slate-800 dark:text-slate-100'
                }`}
              >
                <p
                  className={`text-[10px] mb-1 ${
                    m.sender === 'user' ? 'text-violet-100/80' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {m.sender === 'user' ? 'You' : buyerType.label} · {m.timestamp}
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
              placeholder="Adapt your pacing and questions to how this buyer decides..."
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

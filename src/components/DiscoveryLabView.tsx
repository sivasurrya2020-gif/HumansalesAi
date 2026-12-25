import React, { useState } from 'react';
import { Loader2, Lock, Send } from 'lucide-react';
import { ChatMessage, EmotionalStateSnapshot, SavedSession } from '../types';
import { DISCOVERY_FOCUS_AREAS, DISCOVERY_SCENARIOS, DiscoveryScenarioSpec } from '../data/ultimateConstants';
import { evaluateDiscoveryLab, sendDiscoveryTurn } from '../utils/api';
import { getCurrencyForMarket, pickAvatarForPersonality } from '../data/constants';
import { ComparisonBars, GlassButton, GlassCard, GlassInput, GlassModuleHero, LiquidGlassPanel } from './ui';
import { ModuleSceneSlot } from './three/ModuleSceneSlot';

interface DiscoveryLabViewProps {
  onSessionSaved: (session: SavedSession) => Promise<void>;
}

const INITIAL_METRICS = {
  trust: 35,
  interest: 40,
  comfort: 38,
  skepticism: 60,
  urgency: 30,
  engagement: 42,
  purchaseReadiness: 22,
};

export const DiscoveryLabView: React.FC<DiscoveryLabViewProps> = ({ onSessionSaved }) => {
  const [selectedId, setSelectedId] = useState(DISCOVERY_SCENARIOS[0].id);
  const [active, setActive] = useState<DiscoveryScenarioSpec | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [stateMetrics, setStateMetrics] = useState(INITIAL_METRICS);
  const [timeline, setTimeline] = useState<EmotionalStateSnapshot[]>([]);
  const [revealed, setRevealed] = useState<string[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [agendaUnlocked, setAgendaUnlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const spec = DISCOVERY_SCENARIOS.find((s) => s.id === selectedId) || DISCOVERY_SCENARIOS[0];

  const startExercise = () => {
    setActive(spec);
    setStateMetrics(INITIAL_METRICS);
    setTimeline([{ turn: 0, emotion: 'Skeptical', ...INITIAL_METRICS }]);
    setRevealed([]);
    setAgendaUnlocked(false);
    setError(null);
    setMessages([
      {
        id: `d-open-${Date.now()}`,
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
    const userMsg: ChatMessage = {
      id: `du-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    };
    const nextHist = [...messages, userMsg];
    setMessages(nextHist);
    setIsSending(true);
    setError(null);
    try {
      const res = await sendDiscoveryTurn({
        scenario: active,
        currentState: stateMetrics,
        history: messages,
        userMessage: text,
      });
      const updated = {
        trust: res.trust,
        interest: res.interest,
        comfort: res.comfort,
        skepticism: res.skepticism,
        urgency: res.urgency,
        engagement: res.engagement,
        purchaseReadiness: res.purchaseReadiness,
      };
      setStateMetrics(updated);
      setTimeline((prev) => [...prev, { turn: prev.length, emotion: res.emotion, ...updated, note: res.stateReason }]);
      if (Array.isArray(res.revealedFacts) && res.revealedFacts.length) {
        setRevealed((prev) => Array.from(new Set([...prev, ...res.revealedFacts])));
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `dp-${Date.now()}`,
          sender: 'prospect',
          text: res.reply,
          timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to receive prospect reply.');
    } finally {
      setIsSending(false);
    }
  };

  const handleFinish = async () => {
    if (!active || isEvaluating) return;
    setIsEvaluating(true);
    setError(null);
    try {
      const report = await evaluateDiscoveryLab({ scenario: active, messages, finalState: stateMetrics });
      setAgendaUnlocked(true);
      const avatar = pickAvatarForPersonality('Skeptical prospect');
      const saved: SavedSession = {
        id: `hs-disc-${Date.now()}`,
        createdAt: new Date().toISOString(),
        durationSeconds: Math.max(60, messages.length * 25),
        mode: 'discovery_lab',
        industry: active.industry,
        market: active.market,
        currency: getCurrencyForMarket(active.market),
        offerPrice: 4000,
        personality: 'Hidden Agenda Prospect',
        difficulty: active.difficulty,
        scenario: active.label,
        objective: active.focusArea,
        prospect: {
          id: `disc-${active.id}`,
          fullName: 'Discovery Lab Prospect',
          handle: '@discovery-prospect',
          age: 40,
          location: active.market,
          occupation: active.industry,
          bio: active.publicGoal,
          followerCount: '—',
          onlineStatus: 'Completed',
          personalitySummary: active.contradiction,
          communicationStyle: 'Guarded until asked deep open questions.',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: active.openingLine,
          startingEmotion: 'Skeptical',
          startingTrust: 35,
          startingInterest: 40,
          personalGoals: [active.publicGoal],
          personalProblems: [active.hiddenConcern],
          financialConcerns: active.constraint,
          buyingMotivations: [active.underlyingMotivation],
          hiddenBackstory: active.contradiction,
          hiddenObjections: [active.hiddenConcern],
          avatarUrl: avatar.url,
          hiddenAgenda: {
            publicGoal: active.publicGoal,
            underlyingMotivation: active.underlyingMotivation,
            hiddenConcern: active.hiddenConcern,
            constraint: active.constraint,
            contradiction: active.contradiction,
          },
        },
        messages,
        finalState: {
          emotion: timeline[timeline.length - 1]?.emotion || 'Skeptical',
          privateThought: '',
          trustScore: stateMetrics.trust,
          interestScore: stateMetrics.interest,
          comfortScore: stateMetrics.comfort,
          skepticismScore: stateMetrics.skepticism,
          urgencyScore: stateMetrics.urgency,
          engagementScore: stateMetrics.engagement,
          purchaseReadinessScore: stateMetrics.purchaseReadiness,
          stage: 'Post-Discovery',
          revealedFacts: revealed,
          turnCount: timeline.length - 1,
          outcome: 'completed',
          leftOnReadActive: false,
          emotionHistory: timeline,
        },
        report,
      };
      await onSessionSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate discovery session.');
    } finally {
      setIsEvaluating(false);
    }
  };

  if (!active) {
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
        <GlassModuleHero
          accent="violet"
          kicker="Hidden Agenda · Contradictory Prospects · Post-Call State Engine"
          title="Discovery Mastery Lab"
          description="Emotional state scores stay hidden during the exercise and are revealed strictly after evaluation so you read buyer language, not a meter."
          rightSlot={
            <div className="flex items-center gap-4">
              <ModuleSceneSlot variant="discovery" className="w-36 h-24 hidden lg:block" />
              <GlassButton variant="primary" size="lg" onClick={startExercise}>
                Start Discovery Exercise
              </GlassButton>
            </div>
          }
        />

        <div className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
          {DISCOVERY_FOCUS_AREAS.map((f, idx) => (
            <span key={f} className="inline-flex items-center gap-2">
              {idx > 0 && <span className="text-slate-400 dark:text-slate-600">·</span>}
              <span>{f}</span>
            </span>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {DISCOVERY_SCENARIOS.map((sc) => {
            const isSelected = selectedId === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setSelectedId(sc.id)}
                className={`p-5 rounded-2xl border text-left space-y-2 transition-all cursor-pointer hs-surface-lift ${
                  isSelected
                    ? 'hs-liquid-panel hs-module-hero-violet border-violet-500/45 dark:border-violet-400/45'
                    : 'hs-glass hover:border-violet-500/30 dark:hover:border-violet-400/30'
                }`}
              >
                <p className="text-[11px] font-medium text-violet-600 dark:text-violet-300">
                  {sc.difficulty} · {sc.industry} · {sc.market}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{sc.label}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Publicly stated goal: &ldquo;{sc.publicGoal}&rdquo;
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-1">
                  <Lock className="w-3 h-3" /> Hidden agenda &amp; contradiction locked until debrief
                </p>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-5 animate-fade-up">
      <LiquidGlassPanel accent="violet" className="p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
            {active.difficulty} · {active.focusArea}
          </p>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">{active.label}</h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Internal state meter hidden during live discovery (AI-estimated post-call reveal).
          </p>
        </div>
        <div className="flex gap-2">
          <GlassButton variant="glass" size="sm" onClick={() => setActive(null)}>
            Exit
          </GlassButton>
          <GlassButton
            variant="primary"
            size="sm"
            disabled={isEvaluating || messages.length < 3}
            onClick={handleFinish}
          >
            {isEvaluating && <Loader2 className="w-3.5 h-3.5 animate-spin" />} End &amp; Reveal Agenda
          </GlassButton>
        </div>
      </LiquidGlassPanel>

      <GlassCard elevated className="p-5 space-y-3 max-h-[420px] overflow-y-auto">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`p-3.5 rounded-2xl text-xs max-w-[82%] leading-relaxed ${
              m.sender === 'user'
                ? 'ml-auto bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow-[0_8px_20px_-8px_rgba(124,58,237,0.65)]'
                : 'hs-neu-inset text-slate-800 dark:text-slate-100'
            }`}
          >
            <p
              className={`text-[10px] mb-1 ${
                m.sender === 'user' ? 'text-violet-100/80' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {m.sender === 'user' ? 'You' : 'Prospect'} · {m.timestamp}
            </p>
            <p>{m.text}</p>
          </div>
        ))}
        {isSending && (
          <p className="text-xs text-slate-500 dark:text-slate-400 px-1">Prospect is reflecting...</p>
        )}
      </GlassCard>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="flex gap-2.5">
        <GlassInput
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask one thoughtful open discovery question..."
          className="flex-1"
        />
        <GlassButton
          variant="primary"
          disabled={isSending || !input.trim()}
          onClick={handleSend}
        >
          <Send className="w-3.5 h-3.5" /> Send
        </GlassButton>
      </div>

      {agendaUnlocked && (
        <LiquidGlassPanel accent="violet" className="p-6 space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-violet-600 dark:text-violet-300">Post-Call Reveal</p>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Hidden Agenda &amp; AI-Estimated Internal State
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2.5 text-xs">
              <p className="text-slate-700 dark:text-slate-200">
                <span className="font-semibold text-slate-500 dark:text-slate-400">Underlying motivation:</span>{' '}
                {active.underlyingMotivation}
              </p>
              <p className="text-slate-700 dark:text-slate-200">
                <span className="font-semibold text-slate-500 dark:text-slate-400">Hidden concern:</span>{' '}
                {active.hiddenConcern}
              </p>
              <p className="text-slate-700 dark:text-slate-200">
                <span className="font-semibold text-slate-500 dark:text-slate-400">Constraint:</span>{' '}
                {active.constraint}
              </p>
              <p className="text-slate-700 dark:text-slate-200">
                <span className="font-semibold text-slate-500 dark:text-slate-400">Contradiction:</span>{' '}
                {active.contradiction}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Simulated end-of-call state estimates (not biometric emotion detection)
              </p>
              <ComparisonBars
                items={[
                  { label: 'Trust', value: stateMetrics.trust, color: '#10b981' },
                  { label: 'Interest', value: stateMetrics.interest, color: '#3b82f6' },
                  { label: 'Comfort', value: stateMetrics.comfort, color: '#22d3ee' },
                  { label: 'Skepticism', value: stateMetrics.skepticism, color: '#f59e0b' },
                  { label: 'Urgency', value: stateMetrics.urgency, color: '#8b5cf6' },
                  { label: 'Engagement', value: stateMetrics.engagement, color: '#6366f1' },
                  { label: 'Purchase readiness', value: stateMetrics.purchaseReadiness, color: '#0ea5e9' },
                ]}
              />
            </div>
          </div>
        </LiquidGlassPanel>
      )}
    </div>
  );
};

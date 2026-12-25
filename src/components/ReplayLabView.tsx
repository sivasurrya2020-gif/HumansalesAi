import React, { useMemo, useState } from 'react';
import { Loader2, RotateCcw, Send } from 'lucide-react';
import { ChatMessage, ReplayRecord, SavedSession } from '../types';
import { compareReplayAttempt, sendRoleplayTurn } from '../utils/api';
import { getCurrencyForMarket, getModeLabel } from '../data/constants';
import { ComparisonBars, GlassButton, GlassCard, GlassInput, GlassModuleHero, LiquidGlassPanel } from './ui';

interface ReplayLabViewProps {
  sessions: SavedSession[];
  replays: ReplayRecord[];
  onSaveReplay: (rec: ReplayRecord) => Promise<void>;
}

export const ReplayLabView: React.FC<ReplayLabViewProps> = ({
  sessions,
  replays,
  onSaveReplay,
}) => {
  const replayable = useMemo(
    () => sessions.filter((s) => s.prospect && s.messages.length > 0),
    [sessions]
  );
  const [selectedId, setSelectedId] = useState(replayable[0]?.id || '');
  const [active, setActive] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [latestResult, setLatestResult] = useState<ReplayRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const target = useMemo(
    () => replayable.find((s) => s.id === selectedId) || replayable[0] || null,
    [replayable, selectedId]
  );

  const startReplay = () => {
    if (!target) return;
    setActive(true);
    setLatestResult(null);
    setError(null);
    const opener = target.prospect.openingLineForCloser || target.messages.find((m) => m.sender === 'prospect' && !m.isSystemNote)?.text || `Hey — good to talk again. Remind me what this is regarding?`;
    setMessages([
      {
        id: `rp-0-${Date.now()}`,
        sender: 'prospect',
        text: opener,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const send = async () => {
    if (!target || !input.trim() || isSending) return;
    const text = input.trim();
    setInput('');
    const userMsg: ChatMessage = {
      id: `rpu-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setIsSending(true);
    setError(null);
    try {
      const res = await sendRoleplayTurn({
        config: {
          mode: target.mode === 'closer' ? 'closer' : 'dm_setter',
          industry: target.industry,
          market: target.market || 'UK',
          currency: target.currency || getCurrencyForMarket(target.market || 'UK'),
          offerPrice: target.offerPrice || 3000,
          personality: target.personality,
          difficulty: target.difficulty,
          scenario: target.scenario,
          objective: target.objective,
          gender: 'any',
          ageRange: 'any',
          accent: target.accent || 'british',
          voicePersonality: 'Calm',
          objectionType: target.objectionType || 'Natural mix (hidden during call)',
          restoredProspect: target.prospect,
        },
        personality: target.personality,
        prospect: target.prospect,
        currentState: {
          emotion: target.prospect.startingEmotion || 'Skeptical',
          privateThought: '',
          trustScore: target.prospect.startingTrust || 40,
          interestScore: target.prospect.startingInterest || 40,
          stage: 'Replay',
          revealedFacts: [],
          turnCount: nextHistory.length,
          outcome: 'ongoing',
          leftOnReadActive: false,
          emotionHistory: [],
        },
        history: messages,
        userMessage: text,
        isFollowUpAfterRead: false,
      });
      const replyText = res.messages?.filter(Boolean).join(' ') || 'Hmm, can you tell me more about what you mean?';
      setMessages((prev) => [
        ...prev,
        {
          id: `rpp-${Date.now()}`,
          sender: 'prospect',
          text: replyText,
          timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Replay turn failed.');
    } finally {
      setIsSending(false);
    }
  };

  const finishAndCompare = async () => {
    if (!target || messages.length < 3) return;
    setIsComparing(true);
    setError(null);
    try {
      const comp = await compareReplayAttempt({
        originalScore: target.report.totalScore,
        originalMistakes: target.report.biggestMistakes || [],
        originalMessages: target.messages,
        replayMessages: messages,
        prospectName: target.prospect.fullName,
        personality: target.personality,
        industry: target.industry,
      });
      const rec: ReplayRecord = {
        id: `replay-${Date.now()}`,
        originalSessionId: target.id,
        originalScore: target.report.totalScore,
        replayScore: comp.replayScore,
        scoreDelta: Math.round(comp.replayScore - target.report.totalScore),
        prospectName: target.prospect.fullName,
        industry: target.industry,
        personality: target.personality,
        mistakesFixed: comp.mistakesFixed,
        remainingMistakes: comp.remainingMistakes,
        summary: comp.summary,
        messages,
        createdAt: new Date().toISOString(),
      };
      await onSaveReplay(rec);
      setLatestResult(rec);
      setActive(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not compare replay.');
    } finally {
      setIsComparing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Elite Sales Training · Same Prospect Identity, Background & Objections"
        title="Real Customer Replay Lab"
        description="Step back into a previous prospect conversation to fix exact mistakes and measure real before-and-after score delta."
      />

      {replayable.length === 0 ? (
        <GlassCard className="p-8 text-center text-sm text-slate-600 dark:text-slate-300">
          Complete a roleplay first so you can replay the same prospect and track score improvement.
        </GlassCard>
      ) : !active ? (
        <div className="space-y-6">
          <GlassCard elevated className="p-6 space-y-4">
            <label className="block space-y-1.5 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Choose a saved conversation to replay</span>
              <select
                value={target?.id || ''}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl hs-neu-inset text-slate-900 dark:text-white text-sm bg-transparent"
              >
                {replayable.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.prospect.fullName} ({s.personality}) · {getModeLabel(s.mode)} · Original {s.report.totalScore}/100
                  </option>
                ))}
              </select>
            </label>
            {target && (
              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <p><span className="font-semibold text-slate-900 dark:text-white">Prospect background:</span> {target.prospect.bio || target.scenario}</p>
                <p><span className="font-semibold text-slate-900 dark:text-white">Previous mistakes to fix:</span> {(target.report.biggestMistakes || []).join(' · ') || 'None recorded'}</p>
              </div>
            )}
            <GlassButton variant="primary" size="lg" onClick={startReplay}>
              <RotateCcw className="w-4 h-4" />
              Start Replay With Same Prospect
            </GlassButton>
          </GlassCard>

          {latestResult && (
            <LiquidGlassPanel accent="emerald" className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Replay Comparison — {latestResult.prospectName}
                </h2>
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    latestResult.scoreDelta >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {latestResult.originalScore} → {latestResult.replayScore} ({latestResult.scoreDelta >= 0 ? '+' : ''}
                  {latestResult.scoreDelta})
                </span>
              </div>

              <ComparisonBars
                items={[
                  { label: 'Original attempt', value: latestResult.originalScore, color: '#64748b' },
                  {
                    label: 'Replay attempt',
                    value: latestResult.replayScore,
                    color: latestResult.scoreDelta >= 0 ? '#10b981' : '#f59e0b',
                  },
                ]}
              />

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{latestResult.summary}</p>
              <div className="grid sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                <div>
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">Mistakes Fixed</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {latestResult.mistakesFixed.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-amber-700 dark:text-amber-400 mb-1">Still Needs Work</p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {latestResult.remainingMistakes.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
              </div>
            </LiquidGlassPanel>
          )}

          {replays.length > 0 && (
            <GlassCard className="p-5 space-y-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Replay History</h2>
              <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                {replays.map((r) => (
                  <div key={r.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{r.prospectName} · {r.industry}</p>
                      <p className="text-slate-500 dark:text-slate-400">{new Date(r.createdAt).toLocaleDateString('en-GB')}</p>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {r.originalScore} → {r.replayScore} ({r.scoreDelta >= 0 ? '+' : ''}{r.scoreDelta})
                    </span>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <LiquidGlassPanel accent="blue" className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Replaying {target?.prospect.fullName} · {target?.personality}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Original score to beat: {target?.report.totalScore}/100
              </p>
            </div>
            <div className="flex gap-2">
              <GlassButton variant="glass" size="sm" onClick={() => setActive(false)}>
                Cancel
              </GlassButton>
              <GlassButton
                variant="primary"
                size="sm"
                disabled={isComparing || messages.length < 3}
                onClick={finishAndCompare}
              >
                {isComparing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Finish &amp; Compare
              </GlassButton>
            </div>
          </LiquidGlassPanel>
          <GlassCard elevated className="p-5 space-y-3 max-h-[420px] overflow-y-auto">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3.5 rounded-2xl text-xs max-w-[82%] leading-relaxed ${
                  m.sender === 'user'
                    ? 'ml-auto bg-gradient-to-br from-blue-600 to-indigo-600 text-white'
                    : 'hs-neu-inset text-slate-800 dark:text-slate-100'
                }`}
              >
                <p
                  className={`text-[10px] mb-1 ${
                    m.sender === 'user' ? 'text-blue-100/80' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {m.sender === 'user' ? 'You' : target?.prospect.fullName} · {m.timestamp}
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
              placeholder="Try a calmer, stronger approach than your original attempt..."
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

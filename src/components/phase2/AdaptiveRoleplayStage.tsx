import React, { useState } from 'react';
import { Award, Lightbulb, Loader2, RotateCcw, Send } from 'lucide-react';
import {
  AdaptiveRoleplayScenario,
  Phase2RoleplayRecord,
  Phase2Scorecard,
  RoleplayTurn,
} from '../../types/phase2Mastery';
import { scorePhase2Roleplay, sendPhase2RoleplayTurn } from '../../utils/api';
import { GlassButton, GlassCard } from '../ui';
import { Phase2ScorecardPanel } from './Phase2ScorecardPanel';

interface AdaptiveRoleplayStageProps {
  scenario: AdaptiveRoleplayScenario;
  onScored: (record: Phase2RoleplayRecord) => void;
}

export const AdaptiveRoleplayStage: React.FC<AdaptiveRoleplayStageProps> = ({
  scenario,
  onScored,
}) => {
  const makeInitialTurn = (): RoleplayTurn => ({
    id: `turn-init-${scenario.id}`,
    sender: 'buyer',
    text: scenario.openingLine,
    timestamp: new Date().toISOString(),
  });

  const [messages, setMessages] = useState<RoleplayTurn[]>(() => [makeInitialTurn()]);
  const [input, setInput] = useState('');
  const [trust, setTrust] = useState(50);
  const [tension, setTension] = useState(45);
  const [stance, setStance] = useState('Evaluating');
  const [cue, setCue] = useState('');
  const [outcome, setOutcome] = useState<'ongoing' | 'resolved' | 'stalled' | 'lost'>('ongoing');
  const [sending, setSending] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scorecard, setScorecard] = useState<Phase2Scorecard | null>(null);

  // Reset cleanly whenever user switches scenario
  React.useEffect(() => {
    setMessages([makeInitialTurn()]);
    setInput('');
    setTrust(50);
    setTension(45);
    setStance('Evaluating');
    setCue('');
    setOutcome('ongoing');
    setError(null);
    setScorecard(null);
  }, [scenario.id]);

  const userTurnCount = messages.filter((m) => m.sender === 'user').length;

  const handleReset = () => {
    setMessages([makeInitialTurn()]);
    setInput('');
    setTrust(50);
    setTension(45);
    setStance('Evaluating');
    setCue('');
    setOutcome('ongoing');
    setError(null);
    setScorecard(null);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending || outcome !== 'ongoing') return;

    const userTurn: RoleplayTurn = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextMessages = [...messages, userTurn];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setSending(true);

    try {
      const reply = await sendPhase2RoleplayTurn({
        scenario,
        history: messages,
        userMessage: trimmed,
        currentTrust: trust,
        currentTension: tension,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'buyer',
          text: reply.reply,
          timestamp: new Date().toISOString(),
        },
      ]);
      setTrust(Math.max(0, Math.min(100, Math.round(reply.trustScore))));
      setTension(Math.max(0, Math.min(100, Math.round(reply.tensionScore))));
      setStance(reply.stance);
      setCue(reply.motivationCue);
      setOutcome(reply.outcome);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get buyer reply right now.');
    } finally {
      setSending(false);
    }
  };

  const handleScore = async () => {
    if (userTurnCount < 1 || scoring) return;
    setError(null);
    setScoring(true);
    try {
      const result = await scorePhase2Roleplay({ scenario, messages });
      setScorecard(result);
      onScored({
        id: `p2-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        scenarioId: scenario.id,
        kind: scenario.kind,
        title: scenario.title,
        overallScore: Math.round(result.overallScore),
        dimensions: result.dimensions,
        completedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to score this conversation right now.');
    } finally {
      setScoring(false);
    }
  };

  return (
    <div className="space-y-5">
      <GlassCard className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200/75 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
              <span className="font-semibold text-[#2563EB]">{scenario.tier}</span>
              <span aria-hidden="true">·</span>
              <span>{scenario.industry}</span>
              {scenario.listedPrice ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[#0F172A]">{scenario.listedPrice}</span>
                </>
              ) : null}
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F172A]">{scenario.title}</h3>
            <p className="text-xs text-[#475569] leading-relaxed">
              <span className="font-semibold text-[#0F172A]">
                {scenario.buyerName}, {scenario.buyerRole}:
              </span>{' '}
              {scenario.context}
            </p>
            <p className="text-xs text-[#64748B]">
              <span className="font-semibold text-[#334155]">Goal:</span> {scenario.goal}
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0 text-xs">
            <div>
              <p className="text-[#64748B]">Trust</p>
              <p className="font-mono font-bold text-base tabular-nums text-[#0F172A]">{trust}</p>
            </div>
            <div>
              <p className="text-[#64748B]">Tension</p>
              <p className="font-mono font-bold text-base tabular-nums text-[#0F172A]">{tension}</p>
            </div>
            <div>
              <p className="text-[#64748B]">Stance</p>
              <p className="font-semibold text-[#2563EB] max-w-[120px] truncate">{stance}</p>
            </div>
          </div>
        </div>

        <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white'
                    : 'bg-white/85 border border-slate-200/80 text-[#0F172A]'
                }`}
              >
                <p
                  className={`text-[11px] font-semibold mb-1 ${
                    m.sender === 'user' ? 'text-blue-100' : 'text-[#64748B]'
                  }`}
                >
                  {m.sender === 'user' ? 'You' : scenario.buyerName}
                </p>
                <p>{m.text}</p>
              </div>
            </div>
          ))}
          {sending ? (
            <div className="flex justify-start">
              <div className="rounded-2xl px-4 py-3 bg-white/75 border border-slate-200/80 text-xs text-[#64748B] flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {scenario.buyerName} is thinking...
              </div>
            </div>
          ) : null}
        </div>

        {cue ? (
          <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/75 px-3.5 py-2.5 text-xs text-[#312E81] flex items-start gap-2">
            <Lightbulb className="w-3.5 h-3.5 text-[#4F46E5] shrink-0 mt-0.5" />
            <span>
              <span className="font-semibold">Observation cue (possible, not certain):</span> {cue}
            </span>
          </div>
        ) : scenario.starterHints.length > 0 && userTurnCount === 0 ? (
          <div className="rounded-xl border border-slate-200/80 bg-white/60 px-3.5 py-2.5 text-xs text-[#475569] flex items-start gap-2">
            <Lightbulb className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
            <span>
              <span className="font-semibold text-[#0F172A]">Approach hints:</span>{' '}
              {scenario.starterHints.join(' · ')}
            </span>
          </div>
        ) : null}

        {outcome !== 'ongoing' ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-2.5 text-xs font-medium text-[#0F172A]">
            Conversation status: <span className="font-bold capitalize">{outcome}</span>. Score
            your conversation below to see all 8 metrics and reveal the buyer&apos;s motivation.
          </div>
        ) : null}

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending || outcome !== 'ongoing'}
            placeholder={
              outcome === 'ongoing'
                ? 'Type your response calmly and naturally...'
                : 'Reset to practice another approach.'
            }
            className="flex-1 px-4 py-2.5 rounded-xl bg-white/85 border border-slate-200/90 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] disabled:opacity-60"
          />
          <GlassButton
            type="submit"
            disabled={!input.trim() || sending || outcome !== 'ongoing'}
            className="shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </GlassButton>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart scenario
          </button>

          <GlassButton
            type="button"
            variant="glass"
            disabled={userTurnCount < 1 || scoring}
            onClick={handleScore}
          >
            {scoring ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Award className="w-4 h-4" />
            )}
            <span>{scoring ? 'Scoring...' : 'Evaluate & Score (8 Metrics)'}</span>
          </GlassButton>
        </div>
      </GlassCard>

      {scorecard ? <Phase2ScorecardPanel scorecard={scorecard} /> : null}
    </div>
  );
};

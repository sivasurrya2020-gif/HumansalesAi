import React, { useState } from 'react';
import { Briefcase, CheckCircle2, Loader2, Send } from 'lucide-react';
import { ChatMessage, SavedSession } from '../types';
import { AUDITION_SCENARIOS, AUDITION_STAGES, formatMoney } from '../data/constants';
import { evaluateAudition, sendAuditionTurn } from '../utils/api';
import {
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModuleHero,
  LiquidGlassPanel,
} from './ui/glass';

interface SetterAuditionViewProps {
  onSessionSaved: (session: SavedSession) => void;
}

function nowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export const SetterAuditionView: React.FC<SetterAuditionViewProps> = ({ onSessionSaved }) => {
  const [selectedId, setSelectedId] = useState(AUDITION_SCENARIOS[0].id);
  const [started, setStarted] = useState(false);
  const [stage, setStage] = useState(1);
  const [speakerRole, setSpeakerRole] = useState<'Hiring Manager' | 'Prospect'>('Hiring Manager');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [readyForEval, setReadyForEval] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startMs, setStartMs] = useState(0);

  const scenario = AUDITION_SCENARIOS.find((s) => s.id === selectedId) || AUDITION_SCENARIOS[0];

  const startAudition = async () => {
    setError(null);
    setIsSending(true);
    try {
      const res = await sendAuditionTurn({
        scenarioLabel: scenario.label,
        company: scenario.company,
        market: scenario.market,
        industry: scenario.industry,
        offerPrice: scenario.offerPrice,
        currency: scenario.currency,
        stage: 1,
        history: [],
        userMessage: 'Hi, I am ready to begin the DM setter audition.',
      });
      setStarted(true);
      setStartMs(Date.now());
      setStage(res.nextStage || 1);
      setSpeakerRole(res.speakerRole);
      setReadyForEval(Boolean(res.readyForEvaluation));
      setMessages([
        {
          id: `sys-${Date.now()}`,
          sender: 'prospect',
          text: `Stage 1 · ${AUDITION_STAGES[0].title} — ${scenario.company}`,
          timestamp: nowTime(),
          isSystemNote: true,
        },
        { id: `hm-${Date.now()}`, sender: 'prospect', text: res.reply, timestamp: nowTime() },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start audition.');
    } finally {
      setIsSending(false);
    }
  };

  const sendReply = async () => {
    const text = draft.trim();
    if (!text || isSending) return;
    setDraft('');
    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: nowTime(),
    };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setIsSending(true);
    try {
      const res = await sendAuditionTurn({
        scenarioLabel: scenario.label,
        company: scenario.company,
        market: scenario.market,
        industry: scenario.industry,
        offerPrice: scenario.offerPrice,
        currency: scenario.currency,
        stage,
        history: updated,
        userMessage: text,
      });
      const notes: ChatMessage[] = [];
      if (res.nextStage > stage && res.nextStage <= 7) {
        notes.push({
          id: `sys-st-${Date.now()}`,
          sender: 'prospect',
          text: `Stage ${res.nextStage} · ${AUDITION_STAGES[res.nextStage - 1].title} (${res.speakerRole})`,
          timestamp: nowTime(),
          isSystemNote: true,
        });
      }
      setStage(Math.min(7, res.nextStage || stage));
      setSpeakerRole(res.speakerRole);
      setReadyForEval(Boolean(res.readyForEvaluation || res.nextStage >= 7));
      setMessages((prev) => [
        ...prev,
        ...notes,
        { id: `ai-${Date.now()}`, sender: 'prospect', text: res.reply, timestamp: nowTime() },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setIsSending(false);
    }
  };

  const finishAndGrade = async () => {
    setIsEvaluating(true);
    setError(null);
    try {
      const report = await evaluateAudition({
        scenarioLabel: scenario.label,
        company: scenario.company,
        market: scenario.market,
        industry: scenario.industry,
        offerPrice: scenario.offerPrice,
        currency: scenario.currency,
        history: messages,
      });
      const verdict = report.auditionVerdict || 'Needs improvement';
      const saved: SavedSession = {
        id: `hs-aud-${Date.now()}`,
        title: `Audition · ${scenario.company}`,
        createdAt: new Date().toISOString(),
        durationSeconds: Math.max(10, Math.round((Date.now() - startMs) / 1000)),
        mode: 'audition',
        industry: scenario.industry,
        market: scenario.market,
        currency: scenario.currency,
        offerPrice: scenario.offerPrice,
        personality: scenario.label,
        difficulty: 'Advanced',
        scenario: `7-Stage Setter Audition — ${scenario.company}`,
        objective: 'Pass all 7 stages and earn a hiring manager Pass verdict.',
        prospect: {
          fullName: scenario.company,
          handle: '@hiring',
          age: 38,
          location: scenario.market,
          occupation: scenario.label,
          bio: 'Practice hiring audition',
          followerCount: '—',
          onlineStatus: 'Audition',
          personalitySummary: 'Strict hiring manager evaluating real DM setter readiness.',
          communicationStyle: 'Direct and fair',
          storyCaption: '',
          storyTimeAgo: '',
          preCallNotes: '',
          openingLineForCloser: '',
          startingEmotion: 'Skeptical',
          startingTrust: 40,
          startingInterest: 50,
          personalGoals: ['Hire a reliable, coachable DM setter'],
          personalProblems: ['Tired of pushy or robotic setters'],
          financialConcerns: 'Needs ROI from booked qualified calls',
          buyingMotivations: ['Clear English, strong qualification, coachability'],
          hiddenBackstory: 'Strict hiring standards — will not pass weak candidates.',
          hiddenObjections: ['Scripted openers', 'Weak qualification'],
          avatarUrl: '',
        },
        messages,
        finalState: {
          emotion: verdict === 'Pass' ? 'Trusting' : 'Skeptical',
          privateThought: '',
          trustScore: report.totalScore,
          interestScore: report.totalScore,
          stage: 'Stage 7 · Final evaluation',
          revealedFacts: [],
          turnCount: messages.filter((m) => m.sender === 'user').length,
          outcome:
            verdict === 'Pass'
              ? 'pass'
              : verdict === 'Not ready'
              ? 'not_ready'
              : 'needs_improvement',
          leftOnReadActive: false,
          emotionHistory: [],
        },
        report,
      };
      onSessionSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate audition.');
    } finally {
      setIsEvaluating(false);
    }
  };

  if (!started) {
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-8 animate-fade-up">
        <GlassModuleHero
          accent="amber"
          kicker="Strict 7-Stage Hiring Test"
          title="Setter Audition Mode"
          description="Complete a realistic DM setter job test from introduction through mock prospect chat, objection handling, booking, and hiring manager interview. Final verdict: Pass, Needs improvement, or Not ready — zero mercy passes."
        />

        {error && (
          <GlassCard className="p-4 border-rose-500/35 bg-rose-500/[0.08] text-xs text-rose-700 dark:text-rose-200">
            {error}
          </GlassCard>
        )}

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {AUDITION_SCENARIOS.map((sc) => {
            const active = selectedId === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setSelectedId(sc.id)}
                className={`text-left p-5 rounded-2xl border transition-all cursor-pointer space-y-1.5 hs-surface-lift ${
                  active
                    ? 'bg-amber-500/[0.12] dark:bg-amber-500/[0.15] border-amber-500/50 text-slate-900 dark:text-white shadow-[0_8px_24px_-12px_rgba(245,158,11,0.4)]'
                    : 'hs-glass text-slate-800 dark:text-slate-200 hover:border-amber-500/35'
                }`}
              >
                <p className="text-sm font-semibold">{sc.label}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{sc.company}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums pt-1">
                  {sc.industry} · {formatMoney(sc.offerPrice, sc.currency)} · {sc.market}
                </p>
              </button>
            );
          })}
        </section>

        <LiquidGlassPanel className="p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            The 7 Audition Stages
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {AUDITION_STAGES.map((st) => (
              <div key={st.num} className="p-3 rounded-xl hs-neu-inset text-xs">
                <span className="font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                  0{st.num}
                </span>
                <p className="text-slate-800 dark:text-slate-200 font-medium mt-1">{st.title}</p>
              </div>
            ))}
          </div>
          <div className="pt-2 flex justify-end">
            <GlassButton
              variant="primary"
              size="lg"
              disabled={isSending}
              onClick={startAudition}
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Briefcase className="w-4 h-4" />
              )}
              Begin audition
            </GlassButton>
          </div>
        </LiquidGlassPanel>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-6 space-y-4 h-[calc(100vh-64px)] flex flex-col">
      <LiquidGlassPanel accent="amber" className="p-4 sm:p-5 space-y-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium tabular-nums">
              Stage {stage}/7 · {AUDITION_STAGES[Math.min(6, stage - 1)].title} · Speaking with:{' '}
              {speakerRole}
            </p>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
              {scenario.company}
            </h2>
          </div>
          <GlassButton
            variant="primary"
            size="sm"
            disabled={isEvaluating || messages.filter((m) => m.sender === 'user').length < 2}
            onClick={finishAndGrade}
          >
            {isEvaluating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            {readyForEval ? 'Get final verdict' : 'End & grade'}
          </GlassButton>
        </div>

        {/* Stage progress bar */}
        <div className="grid grid-cols-7 gap-1.5">
          {AUDITION_STAGES.map((st) => (
            <div
              key={st.num}
              className={`h-1.5 rounded-full transition-colors ${
                st.num < stage
                  ? 'bg-emerald-500'
                  : st.num === stage
                  ? 'bg-amber-400'
                  : 'bg-slate-200 dark:bg-white/[0.1]'
              }`}
              title={st.title}
            />
          ))}
        </div>
      </LiquidGlassPanel>

      {error && (
        <GlassCard className="p-3 border-rose-500/35 bg-rose-500/[0.08] text-xs text-rose-700 dark:text-rose-200 shrink-0">
          {error}
        </GlassCard>
      )}

      <div className="flex-1 overflow-y-auto rounded-2xl hs-glass p-5 space-y-3">
        {messages.map((m) =>
          m.isSystemNote ? (
            <p
              key={m.id}
              className="text-center text-[11px] text-slate-500 dark:text-slate-400 py-1 font-medium"
            >
              {m.text}
            </p>
          ) : (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'} gap-1`}
            >
              <span className="text-[10px] text-slate-500 dark:text-slate-400 px-1 tabular-nums">
                {m.sender === 'user' ? 'You' : speakerRole} · {m.timestamp}
              </span>
              <div
                className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm'
                    : 'hs-neu-inset text-slate-900 dark:text-slate-100'
                }`}
              >
                {m.text}
              </div>
            </div>
          )
        )}
        {isSending && (
          <p className="text-xs text-slate-500 dark:text-slate-400 px-1">Thinking...</p>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendReply();
        }}
        className="flex items-center gap-2.5 shrink-0"
      >
        <GlassInput
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={isSending || isEvaluating}
          placeholder={`Reply to ${speakerRole}...`}
          className="flex-1 py-3"
        />
        <GlassButton
          type="submit"
          variant="primary"
          size="lg"
          disabled={!draft.trim() || isSending || isEvaluating}
        >
          <Send className="w-4 h-4" />
          Send
        </GlassButton>
      </form>
    </div>
  );
};

import React, { useState } from 'react';
import { Loader2, Mic, MicOff, Send } from 'lucide-react';
import { ChatMessage, MarketCountry, SavedSession } from '../types';
import { INTERVIEW_ROLES_EXTENDED, INTERVIEW_STAGES } from '../data/ultimateConstants';
import { evaluateInterview, sendInterviewTurn } from '../utils/api';
import { getCurrencyForMarket, MARKETS, pickAvatarForPersonality } from '../data/constants';
import { GlassButton, GlassCard, GlassInput, GlassModuleHero, LiquidGlassPanel } from './ui/glass';

interface InterviewSimulatorViewProps {
  defaultMarket: MarketCountry;
  onSessionSaved: (session: SavedSession) => Promise<void>;
}

const selectCls =
  'w-full px-3.5 py-2.5 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500/40';

export const InterviewSimulatorView: React.FC<InterviewSimulatorViewProps> = ({ defaultMarket, onSessionSaved }) => {
  const [role, setRole] = useState(INTERVIEW_ROLES_EXTENDED[0]);
  const [market, setMarket] = useState<MarketCountry>(defaultMarket);
  const [active, setActive] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [readyForEval, setReadyForEval] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startInterview = async () => {
    setActive(true);
    setStageIndex(0);
    setReadyForEval(false);
    setError(null);
    setMessages([]);
    setIsSending(true);
    try {
      const res = await sendInterviewTurn({ role, market, stageIndex: 0, history: [], userMessage: '' });
      setStageIndex(res.nextStageIndex ?? 0);
      setMessages([
        {
          id: `iv-0-${Date.now()}`,
          sender: 'prospect',
          text: res.reply,
          timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start interview.');
    } finally {
      setIsSending(false);
    }
  };

  const toggleVoiceInput = () => {
    const win = window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setError('Voice dictation is not supported in this browser. Please type your reply.');
      return;
    }
    if (isListening) {
      setIsListening(false);
      return;
    }
    const rec = new Ctor() as {
      lang: string;
      interimResults: boolean;
      onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    rec.lang = market === 'US' ? 'en-US' : 'en-GB';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript || '';
      if (transcript) setInput((prev) => `${prev ? prev + ' ' : ''}${transcript}`);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    setIsListening(true);
    rec.start();
  };

  const sendReply = async () => {
    if (!input.trim() || isSending) return;
    const text = input.trim();
    setInput('');
    const userMsg: ChatMessage = {
      id: `ivu-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    };
    const nextHist = [...messages, userMsg];
    setMessages(nextHist);
    setIsSending(true);
    setError(null);
    try {
      const res = await sendInterviewTurn({ role, market, stageIndex, history: nextHist, userMessage: text });
      setStageIndex(Math.min(9, Math.max(0, res.nextStageIndex)));
      if (res.readyForEvaluation) setReadyForEval(true);
      setMessages((prev) => [
        ...prev,
        {
          id: `ivp-${Date.now()}`,
          sender: 'prospect',
          text: res.reply,
          timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to receive interviewer reply.');
    } finally {
      setIsSending(false);
    }
  };

  const handleEvaluate = async () => {
    setIsEvaluating(true);
    setError(null);
    try {
      const report = await evaluateInterview({ role, market, messages });
      const avatar = pickAvatarForPersonality('Busy CEO');
      await onSessionSaved({
        id: `hs-int-${Date.now()}`,
        createdAt: new Date().toISOString(),
        durationSeconds: Math.max(90, messages.length * 30),
        mode: 'interview',
        industry: 'Sales Career',
        market,
        currency: getCurrencyForMarket(market),
        offerPrice: 0,
        personality: `${market} Hiring Manager`,
        difficulty: 'Intermediate',
        scenario: `10-Stage Interview — ${role}`,
        objective: 'Earn Pass hiring readiness verdict',
        prospect: {
          id: `hm-${Date.now()}`,
          fullName: `${market} Hiring Manager`,
          handle: '@linkedin-interview',
          age: 42,
          location: market,
          occupation: 'Hiring Manager',
          bio: `Interviewing for ${role}`,
          followerCount: '—',
          onlineStatus: 'Completed',
          personalitySummary: 'Structured hiring manager.',
          communicationStyle: 'Clear and direct.',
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
        finalState: {
          emotion: 'Curious',
          privateThought: '',
          trustScore: 60,
          interestScore: 60,
          stage: INTERVIEW_STAGES[stageIndex],
          revealedFacts: [],
          turnCount: messages.length,
          outcome: report.auditionVerdict === 'Pass' ? 'pass' : report.auditionVerdict === 'Not ready' ? 'not_ready' : 'needs_improvement',
          leftOnReadActive: false,
          emotionHistory: [],
        },
        report,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate interview.');
    } finally {
      setIsEvaluating(false);
    }
  };

  if (!active) {
    return (
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
        <GlassModuleHero
          accent="emerald"
          kicker="10-Stage LinkedIn & Remote Sales Interview · Practice only, never guarantees employment"
          title="Interview Simulator"
          description="Rehearse a structured 10-stage sales hiring process with a realistic market-matched hiring manager."
        />

        <GlassCard elevated className="p-5 sm:p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1.5 block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Target Sales Role</span>
              <select value={role} onChange={(e) => setRole(e.target.value)} className={selectCls}>
                {INTERVIEW_ROLES_EXTENDED.map((r) => (
                  <option key={r} value={r} className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white">
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 block">
              <span className="font-medium text-slate-600 dark:text-slate-300">Hiring Manager Country</span>
              <select value={market} onChange={(e) => setMarket(e.target.value as MarketCountry)} className={selectCls}>
                {MARKETS.map((m) => (
                  <option key={m.code} value={m.code} className="bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white">
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.07]">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">10-Stage Progression</p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {INTERVIEW_STAGES.map((st, i) => `${i + 1}. ${st}`).join(' · ')}
            </p>
          </div>

          <GlassButton variant="emerald" size="md" onClick={startInterview}>
            Start 10-Stage Interview
          </GlassButton>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 space-y-5 animate-fade-up">
      <LiquidGlassPanel accent="emerald" className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-300 tabular-nums">
            Stage {stageIndex + 1}/10 · {INTERVIEW_STAGES[stageIndex]}
          </p>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {role} — {market} Hiring Manager
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <GlassButton variant="glass" size="sm" onClick={() => setActive(false)}>
            Exit
          </GlassButton>
          <GlassButton
            variant={readyForEval ? 'emerald' : 'primary'}
            size="sm"
            disabled={isEvaluating || messages.length < 3}
            onClick={handleEvaluate}
          >
            {isEvaluating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            End & Score Interview
          </GlassButton>
        </div>
      </LiquidGlassPanel>

      <GlassCard elevated className="p-5 space-y-3 max-h-[420px] overflow-y-auto">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`p-3.5 rounded-2xl text-xs max-w-[84%] ${
              m.sender === 'user'
                ? 'ml-auto bg-gradient-to-br from-emerald-600/20 to-cyan-500/15 border border-emerald-500/25 text-slate-900 dark:text-white'
                : 'hs-glass text-slate-800 dark:text-slate-100'
            }`}
          >
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-1">
              {m.sender === 'user' ? 'You' : 'Hiring Manager'} · {m.timestamp}
            </p>
            <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
          </div>
        ))}
        {isSending && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2 py-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Hiring manager is reviewing your answer…
          </div>
        )}
      </GlassCard>

      {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

      <div className="flex gap-2 items-center">
        <GlassButton
          variant={isListening ? 'danger' : 'glass'}
          size="md"
          onClick={toggleVoiceInput}
          title="Speak answer using microphone"
          aria-label="Toggle voice input"
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </GlassButton>
        <GlassInput
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendReply()}
          placeholder="Type or speak your interview answer..."
          className="flex-1"
        />
        <GlassButton variant="primary" size="md" disabled={isSending || !input.trim()} onClick={sendReply}>
          <Send className="w-3.5 h-3.5" /> Reply
        </GlassButton>
      </div>
    </div>
  );
};

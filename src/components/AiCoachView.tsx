import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Paperclip, Send, Trash2, X } from 'lucide-react';
import { CoachMessage, ProgressStats, SavedSession } from '../types';
import { COACH_AVATAR } from '../data/constants';
import { askSalesCoach } from '../utils/api';
import { Avatar } from './Avatar';
import { GlassButton, GlassCard } from './ui/glass';

interface AiCoachViewProps {
  messages: CoachMessage[];
  sessions: SavedSession[];
  stats: ProgressStats;
  initialAttachedSessionId?: string | null;
  onSaveMessages: (messages: CoachMessage[]) => void;
  onClearInitialAttachment: () => void;
}

const QUICK_PROMPTS = [
  'Analyse my latest roleplay and show me my biggest mistake',
  'Give me 3 natural British DM openers for a story reply',
  'How do I answer "It is too expensive" without sounding pushy?',
  'Explain how to spot real pain before pitching a call',
  'What difficulty level should I practise next based on my scores?',
];

export const AiCoachView: React.FC<AiCoachViewProps> = ({
  messages,
  sessions,
  stats,
  initialAttachedSessionId,
  onSaveMessages,
  onClearInitialAttachment,
}) => {
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attachedId, setAttachedId] = useState<string>('');
  const [showAttachPicker, setShowAttachPicker] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialAttachedSessionId) {
      setAttachedId(initialAttachedSessionId);
      setDraft('Please review this conversation, tell me honestly why my weak responses fell flat, and give me exact better natural replies I could use next time.');
      onClearInitialAttachment();
    }
  }, [initialAttachedSessionId, onClearInitialAttachment]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isLoading]);

  const attachedSession = sessions.find((s) => s.id === attachedId) || null;

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? draft).trim();
    if (!text || isLoading) return;

    setError(null);
    if (!textOverride) setDraft('');

    const userMsg: CoachMessage = {
      id: `coach-u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      attachedSessionId: attachedSession?.id,
    };

    const nextHistory = [...messages, userMsg];
    onSaveMessages(nextHistory);
    setIsLoading(true);

    try {
      const reply = await askSalesCoach({
        message: text,
        history: messages,
        progressSummary: {
          totalSessions: stats.totalSessions,
          averageScore: stats.averageScore,
          dmAverageScore: stats.dmAverageScore,
          closerAverageScore: stats.closerAverageScore,
          objectionHandlingScore: stats.objectionHandlingScore,
          discoverySkillsScore: stats.discoverySkillsScore,
          closingSkillsScore: stats.closingSkillsScore,
          weakestSkills: stats.weakestSkills,
        },
        attachedSession,
      });

      const coachMsg: CoachMessage = {
        id: `coach-a-${Date.now()}`,
        role: 'coach',
        text: reply,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      };

      onSaveMessages([...nextHistory, coachMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach the AI Sales Coach.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-56px)] flex flex-col">
      {/* Liquid Glass Coach Header */}
      <header className="px-5 sm:px-8 py-4 border-b border-slate-200/70 dark:border-white/[0.08] hs-glass-strong flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <Avatar src={COACH_AVATAR} name="David Reid" size="md" />
          <div className="min-w-0">
            <h1 className="text-[16px] font-semibold text-slate-900 dark:text-white truncate">
              David Reid · AI Sales Coach
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Simple English feedback · Weak-spot tracking · Practical British scripts
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <GlassButton variant="glass" size="sm" onClick={() => onSaveMessages([])}>
            <Trash2 className="w-3.5 h-3.5" />
            Clear chat
          </GlassButton>
        )}
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6">
        <div className="max-w-3xl mx-auto space-y-5">
          {messages.length === 0 ? (
            <div className="py-6 space-y-6">
              <div className="flex flex-col items-center text-center space-y-3 max-w-lg mx-auto">
                <Avatar src={COACH_AVATAR} name="David Reid" size="xl" />
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Your personal high-ticket mentor
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Paste any prospect reply, attach a past roleplay session, or ask a simple question about DM setting and closing. David explains everything in plain English.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
                {QUICK_PROMPTS.map((prompt) => (
                  <GlassCard key={prompt} lift className="p-0 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="w-full p-4 text-left text-xs leading-relaxed text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {prompt}
                    </button>
                  </GlassCard>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 animate-fade-up ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  {isUser ? (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-[11px] font-semibold text-white shrink-0 shadow-sm">
                      You
                    </div>
                  ) : (
                    <Avatar src={COACH_AVATAR} name="David Reid" size="xs" />
                  )}
                  <div className={`max-w-[84%] space-y-1 ${isUser ? 'items-end flex flex-col' : ''}`}>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {isUser ? 'You' : 'Coach David'} · {msg.timestamp}
                    </p>
                    <div
                      className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm'
                          : 'hs-glass-strong text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {isLoading && (
            <div className="flex items-start gap-3 animate-fade-up">
              <Avatar src={COACH_AVATAR} name="David Reid" size="xs" />
              <div className="px-4 py-3 rounded-2xl hs-glass flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500 dark:text-blue-400" />
                David is reviewing your message...
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-200 flex items-center justify-between gap-3">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="font-medium hover:underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          <div ref={scrollRef} />
        </div>
      </div>

      {/* Input Area with optional Session Attachment */}
      <div className="px-5 sm:px-8 py-3.5 border-t border-slate-200/70 dark:border-white/[0.08] hs-glass-strong shrink-0">
        <div className="max-w-3xl mx-auto space-y-2.5">
          {attachedSession && (
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs text-blue-700 dark:text-blue-200">
              <span className="truncate tabular-nums">
                Attached: {attachedSession.prospect.fullName} ({attachedSession.mode === 'dm_setter' ? 'DM Setter' : 'Closer'} · {attachedSession.report.totalScore}/100)
              </span>
              <button
                type="button"
                onClick={() => setAttachedId('')}
                className="hover:opacity-80 cursor-pointer"
                aria-label="Remove attached session"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {showAttachPicker && sessions.length > 0 && (
            <GlassCard elevated className="p-2 max-h-44 overflow-y-auto space-y-1">
              {sessions.slice(0, 10).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setAttachedId(s.id);
                    setShowAttachPicker(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg hover:bg-slate-200/60 dark:hover:bg-white/[0.06] text-left flex items-center justify-between gap-3 text-xs cursor-pointer"
                >
                  <span className="text-slate-800 dark:text-slate-200 truncate">
                    {s.prospect.fullName} · {s.mode === 'dm_setter' ? 'DM Setter' : 'Closer'} · {s.difficulty}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                    {s.report.totalScore}/100
                  </span>
                </button>
              ))}
            </GlassCard>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-end gap-2.5"
          >
            {sessions.length > 0 && (
              <GlassButton
                variant={attachedSession || showAttachPicker ? 'primary' : 'glass'}
                size="md"
                onClick={() => setShowAttachPicker((v) => !v)}
                title="Attach a past roleplay session"
                aria-label="Attach roleplay session"
                className="h-11 w-11 px-0"
              >
                <Paperclip className="w-4 h-4" />
              </GlassButton>
            )}
            <div className="flex-1 rounded-xl hs-neu-inset px-4 py-2.5">
              <textarea
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask Coach David anything about DM setting or closing..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none resize-none max-h-32 leading-relaxed"
              />
            </div>
            <GlassButton
              type="submit"
              variant="primary"
              size="md"
              disabled={!draft.trim() || isLoading}
              className="h-11"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Ask</span>
            </GlassButton>
          </form>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCheck,
  Info,
  MapPin,
  Send,
  Target,
  User,
  UserCheck,
} from 'lucide-react';
import {
  ChatMessage,
  ProspectProfile,
  RoleplayLiveState,
  SessionConfig,
} from '../types';
import { Avatar } from './Avatar';
import { ProspectInsightPanel } from './ProspectInsightPanel';

interface DmSetterSimulatorProps {
  config: SessionConfig;
  personality: string;
  prospect: ProspectProfile;
  messages: ChatMessage[];
  state: RoleplayLiveState;
  isSending: boolean;
  isTyping: boolean;
  isEvaluating: boolean;
  showEmotion: boolean;
  error: string | null;
  onSendMessage: (text: string) => void;
  onToggleEmotion: () => void;
  onEndSession: () => void;
  onRestartSession: () => void;
  onExitToSetup: () => void;
  onClearError: () => void;
}

export const DmSetterSimulator: React.FC<DmSetterSimulatorProps> = ({
  config,
  personality,
  prospect,
  messages,
  state,
  isSending,
  isTyping,
  isEvaluating,
  showEmotion,
  error,
  onSendMessage,
  onToggleEmotion,
  onEndSession,
  onRestartSession,
  onExitToSetup,
  onClearError,
}) => {
  const [draft, setDraft] = useState('');
  const [showProfilePopover, setShowProfilePopover] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isTyping]);

  const isSessionEnded =
    state.outcome === 'booked' || state.outcome === 'lost' || state.outcome === 'ended_early';
  const hasUserMessages = messages.some((m) => m.sender === 'user');
  const isStoryScenario = config.scenario.toLowerCase().includes('story');

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = draft.trim();
    if (!text || isSending || isEvaluating || isSessionEnded) return;
    setDraft('');
    onSendMessage(text);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const lastUserMsgIndex = [...messages]
    .map((m, i) => (m.sender === 'user' ? i : -1))
    .reduce((max, idx) => Math.max(max, idx), -1);

  return (
    <div className="h-[calc(100vh-64px)] flex relative overflow-hidden bg-transparent">
      {/* Column 1 (Desktop xl+): Prospect Dossier */}
      <aside className="hidden xl:flex w-[274px] shrink-0 flex-col bg-white/45 backdrop-blur-2xl backdrop-saturate-150 border-r border-white/85 overflow-y-auto">
        <div className="px-4 py-3.5 border-b border-white/80 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExitToSetup}
            className="p-1.5 -ml-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-[#14161F] text-[var(--hs-text-muted)] hover:text-[var(--hs-text-primary)] transition-colors cursor-pointer"
            aria-label="Back to setup"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-[var(--hs-text-primary)]">
            Prospect Profile
          </h2>
        </div>

        <div className="p-5 space-y-5 flex-1">
          <div className="flex flex-col items-center text-center space-y-2.5 pb-5 border-b border-[var(--hs-border-glass)]">
            <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="lg" />
            <div className="min-w-0 w-full">
              <p className="font-display text-sm font-semibold text-[var(--hs-text-primary)] truncate">{prospect.fullName}</p>
              <p className="text-xs text-[var(--hs-text-muted)] truncate font-mono">@{prospect.handle}</p>
            </div>
            <p className="text-xs text-[var(--hs-text-secondary)] leading-relaxed">{prospect.bio}</p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-start gap-2.5 text-[var(--hs-text-secondary)]">
              <Building2 className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--hs-text-muted)]" />
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--hs-text-muted)]">Role &amp; Industry</p>
                <p className="text-[var(--hs-text-primary)] font-medium mt-0.5">{prospect.occupation} · {config.industry}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-[var(--hs-text-secondary)]">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--hs-text-muted)]" />
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--hs-text-muted)]">Location &amp; Audience</p>
                <p className="text-[var(--hs-text-primary)] font-medium tabular-nums mt-0.5">
                  {prospect.location} · {prospect.followerCount} followers
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-[var(--hs-text-secondary)]">
              <User className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--hs-text-muted)]" />
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--hs-text-muted)]">Personality &amp; Level</p>
                <p className="text-[var(--hs-text-primary)] font-medium mt-0.5">
                  {personality} · {config.difficulty}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--hs-border-glass)] space-y-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--hs-text-muted)]">
              Scenario Context
            </p>
            <p className="text-xs text-[var(--hs-text-secondary)] leading-relaxed">
              {config.scenario}
            </p>
            <p className="text-[11px] font-mono tabular-nums text-[var(--hs-text-primary)]">
              Offer: £{config.offerPrice.toLocaleString('en-GB')}
            </p>
          </div>

          <div className="pt-4 border-t border-[var(--hs-border-glass)] space-y-2">
            <div className="flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-[#6366F1] dark:text-[#818CF8]" />
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--hs-text-muted)]">
                Your Objective
              </p>
            </div>
            <p className="text-xs text-[var(--hs-text-secondary)] leading-relaxed">
              {config.objective}
            </p>
          </div>
        </div>
      </aside>

      {/* Column 2 (Center): Distraction-Free Frosted Glass Messaging Canvas */}
      <div className="flex-1 flex flex-col bg-transparent min-w-0">
        {/* Top Conversation Header */}
        <header className="h-14 px-4 sm:px-6 hs-liquid-glass rounded-none border-x-0 border-t-0 flex items-center justify-between gap-3 shrink-0 relative">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onExitToSetup}
              className="xl:hidden p-1.5 -ml-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-[#14161F] text-[var(--hs-text-muted)] hover:text-[var(--hs-text-primary)] transition-colors shrink-0 cursor-pointer"
              aria-label="Back to setup"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowProfilePopover((v) => !v)}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
            >
              <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="sm" />
              <div className="min-w-0">
                <span className="font-display text-sm font-semibold text-[var(--hs-text-primary)] truncate block">
                  {prospect.fullName}
                </span>
                <p className="text-[11px] font-mono text-[var(--hs-text-muted)] truncate">
                  @{prospect.handle} · {isTyping ? 'Typing...' : prospect.onlineStatus}
                </p>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowProfilePopover((v) => !v)}
              className="xl:hidden hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hs-glass hover:bg-slate-200/60 dark:hover:bg-[#14161F] text-xs text-[var(--hs-text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-[var(--hs-text-muted)]" />
              Profile
            </button>
            <button
              type="button"
              onClick={() => setMobilePanelOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hs-glass hover:bg-slate-200/60 dark:hover:bg-[#14161F] text-xs text-[var(--hs-text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-[#6366F1] dark:text-[#818CF8]" />
              Coach
            </button>
          </div>

          {/* Profile Preview Popover */}
          {showProfilePopover && (
            <div className="absolute left-4 top-14 z-30 mt-2 w-72 p-4 rounded-3xl hs-liquid-glass bg-white/90 space-y-3 animate-fade-up">
              <div className="flex items-center gap-3">
                <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="md" />
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-[#0F172A] truncate">{prospect.fullName}</p>
                  <p className="font-mono text-xs text-[#64748B] truncate">@{prospect.handle}</p>
                </div>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">{prospect.bio}</p>
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#64748B] pt-2 border-t border-white/80 tabular-nums">
                <span>{prospect.followerCount} followers</span>
                <span aria-hidden="true">·</span>
                <span>{prospect.location}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowProfilePopover(false)}
                className="w-full py-2 rounded-full hs-neu-control text-xs font-medium text-[#0F172A] cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </header>

        {/* Chat Thread */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-4">
          <div className="max-w-2xl mx-auto space-y-4">
            {/* Compact intro */}
            <div className="py-5 flex flex-col items-center text-center space-y-2 max-w-sm mx-auto">
              <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="lg" />
              <div>
                <p className="font-display text-sm font-semibold text-[var(--hs-text-primary)]">{prospect.fullName}</p>
                <p className="font-mono text-xs text-[var(--hs-text-muted)]">
                  @{prospect.handle} · {prospect.followerCount} followers
                </p>
              </div>
              <p className="text-xs text-[var(--hs-text-secondary)] leading-relaxed">
                {config.scenario}
              </p>
            </div>

            {/* Story Reply Context Card */}
            {isStoryScenario && prospect.storyCaption && (
              <div className="max-w-sm mx-auto p-4 rounded-3xl hs-glass space-y-1.5">
                <p className="font-mono text-[11px] text-[#64748B]">
                  @{prospect.handle}&apos;s story · {prospect.storyTimeAgo}
                </p>
                <p className="text-xs text-[#0F172A] leading-relaxed">
                  &ldquo;{prospect.storyCaption}&rdquo;
                </p>
                <p className="text-[11px] text-[#2563EB] font-medium">
                  Send your opening DM below to start the conversation.
                </p>
              </div>
            )}

            {!isStoryScenario && messages.length === 0 && (
              <div className="max-w-sm mx-auto text-center py-2">
                <p className="text-xs text-[var(--hs-text-muted)]">
                  You are the DM setter. Send a natural, low-pressure opening message below.
                </p>
              </div>
            )}

            {/* High-Contrast Message Bubbles */}
            {messages.map((msg, idx) => {
              if (msg.isSystemNote) {
                return (
                  <div key={msg.id} className="flex justify-center py-1.5">
                    <span className="font-mono text-[11px] text-[var(--hs-text-muted)] px-3 py-1 rounded-lg bg-slate-200/70 dark:bg-white/[0.04] border border-[var(--hs-border-glass)] text-center max-w-md">
                      {msg.text}
                    </span>
                  </div>
                );
              }

              const isUser = msg.sender === 'user';
              const showReceipt = isUser && idx === lastUserMsgIndex;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-1 animate-fade-up`}
                >
                  <div className={`flex items-end gap-2.5 max-w-[85%] sm:max-w-[76%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                    {!isUser && (
                      <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="xs" />
                    )}
                    <div
                      className={`px-4 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words backdrop-blur-xl ${
                        isUser
                          ? 'rounded-3xl rounded-br-md bg-gradient-to-br from-[#2563EB]/14 to-[#4F46E5]/14 border border-[#2563EB]/25 text-[#0F172A] shadow-[0_8px_22px_rgba(37,99,235,0.08),inset_0_1px_0_rgba(255,255,255,0.75)]'
                          : 'rounded-3xl rounded-bl-md bg-white/75 border border-white/90 text-[#0F172A] shadow-[0_8px_24px_rgba(30,41,59,0.05),inset_0_1px_0_rgba(255,255,255,0.95)]'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                  <div className={`flex items-center gap-1.5 px-1 font-mono text-[10px] text-[#64748B] tabular-nums ${isUser ? 'pr-1' : 'pl-9'}`}>
                    <span>{msg.timestamp}</span>
                    {showReceipt && (
                      <>
                        <span aria-hidden="true">·</span>
                        {msg.seen ? (
                          <span className="inline-flex items-center gap-1 text-[#475569]">
                            <CheckCheck className="w-3 h-3 text-[#2563EB]" />
                            Seen
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Sent
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Left on Read nudge */}
            {state.leftOnReadActive && !isTyping && !isSessionEnded && (
              <div className="max-w-md mx-auto p-4 rounded-3xl hs-pill-amber text-center space-y-1">
                <p className="text-xs font-semibold text-[#92400E]">
                  {prospect.fullName} left your message on seen.
                </p>
                <p className="text-[11px] text-[#B45309]">
                  Try a calm, low-pressure follow-up or end the session for honest coaching.
                </p>
              </div>
            )}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-end gap-2.5 animate-fade-up">
                <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="xs" />
                <div className="px-4 py-3 rounded-3xl rounded-bl-md bg-white/75 backdrop-blur-xl border border-white/90 shadow-[0_8px_20px_rgba(30,41,59,0.05)] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] typing-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] typing-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5] typing-dot" />
                </div>
              </div>
            )}

            {/* Outcome banner */}
            {isSessionEnded && (
              <div className="max-w-md mx-auto p-6 rounded-2xl hs-liquid-panel text-center space-y-3 my-4">
                <p className="font-display text-base font-semibold text-[var(--hs-text-primary)]">
                  {state.outcome === 'booked' ? 'Appointment earned' : 'Conversation ended'}
                </p>
                <p className="text-xs text-[var(--hs-text-secondary)] leading-relaxed">
                  {state.outcome === 'booked'
                    ? `${prospect.fullName} agreed to book a call. Open your evaluation report to review what worked.`
                    : `${prospect.fullName} disengaged from the conversation. Review your breakdown to see where trust slipped.`}
                </p>
                <button
                  type="button"
                  onClick={onEndSession}
                  disabled={isEvaluating}
                  className="px-5 py-2.5 rounded-xl hs-btn-primary text-white text-xs font-semibold transition-all cursor-pointer"
                >
                  {isEvaluating ? 'Generating report...' : 'View evaluation report'}
                </button>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>
        </div>

        {/* Inline error */}
        {error && (
          <div className="mx-4 sm:mx-6 mb-2 px-4 py-2.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-200">
            <span className="truncate">{error}</span>
            <button type="button" onClick={onClearError} className="text-[#EF4444] hover:underline shrink-0 cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {/* Floating Liquid Glass Bottom Command Bar */}
        <form onSubmit={handleSubmit} className="px-4 sm:px-6 pb-4 pt-2 shrink-0">
          <div className="flex items-end gap-2.5 max-w-2xl mx-auto p-2 rounded-3xl hs-liquid-glass bg-white/55">
            <div className="flex-1 rounded-2xl hs-neu-inset focus-within:ring-2 focus-within:ring-[#2563EB]/20 transition-all px-4 py-2.5">
              <textarea
                ref={inputRef}
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSending || isEvaluating || isSessionEnded}
                placeholder={
                  isSessionEnded
                    ? 'Session finished — view your report'
                    : state.leftOnReadActive
                    ? 'Send a natural follow-up...'
                    : `Message @${prospect.handle}...`
                }
                aria-label={`Message ${prospect.fullName}`}
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none resize-none max-h-32 leading-relaxed"
              />
            </div>
            <button
              type="submit"
              disabled={!draft.trim() || isSending || isEvaluating || isSessionEnded}
              className="h-[44px] px-5 rounded-2xl hs-btn-primary disabled:opacity-45 disabled:cursor-not-allowed text-white flex items-center justify-center gap-1.5 text-sm font-semibold transition-all shrink-0 cursor-pointer"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </div>

      {/* Column 3 (Desktop lg+): Docked Live AI Coach HUD */}
      <div className="hidden lg:block w-[304px] shrink-0">
        <ProspectInsightPanel
          config={config}
          personality={personality}
          prospect={prospect}
          state={state}
          showEmotion={showEmotion}
          isEvaluating={isEvaluating}
          canEndSession={hasUserMessages}
          onToggleEmotion={onToggleEmotion}
          onEndSession={onEndSession}
          onRestartSession={onRestartSession}
        />
      </div>

      {/* Mobile Drawer */}
      {mobilePanelOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex justify-end bg-slate-900/15 backdrop-blur-md animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobilePanelOpen(false);
          }}
        >
          <div className="w-[88vw] max-w-sm h-full">
            <ProspectInsightPanel
              config={config}
              personality={personality}
              prospect={prospect}
              state={state}
              showEmotion={showEmotion}
              isEvaluating={isEvaluating}
              canEndSession={hasUserMessages}
              onToggleEmotion={onToggleEmotion}
              onEndSession={() => {
                setMobilePanelOpen(false);
                onEndSession();
              }}
              onRestartSession={() => {
                setMobilePanelOpen(false);
                onRestartSession();
              }}
              onCloseMobile={() => setMobilePanelOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

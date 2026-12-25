import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Info,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ChatMessage,
  ProspectProfile,
  RoleplayLiveState,
  SessionConfig,
} from '../types';
import { CLOSER_STAGES } from '../data/constants';
import { Avatar } from './Avatar';
import { ProspectInsightPanel } from './ProspectInsightPanel';

interface CloserSimulatorProps {
  config: SessionConfig;
  personality: string;
  prospect: ProspectProfile;
  messages: ChatMessage[];
  state: RoleplayLiveState;
  isSending: boolean;
  isTyping: boolean;
  isEvaluating: boolean;
  showEmotion: boolean;
  voiceReadout: boolean;
  error: string | null;
  onSendMessage: (text: string) => void;
  onToggleEmotion: () => void;
  onToggleVoiceReadout: () => void;
  onEndSession: () => void;
  onRestartSession: () => void;
  onExitToSetup: () => void;
  onClearError: () => void;
}

export const CloserSimulator: React.FC<CloserSimulatorProps> = ({
  config,
  personality,
  prospect,
  messages,
  state,
  isSending,
  isTyping,
  isEvaluating,
  showEmotion,
  voiceReadout,
  error,
  onSendMessage,
  onToggleEmotion,
  onToggleVoiceReadout,
  onEndSession,
  onRestartSession,
  onExitToSetup,
  onClearError,
}) => {
  const [draft, setDraft] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const isSessionEnded =
    state.outcome === 'closed_won' || state.outcome === 'lost' || state.outcome === 'ended_early';
  const hasUserMessages = messages.some((m) => m.sender === 'user');

  useEffect(() => {
    if (isSessionEnded) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isSessionEnded]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isTyping]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const toggleMic = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-GB';
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = draft.trim();
    if (!text || isSending || isEvaluating || isSessionEnded) return;
    setDraft('');
    onSendMessage(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const stageIdx = Math.max(
    0,
    CLOSER_STAGES.findIndex((s) => s.toLowerCase() === state.stage.toLowerCase())
  );

  return (
    <div className="h-[calc(100vh-64px)] flex relative overflow-hidden">
      {/* Main Consultation Call Stage */}
      <div className="flex-1 flex flex-col bg-transparent min-w-0">
        {/* Call Header */}
        <header className="h-14 px-4 sm:px-6 hs-liquid-glass rounded-none border-x-0 border-t-0 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExitToSetup}
              className="p-2 -ml-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-[#14161F] text-[var(--hs-text-muted)] hover:text-[var(--hs-text-primary)] transition-colors shrink-0 cursor-pointer"
              aria-label="Back to setup"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold text-[var(--hs-text-primary)] truncate">
                Discovery Call — {prospect.fullName}
              </p>
              <p className="text-[11px] text-[var(--hs-text-muted)] truncate tabular-nums font-mono">
                {config.industry} · £{config.offerPrice.toLocaleString('en-GB')} · {formatTimer(elapsedSec)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleVoiceReadout}
              title={voiceReadout ? 'Mute voice playback' : 'Speak prospect replies aloud (free browser voice)'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                voiceReadout
                  ? 'bg-[#6366F1]/18 text-[#4F46E5] dark:text-[#818CF8] border border-[#6366F1]/40 shadow-[0_0_18px_-10px_rgba(99,102,241,0.65)]'
                  : 'hs-glass hs-neu-control text-[var(--hs-text-secondary)] hover:text-[var(--hs-text-primary)]'
              }`}
            >
              {voiceReadout ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{voiceReadout ? 'Voice on' : 'Voice off'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePanelOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hs-glass hs-neu-control text-xs font-medium text-[var(--hs-text-primary)] whitespace-nowrap cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-[#6366F1] dark:text-[#818CF8]" />
              Coach
            </button>
            <button
              type="button"
              onClick={onEndSession}
              disabled={isEvaluating || !hasUserMessages}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#EF4444] to-[#DC2626] hover:from-[#F87171] hover:to-[#EF4444] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition-all whitespace-nowrap cursor-pointer shadow-[0_6px_18px_-8px_rgba(239,68,68,0.6)]"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">End call</span>
            </button>
          </div>
        </header>

        {/* Stage progress strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-white/40 backdrop-blur-xl border-b border-white/80 overflow-x-auto shrink-0">
          <div className="flex items-center gap-2 min-w-max font-mono">
            {CLOSER_STAGES.slice(0, 7).map((stage, i) => {
              const active = i === stageIdx;
              const done = i < stageIdx;
              return (
                <div key={stage} className="flex items-center gap-2">
                  <span
                    className={`text-[11px] whitespace-nowrap transition-colors ${
                      active
                        ? 'text-[#2563EB] font-semibold'
                        : done
                        ? 'text-[#059669]'
                        : 'text-[#64748B]'
                    }`}
                  >
                    {i + 1}. {stage}
                  </span>
                  {i < 6 && <span className="text-slate-300 text-[10px]">›</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Prospect Call Executive Card + Live Transcript */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Compact Executive Call Tile */}
          <div className="max-w-3xl mx-auto rounded-3xl hs-liquid-panel hs-module-hero-blue p-6 sm:p-7 flex flex-col sm:flex-row items-center gap-6">
            <div className="relative shrink-0">
              {isTyping && (
                <div className="absolute -inset-2 rounded-full border-2 border-[#2563EB]/60 animate-voice-ring" />
              )}
              <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="2xl" />
            </div>
            <div className="space-y-1.5 text-center sm:text-left min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#2563EB]">
                {isTyping ? 'Thinking and responding...' : 'On consultation call'}
              </p>
              <h2 className="font-display text-xl font-bold text-[var(--hs-text-primary)]">
                {prospect.fullName}
              </h2>
              <p className="text-sm text-[var(--hs-text-secondary)]">
                {prospect.occupation} — {prospect.location}
              </p>
              <p className="text-xs text-[var(--hs-text-muted)] leading-relaxed pt-1">
                {prospect.personalitySummary}
              </p>
            </div>
          </div>

          {/* Live Spoken Transcript */}
          <div className="max-w-3xl mx-auto space-y-4">
            {messages.map((msg) => {
              if (msg.isSystemNote) {
                return (
                  <div key={msg.id} className="text-center py-1">
                    <span className="font-mono text-[11px] text-[var(--hs-text-muted)]">{msg.text}</span>
                  </div>
                );
              }
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 animate-fade-up ${
                    isUser ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  {isUser ? (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#2563EB] to-[#4F46E5] flex items-center justify-center text-[11px] font-semibold text-white shrink-0 shadow-[0_6px_16px_-4px_rgba(37,99,235,0.45)]">
                      You
                    </div>
                  ) : (
                    <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="xs" />
                  )}
                  <div className={`max-w-[82%] space-y-1 ${isUser ? 'text-right' : 'text-left'}`}>
                    <p className="text-[10px] text-[#64748B] tabular-nums font-mono">
                      {isUser ? 'You (Closer)' : prospect.fullName} · {msg.timestamp}
                    </p>
                    <div
                      className={`inline-block text-left px-4 py-3 rounded-3xl text-[14px] leading-relaxed whitespace-pre-wrap backdrop-blur-xl ${
                        isUser
                          ? 'bg-gradient-to-br from-[#2563EB]/14 to-[#4F46E5]/14 border border-[#2563EB]/25 text-[#0F172A] shadow-[0_8px_22px_rgba(37,99,235,0.08),inset_0_1px_0_rgba(255,255,255,0.75)]'
                          : 'bg-white/75 border border-white/90 text-[#0F172A] shadow-[0_8px_24px_rgba(30,41,59,0.05),inset_0_1px_0_rgba(255,255,255,0.95)]'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-3 animate-fade-up">
                <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="xs" />
                <div className="px-4 py-3 rounded-3xl bg-white/75 backdrop-blur-xl border border-white/90 shadow-[0_8px_20px_rgba(30,41,59,0.05)] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] typing-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] typing-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5] typing-dot" />
                </div>
              </div>
            )}

            {isSessionEnded && (
              <div className="p-6 rounded-2xl hs-liquid-panel text-center space-y-3 my-4">
                <p className="font-display text-base font-semibold text-[var(--hs-text-primary)]">
                  {state.outcome === 'closed_won'
                    ? `Deal closed — £${config.offerPrice.toLocaleString('en-GB')}`
                    : 'Call finished'}
                </p>
                <p className="text-xs text-[var(--hs-text-secondary)] leading-relaxed max-w-md mx-auto">
                  {state.outcome === 'closed_won'
                    ? `${prospect.fullName} agreed to move forward with the programme. Inspect your full scorecard to see why your close landed.`
                    : `${prospect.fullName} ended the call without buying. Read the honest critique to strengthen your next consultation.`}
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
            <button onClick={onClearError} className="text-[#EF4444] hover:underline shrink-0 cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {/* Floating Liquid Glass Command Bar */}
        <form onSubmit={handleSubmit} className="px-4 sm:px-6 pb-4 pt-2 shrink-0">
          <div className="flex items-end gap-2.5 max-w-3xl mx-auto p-2 rounded-3xl hs-liquid-glass bg-white/55">
            {speechSupported && (
              <button
                type="button"
                onClick={toggleMic}
                disabled={isSending || isEvaluating || isSessionEnded}
                title={isListening ? 'Stop speaking' : 'Speak your reply (browser microphone)'}
                className={`h-11 w-11 rounded-full flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                  isListening
                    ? 'bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white shadow-[0_0_0_6px_rgba(37,99,235,0.18),0_8px_20px_rgba(37,99,235,0.4)] animate-pulse'
                    : 'hs-neu-control text-[#475569] hover:text-[#2563EB]'
                }`}
                aria-label={isListening ? 'Stop microphone' : 'Start microphone'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}
            <div className="flex-1 rounded-2xl hs-neu-inset focus-within:ring-2 focus-within:ring-[#2563EB]/20 transition-all px-4 py-2.5">
              <textarea
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSending || isEvaluating || isSessionEnded}
                placeholder={
                  isSessionEnded
                    ? 'Call finished — open your scorecard'
                    : isListening
                    ? 'Listening to your response...'
                    : `Speak or type your response to ${prospect.fullName}...`
                }
                className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none resize-none max-h-32 leading-relaxed"
              />
            </div>
            <button
              type="submit"
              disabled={!draft.trim() || isSending || isEvaluating || isSessionEnded}
              className="h-11 px-5 rounded-2xl hs-btn-primary disabled:opacity-45 disabled:cursor-not-allowed text-white flex items-center justify-center gap-1.5 text-sm font-semibold transition-all shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Speak</span>
            </button>
          </div>
        </form>
      </div>

      {/* Desktop Live Coach HUD */}
      <div className="hidden lg:block w-80 xl:w-[336px] shrink-0">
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
          <div className="w-[86vw] max-w-sm h-full">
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

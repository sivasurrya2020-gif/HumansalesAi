import React from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import { ProspectProfile, RoleplayLiveState, SessionConfig } from '../types';
import { CLOSER_STAGES, DM_STAGES, EMOTION_COLORS } from '../data/constants';
import { Avatar } from './Avatar';

interface ProspectInsightPanelProps {
  config: SessionConfig;
  personality: string;
  prospect: ProspectProfile;
  state: RoleplayLiveState;
  showEmotion: boolean;
  isEvaluating: boolean;
  canEndSession: boolean;
  onToggleEmotion: () => void;
  onEndSession: () => void;
  onRestartSession: () => void;
  onCloseMobile?: () => void;
}

export const ProspectInsightPanel: React.FC<ProspectInsightPanelProps> = ({
  config,
  personality,
  prospect,
  state,
  showEmotion,
  isEvaluating,
  canEndSession,
  onToggleEmotion,
  onEndSession,
  onRestartSession,
  onCloseMobile,
}) => {
  const isDM = config.mode === 'dm_setter';
  const stages = isDM ? DM_STAGES : CLOSER_STAGES;
  const currentStageIdx = Math.max(
    0,
    stages.findIndex((s) => s.toLowerCase() === state.stage.toLowerCase())
  );
  const emotionStyle = EMOTION_COLORS[state.emotion] || EMOTION_COLORS.Curious;

  const coachingCue =
    state.leftOnReadActive
      ? 'Pause the pitch. Ask a brief, low-pressure question that restores safety.'
      : state.trustScore < 40
      ? 'Slow down and validate their point before asking another qualifying question.'
      : state.interestScore >= 65 && state.trustScore >= 60
      ? 'Trust and interest are high — consider inviting them to a clear next step.'
      : 'Stay curious. Uncover the concrete cost of doing nothing before offering a call.';

  return (
    <aside className="h-full flex flex-col bg-white/45 backdrop-blur-2xl backdrop-saturate-150 border-l border-white/85 shadow-[inset_1px_0_0_rgba(255,255,255,0.9)] overflow-y-auto">
      {/* Docked Live Coach HUD Header */}
      <div className="px-4 py-3.5 border-b border-white/80 flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#0F172A]">
            Live AI Coach
          </h2>
          <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums font-mono">
            Turn {state.turnCount} · {config.difficulty}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleEmotion}
            title={showEmotion ? 'Hide live emotion meter for harder realism' : 'Show live emotion meter'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full hs-neu-control text-[11px] font-medium text-[#475569] hover:text-[#2563EB] transition-all whitespace-nowrap cursor-pointer"
          >
            {showEmotion ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {showEmotion ? 'Hide cues' : 'Show cues'}
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 rounded-full hs-neu-control text-[#475569] hover:text-[#0F172A] xl:hidden cursor-pointer"
              aria-label="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable HUD Body */}
      <div className="flex-1 p-4 space-y-5">
        {/* Compact Profile summary for non-xl screens where left column is hidden */}
        <div className="xl:hidden space-y-2.5 pb-4 border-b border-white/80">
          <div className="flex items-center gap-3">
            <Avatar src={prospect.avatarUrl} name={prospect.fullName} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F172A] truncate">{prospect.fullName}</p>
              <p className="text-xs text-[#475569] truncate">
                {prospect.occupation} — {prospect.location}
              </p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[#475569]">
            {isDM ? prospect.bio : prospect.preCallNotes}
          </p>
          <p className="text-[11px] text-[#64748B]">
            Archetype: <span className="text-[#0F172A] font-medium">{personality}</span>
          </p>
        </div>

        {/* Live Emotion & Trust Engine */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-semibold text-[#0F172A]">Emotion &amp; Trust</h3>
            {showEmotion && (
              <span
                className={`font-mono text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${emotionStyle.bg} ${emotionStyle.text} ${emotionStyle.border}`}
              >
                {state.emotion}
              </span>
            )}
          </div>

          {showEmotion ? (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#475569]">Trust level</span>
                  <span className="font-mono tabular-nums text-[#059669] font-semibold">
                    {state.trustScore}/100
                  </span>
                </div>
                <div className="h-2 rounded-full hs-neu-inset overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#059669] to-[#10B981] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ width: `${state.trustScore}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#475569]">Buying interest</span>
                  <span className="font-mono tabular-nums text-[#2563EB] font-semibold">
                    {state.interestScore}/100
                  </span>
                </div>
                <div className="h-2 rounded-full hs-neu-inset overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#4F46E5] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ width: `${state.interestScore}%` }}
                  />
                </div>
              </div>

              {state.privateThought && (
                <div className="p-3.5 rounded-2xl bg-white/65 border border-white/85 shadow-[0_6px_18px_rgba(30,41,59,0.04)] space-y-1">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                    Inner thought
                  </p>
                  <p className="text-xs italic leading-relaxed text-[#0F172A]">
                    &ldquo;{state.privateThought}&rdquo;
                  </p>
                </div>
              )}

              <div className="p-3.5 rounded-2xl hs-pill-amber space-y-1">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#B45309]">
                  Coaching cue
                </p>
                <p className="text-xs leading-relaxed text-[#0F172A]">
                  {coachingCue}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#475569] leading-relaxed">
              Live emotion cues are hidden for realistic practice. Read their wording, tone, and reply length just like a real conversation.
            </p>
          )}
        </div>

        {/* Conversation Stage */}
        <div className="pt-4 border-t border-white/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-semibold text-[#0F172A]">
              {isDM ? 'DM stage' : 'Call stage'}
            </h3>
            <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
              {currentStageIdx + 1}/{stages.length}
            </span>
          </div>
          <div className="space-y-1">
            {stages.map((stage, idx) => {
              const isPast = idx < currentStageIdx;
              const isCurrent = idx === currentStageIdx;
              return (
                <div
                  key={stage}
                  className={`flex items-center gap-2 text-xs py-1 ${
                    isCurrent
                      ? 'text-[#0F172A] font-semibold'
                      : isPast
                      ? 'text-[#475569]'
                      : 'text-[#64748B]/75'
                  }`}
                >
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isPast
                        ? 'text-[#059669]'
                        : isCurrent
                        ? 'text-[#2563EB]'
                        : 'text-slate-300'
                    }`}
                  />
                  <span className="truncate">{stage}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Discovered Facts */}
        <div className="pt-4 border-t border-white/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-semibold text-[#0F172A]">Uncovered clues</h3>
            <span className="font-mono tabular-nums text-[11px] text-[#64748B]">
              {state.revealedFacts.length}
            </span>
          </div>
          {state.revealedFacts.length === 0 ? (
            <p className="text-xs text-[#475569] leading-relaxed">
              Hidden goals, pains, and objections appear here as you earn them through good discovery questions.
            </p>
          ) : (
            <ul className="space-y-2">
              {state.revealedFacts.map((fact, idx) => (
                <li
                  key={idx}
                  className="text-xs text-[#0F172A] leading-relaxed pb-2 border-b border-white/75 last:border-b-0 last:pb-0"
                >
                  {fact}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Objective (visible on non-xl) */}
        <div className="xl:hidden pt-4 border-t border-white/80 space-y-1.5">
          <h3 className="font-display text-xs font-semibold text-[#0F172A]">Your goal</h3>
          <p className="text-xs text-[#475569] leading-relaxed">{config.objective}</p>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-white/80 space-y-2.5 shrink-0 bg-white/55 backdrop-blur-xl">
        <button
          type="button"
          onClick={onEndSession}
          disabled={isEvaluating || !canEndSession}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl hs-btn-primary disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-all cursor-pointer"
        >
          {isEvaluating ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Evaluating performance...
            </>
          ) : (
            <>
              <Square className="w-3.5 h-3.5" />
              End &amp; Score Session
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onRestartSession}
          disabled={isEvaluating}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl hs-neu-control text-[#475569] hover:text-[#0F172A] text-xs font-medium transition-all cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restart Session
        </button>
      </div>
    </aside>
  );
};

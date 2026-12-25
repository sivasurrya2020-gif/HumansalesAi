import React, { useMemo, useState } from 'react';
import { FileSearch, Info, MessageSquareText, Quote } from 'lucide-react';
import { SavedSession } from '../../types';
import {
  analyzeConversationPatterns,
  AnalyzableTurn,
  parseRawTranscript,
} from '../../utils/patternRecognition';
import { GlassButton, GlassCard } from '../ui';

interface PatternRecognitionTabProps {
  sessions: SavedSession[];
  onAnalysisRun: () => void;
}

export const PatternRecognitionTab: React.FC<PatternRecognitionTabProps> = ({
  sessions,
  onAnalysisRun,
}) => {
  const [sourceMode, setSourceMode] = useState<'session' | 'paste'>(
    sessions.length > 0 ? 'session' : 'paste'
  );
  const [selectedSessionId, setSelectedSessionId] = useState<string>(sessions[0]?.id || '');
  const [rawText, setRawText] = useState('');
  const [hasAnalyzedCustom, setHasAnalyzedCustom] = useState(false);

  const selectedSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) || sessions[0] || null,
    [sessions, selectedSessionId]
  );

  const turns: AnalyzableTurn[] = useMemo(() => {
    if (sourceMode === 'session' && selectedSession) {
      return selectedSession.messages
        .filter((m) => !m.isSystemNote && m.text.trim().length > 0)
        .map((m, idx) => ({
          turn: idx + 1,
          speaker: m.sender === 'user' ? 'Rep' : 'Buyer',
          text: m.text,
        }));
    }
    if (sourceMode === 'paste' && hasAnalyzedCustom) {
      return parseRawTranscript(rawText);
    }
    return [];
  }, [sourceMode, selectedSession, hasAnalyzedCustom, rawText]);

  const findings = useMemo(() => analyzeConversationPatterns(turns), [turns]);

  return (
    <div className="space-y-6">
      {/* Epistemic Guardrail Banner */}
      <GlassCard className="p-4 sm:p-5 bg-[#EFF6FF]/70 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
        <div className="text-xs text-[#1E3A8A] leading-relaxed space-y-1">
          <p className="font-semibold">Evidence-only pattern recognition</p>
          <p>
            Findings highlight observable phrasing inside real conversation transcripts. They never
            claim to read minds, know a buyer’s emotions with certainty, or label anyone dishonest
            from a single remark or pause. Every pattern includes an alternative neutral explanation.
          </p>
        </div>
      </GlassCard>

      {/* Source Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-full hs-neu-inset">
          <button
            type="button"
            onClick={() => setSourceMode('session')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              sourceMode === 'session'
                ? 'bg-white text-[#2563EB] shadow-sm'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Saved conversations ({sessions.length})
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('paste')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              sourceMode === 'paste'
                ? 'bg-white text-[#2563EB] shadow-sm'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Paste transcript
          </button>
        </div>
      </div>

      {sourceMode === 'session' ? (
        sessions.length === 0 ? (
          <GlassCard className="p-8 text-center space-y-2">
            <MessageSquareText className="w-6 h-6 text-[#64748B] mx-auto" />
            <p className="text-sm font-semibold text-[#0F172A]">No saved conversations yet</p>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Complete any DM Setter, Closer, Live Voice, or Buyer Psychology session — or switch to
              &ldquo;Paste transcript&rdquo; above to inspect real conversation text immediately.
            </p>
          </GlassCard>
        ) : (
          <GlassCard className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="pattern-session-select" className="text-xs font-semibold text-[#0F172A]">
                Select a real saved conversation
              </label>
              <span className="text-xs text-[#64748B] font-mono tabular-nums">
                {turns.length} message turns analyzed
              </span>
            </div>
            <select
              id="pattern-session-select"
              value={selectedSession?.id || ''}
              onChange={(e) => {
                setSelectedSessionId(e.target.value);
                onAnalysisRun();
              }}
              className="w-full px-3.5 py-2.5 rounded-2xl hs-neu-inset text-xs sm:text-sm text-[#0F172A]"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.prospect?.fullName || s.personality} · {s.mode.replace(/_/g, ' ')} ·{' '}
                  {(s.createdAt || '').slice(0, 10)} · {s.messages.length} turns
                </option>
              ))}
            </select>
          </GlassCard>
        )
      ) : (
        <GlassCard className="p-5 space-y-3">
          <label htmlFor="pattern-raw-text" className="text-xs font-semibold text-[#0F172A]">
            Paste a real or simulated transcript (one line per turn, e.g. &ldquo;Buyer: ...&rdquo; / &ldquo;Rep: ...&rdquo;)
          </label>
          <textarea
            id="pattern-raw-text"
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              setHasAnalyzedCustom(false);
            }}
            rows={6}
            placeholder={`Buyer: We are just exploring options right now, maybe next quarter.\nRep: Great, let me share our full feature list.\nBuyer: What does onboarding actually require from my team?\nRep: We have a really modern dashboard with great analytics.\nBuyer: Honestly we got burned last year and I am worried about the price.`}
            className="w-full p-3.5 rounded-2xl hs-neu-inset text-xs sm:text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
          />
          <div className="flex justify-end">
            <GlassButton
              variant="primary"
              size="sm"
              disabled={!rawText.trim()}
              onClick={() => {
                setHasAnalyzedCustom(true);
                onAnalysisRun();
              }}
            >
              <FileSearch className="w-3.5 h-3.5" /> Analyze transcript
            </GlassButton>
          </div>
        </GlassCard>
      )}

      {/* Results */}
      {turns.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-[#0F172A]">
              Observable patterns ({findings.length})
            </h3>
            <span className="text-xs text-[#64748B]">
              11 pattern categories checked against verbatim turns
            </span>
          </div>

          {findings.length === 0 ? (
            <GlassCard className="p-6 text-xs sm:text-sm text-[#475569]">
              No recurring objections, delays, unanswered questions, or discovery gaps matched
              explicit phrasing in these {turns.length} turns.
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {findings.map((f) => (
                <GlassCard key={f.id} className="p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-[#0F172A]">{f.category}</h4>
                    <span
                      className={`text-[11px] font-semibold ${
                        f.signalStrength === 'Recurring' ? 'text-[#B45309]' : 'text-[#2563EB]'
                      }`}
                    >
                      {f.signalStrength}
                    </span>
                  </div>

                  {/* Verbatim conversation evidence */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#64748B] flex items-center gap-1">
                      <Quote className="w-3 h-3" /> Exact conversation evidence
                    </p>
                    {f.evidence.map((ev, i) => (
                      <blockquote
                        key={i}
                        className="p-2.5 rounded-xl bg-white/75 border border-white/90 text-xs text-[#0F172A] leading-relaxed"
                      >
                        <span className="font-mono text-[10px] text-[#64748B] mr-1.5">
                          T{ev.turn} · {ev.speaker}:
                        </span>
                        &ldquo;{ev.quote}&rdquo;
                      </blockquote>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-white/60 border border-white/85 space-y-0.5">
                      <p className="font-semibold text-[#0F172A]">Possible interpretation</p>
                      <p className="text-[#475569] leading-relaxed">{f.possibleInterpretation}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/60 border border-white/85 space-y-0.5">
                      <p className="font-semibold text-[#0F172A]">Alternative explanation</p>
                      <p className="text-[#475569] leading-relaxed">{f.alternativeExplanation}</p>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-white/80 text-xs">
                    <p className="font-semibold text-[#2563EB]">Recommended follow-up question</p>
                    <p className="text-[#0F172A] mt-0.5 leading-relaxed">
                      &ldquo;{f.recommendedQuestion}&rdquo;
                    </p>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

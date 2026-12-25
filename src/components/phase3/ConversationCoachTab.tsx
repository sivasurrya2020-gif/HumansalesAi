import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Info,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  RotateCcw,
  Send,
  Volume2,
} from 'lucide-react';
import { CONVERSATION_SCENARIOS } from '../../data/englishPracticeData';
import {
  EnglishLevel,
  EnglishTrack,
  Phase3SessionRecord,
  SpeechCoachReview,
  SpeechTurn,
} from '../../types/phase3English';
import { SessionConfig } from '../../types';
import {
  requestPhase3SpeechReview,
  sendPhase3ConversationTurn,
} from '../../utils/api';
import {
  calculateWordsPerMinute,
  countFillerWords,
  isSpeechRecognitionSupported,
  speakTrackText,
} from '../../utils/speechHelpers';
import { GlassButton, GlassCard } from '../ui';

interface ConversationCoachTabProps {
  track: EnglishTrack;
  level: EnglishLevel;
  onStartLiveVoice: (config: SessionConfig) => void;
  onRecordSession: (record: Phase3SessionRecord) => void;
}

export const ConversationCoachTab: React.FC<ConversationCoachTabProps> = ({
  track,
  level,
  onStartLiveVoice,
  onRecordSession,
}) => {
  const [scenarioId, setScenarioId] = useState(CONVERSATION_SCENARIOS[0].id);
  const [coachMode, setCoachMode] = useState<'live' | 'review'>('live');
  const scenario =
    CONVERSATION_SCENARIOS.find((s) => s.id === scenarioId) || CONVERSATION_SCENARIOS[0];
  const partner = track === 'american' ? scenario.americanPartner : scenario.britishPartner;
  const opening = track === 'american' ? scenario.americanOpening : scenario.britishOpening;

  const makeInitial = (): SpeechTurn => ({
    id: `init-${scenario.id}-${track}`,
    sender: 'partner',
    text: opening,
    timestamp: new Date().toISOString(),
  });

  const [turns, setTurns] = useState<SpeechTurn[]>(() => [makeInitial()]);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [totalSpokenSec, setTotalSpokenSec] = useState(0);
  const [sending, setSending] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [confidence, setConfidence] = useState(3);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<SpeechCoachReview | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const recRef = useRef<any>(null);

  useEffect(() => {
    stopMic();
    setTurns([makeInitial()]);
    setInput('');
    setTotalSpokenSec(0);
    setReview(null);
    setError(null);
  }, [scenarioId, track]);

  const stopMic = () => {
    try {
      recRef.current?.stop?.();
    } catch {
      // ignore
    }
    recRef.current = null;
    if (startTimeRef.current) {
      const secs = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      setTotalSpokenSec((p) => p + secs);
      startTimeRef.current = null;
    }
    setListening(false);
  };

  const toggleMic = () => {
    if (listening) {
      stopMic();
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setError(
        'Live transcription requires browser SpeechRecognition (Chrome or Edge). Type below or launch a Live Voice Call instead.'
      );
      return;
    }
    setError(null);
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = track === 'american' ? 'en-US' : 'en-GB';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onstart = () => {
      startTimeRef.current = Date.now();
      setListening(true);
    };
    rec.onresult = (ev: any) => {
      let added = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) {
          added += `${ev.results[i][0]?.transcript || ''} `;
        }
      }
      if (added.trim()) setInput((p) => `${p}${p ? ' ' : ''}${added.trim()}`);
    };
    rec.onerror = (ev: any) => {
      stopMic();
      setError(
        ev?.error === 'not-allowed'
          ? 'Microphone access was denied. Enable mic permission in your browser to dictate.'
          : 'Transcription stopped unexpectedly.'
      );
    };
    rec.onend = () => stopMic();
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setError('Could not start microphone transcription.');
      setListening(false);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    stopMic();

    const userTurn: SpeechTurn = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    setTurns((prev) => [...prev, userTurn]);
    setInput('');
    setSending(true);
    setError(null);

    try {
      const reply = await sendPhase3ConversationTurn({
        track,
        level,
        scenario,
        history: turns,
        userMessage: trimmed,
        liveCoachEnabled: coachMode === 'live',
      });
      setTurns((prev) => [
        ...prev,
        {
          id: `p-${Date.now()}`,
          sender: 'partner',
          text: reply.reply,
          timestamp: new Date().toISOString(),
          liveCoachTip: reply.liveCoachTip || undefined,
        },
      ]);
      speakTrackText(reply.reply, track, 0.96);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue conversation right now.');
    } finally {
      setSending(false);
    }
  };

  const userTranscript = turns
    .filter((t) => t.sender === 'user')
    .map((t) => t.text)
    .join(' ');
  const userTurnCount = turns.filter((t) => t.sender === 'user').length;
  const fillerStats = countFillerWords(userTranscript);
  const measuredWpm = calculateWordsPerMinute(userTranscript, totalSpokenSec);

  const handleFullReview = async () => {
    if (!userTranscript.trim() || reviewing) return;
    setReviewing(true);
    setError(null);
    try {
      const fillerSummary =
        fillerStats.breakdown.length > 0
          ? fillerStats.breakdown.map((b) => `${b.label} (${b.count})`).join(', ')
          : 'none detected';
      const result = await requestPhase3SpeechReview({
        track,
        level,
        contextTitle: `${scenario.contextType}: ${scenario.title}`,
        transcript: userTranscript,
        wpm: measuredWpm,
        fillerTotal: fillerStats.total,
        fillerSummary,
      });
      setReview(result);
      onRecordSession({
        id: `p3-conv-${Date.now()}`,
        track,
        level,
        kind: 'conversation',
        title: scenario.title,
        overallScore: Math.round(result.overallScore),
        grammarScore: Math.round(result.grammarScore),
        vocabularyScore: Math.round(result.vocabularyScore),
        fluencyScore: Math.round(result.fluencyScore),
        clarityScore: Math.round(result.clarityScore),
        confidenceRating: confidence,
        fillerCount: fillerStats.total,
        wpm: measuredWpm,
        completedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate review right now.');
    } finally {
      setReviewing(false);
    }
  };

  const launchGeminiLive = () => {
    onStartLiveVoice({
      mode: 'english',
      industry: scenario.contextType,
      market: track === 'american' ? 'US' : 'UK',
      currency: track === 'american' ? 'USD' : 'GBP',
      offerPrice: 0,
      personality: 'Friendly prospect',
      difficulty: level <= 2 ? 'Beginner' : level <= 4 ? 'Intermediate' : 'Advanced',
      scenario: `${scenario.title}: ${scenario.setting}`,
      objective: scenario.goal,
      gender: 'any',
      ageRange: 'any',
      accent: track,
      voicePersonality: 'Friendly',
      objectionType: 'Natural mix',
      drillFocus: 'english_tutor',
    });
  };

  return (
    <div className="space-y-5">
      <GlassCard className="p-4 bg-[#EFF6FF]/70 border-[#BFDBFE]/80 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
        <p className="text-xs text-[#1E3A8A] leading-relaxed">
          <span className="font-semibold">Voice &amp; pronunciation capability note:</span> Live
          transcription uses your browser&apos;s Web Speech API, audio playback uses browser{' '}
          <code>speechSynthesis</code>, and real-time voice calls connect to your existing Gemini
          Live integration. Phoneme-level acoustic pronunciation grading requires a dedicated
          external speech-assessment API (e.g., Azure AI Speech or SpeechAce), so pronunciation
          feedback here covers word stress, rhythm, and phrasing from your transcript rather than
          claiming acoustic phoneme scoring.
        </p>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <GlassCard className="p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] px-1">
            8 Conversation Scenarios
          </p>
          <div className="space-y-1.5">
            {CONVERSATION_SCENARIOS.map((sc) => {
              const selected = sc.id === scenarioId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScenarioId(sc.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-0.5 ${
                    selected
                      ? 'bg-[#EFF6FF] border-[#93C5FD]'
                      : 'bg-white/65 border-slate-200/75 hover:bg-white'
                  }`}
                >
                  <p className="text-[11px] font-semibold text-[#2563EB]">
                    {sc.contextType} · Rec. L{sc.recommendedLevel}
                  </p>
                  <p className="text-xs font-bold text-[#0F172A]">{sc.title}</p>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-200/75 space-y-2">
            <p className="text-[11px] font-semibold text-[#475569]">Coach feedback mode</p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setCoachMode('live')}
                className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  coachMode === 'live'
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white/75 text-[#475569] border-slate-200'
                }`}
              >
                Live Coach
              </button>
              <button
                type="button"
                onClick={() => setCoachMode('review')}
                className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  coachMode === 'review'
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white/75 text-[#475569] border-slate-200'
                }`}
              >
                Full Review
              </button>
            </div>

            <GlassButton
              type="button"
              variant="glass"
              onClick={launchGeminiLive}
              className="w-full justify-center"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Start Live Voice Call</span>
            </GlassButton>
          </div>
        </GlassCard>

        <div className="lg:col-span-2 space-y-5">
          <GlassCard className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-200/75 pb-3">
              <div>
                <p className="text-xs font-semibold text-[#2563EB]">
                  {track === 'american' ? 'American English' : 'British English'} · Level {level} ·{' '}
                  {scenario.contextType}
                </p>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">{partner.name}</h3>
                <p className="text-xs text-[#64748B]">
                  {partner.role} — {scenario.setting}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs shrink-0">
                <div>
                  <p className="text-[#64748B]">Fillers</p>
                  <p className="font-mono font-bold tabular-nums text-[#0F172A]">
                    {fillerStats.total}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Pace</p>
                  <p className="font-mono font-bold tabular-nums text-[#0F172A]">
                    {measuredWpm === null ? '—' : `${measuredWpm} wpm`}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
              {turns.map((t) => (
                <div key={t.id} className="space-y-1.5">
                  <div className={`flex ${t.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        t.sender === 'user'
                          ? 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white'
                          : 'bg-white/85 border border-slate-200/80 text-[#0F172A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1">
                        <span
                          className={`text-[11px] font-semibold ${
                            t.sender === 'user' ? 'text-blue-100' : 'text-[#64748B]'
                          }`}
                        >
                          {t.sender === 'user' ? 'You' : partner.name}
                        </span>
                        {t.sender === 'partner' ? (
                          <button
                            type="button"
                            onClick={() => speakTrackText(t.text, track, 0.96)}
                            aria-label="Replay audio"
                            className="text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>
                      <p>{t.text}</p>
                    </div>
                  </div>
                  {coachMode === 'live' && t.liveCoachTip ? (
                    <div className="flex justify-start pl-2">
                      <p className="text-[11px] text-[#4338CA] bg-[#EEF2FF] border border-[#C7D2FE] rounded-lg px-3 py-1">
                        <span className="font-semibold">Live Coach:</span> {t.liveCoachTip}
                      </p>
                    </div>
                  ) : null}
                </div>
              ))}
              {sending ? (
                <div className="text-xs text-[#64748B] flex items-center gap-2 pl-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {partner.name} is replying...
                </div>
              ) : null}
            </div>

            {error ? (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {error}
              </p>
            ) : null}

            <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2">
              <GlassButton
                type="button"
                variant={listening ? 'danger' : 'glass'}
                onClick={toggleMic}
                className="shrink-0"
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{listening ? 'Stop' : 'Speak'}</span>
              </GlassButton>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Speak with mic or type naturally..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-white/85 border border-slate-200/90 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
              />
              <GlassButton type="submit" disabled={!input.trim() || sending} className="shrink-0">
                <Send className="w-4 h-4" />
                <span>Send</span>
              </GlassButton>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    stopMic();
                    setTurns([makeInitial()]);
                    setInput('');
                    setTotalSpokenSec(0);
                    setReview(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restart
                </button>
                <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <span>Confidence:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setConfidence(n)}
                      className={`w-5 h-5 rounded font-mono text-[11px] font-bold border cursor-pointer ${
                        confidence === n
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white text-[#475569] border-slate-200'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <GlassButton
                type="button"
                variant="glass"
                disabled={userTurnCount < 1 || reviewing}
                onClick={handleFullReview}
              >
                {reviewing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Award className="w-4 h-4" />
                )}
                <span>{reviewing ? 'Reviewing...' : 'Full Review'}</span>
              </GlassButton>
            </div>
          </GlassCard>

          {review ? (
            <GlassCard className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-slate-200/75 pb-3">
                <div>
                  <p className="text-xs text-[#64748B]">Full Conversation Review</p>
                  <h4 className="font-display text-lg font-bold text-[#0F172A]">
                    Communication Feedback
                  </h4>
                </div>
                <span className="font-mono text-2xl font-bold tabular-nums text-[#2563EB]">
                  {Math.round(review.overallScore)}/100
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { label: 'Grammar', val: review.grammarScore },
                  { label: 'Vocabulary', val: review.vocabularyScore },
                  { label: 'Clarity', val: review.clarityScore },
                  { label: 'Fluency', val: review.fluencyScore },
                  { label: 'Naturalness', val: review.naturalnessScore },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl border border-slate-200/80 bg-white/75 p-3 text-center"
                  >
                    <p className="text-[11px] text-[#64748B]">{m.label}</p>
                    <p className="font-mono text-lg font-bold tabular-nums text-[#0F172A]">
                      {Math.round(m.val)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200/80 bg-white/75 p-3.5 space-y-1">
                  <p className="font-semibold text-[#0F172A]">Speaking pace &amp; fillers</p>
                  <p className="text-[#475569]">{review.paceFeedback}</p>
                  <p className="text-[#475569]">{review.fillerSummary}</p>
                </div>
                <div className="rounded-xl border border-[#BFDBFE]/80 bg-[#EFF6FF]/65 p-3.5 space-y-1">
                  <p className="font-semibold text-[#1E3A8A]">Word stress &amp; rhythm</p>
                  <p className="text-[#334155]">{review.pronunciationGuidance}</p>
                </div>
              </div>

              {review.grammarFeedback.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#0F172A]">Grammar feedback</p>
                  {review.grammarFeedback.map((g, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-200/75 bg-white/75 p-3 text-xs space-y-0.5"
                    >
                      <p className="text-[#64748B]">&ldquo;{g.original}&rdquo;</p>
                      <p className="font-semibold text-emerald-700">&ldquo;{g.improved}&rdquo;</p>
                      <p className="text-[#475569]">{g.reason}</p>
                    </div>
                  ))}
                </div>
              ) : null}

              {review.vocabularySuggestions.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#0F172A]">Vocabulary upgrades</p>
                  {review.vocabularySuggestions.map((v, i) => (
                    <p key={i} className="text-xs text-[#334155]">
                      <span className="font-semibold">&ldquo;{v.used}&rdquo;</span> →{' '}
                      <span className="font-semibold text-[#2563EB]">
                        &ldquo;{v.upgrade}&rdquo;
                      </span>{' '}
                      — {v.why}
                    </p>
                  ))}
                </div>
              ) : null}

              <p className="text-xs text-[#64748B] italic border-t border-slate-200/70 pt-2.5">
                {review.disclaimer}
              </p>
            </GlassCard>
          ) : null}
        </div>
      </div>
    </div>
  );
};

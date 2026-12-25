import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  UserCheck,
  Volume2,
} from 'lucide-react';
import {
  INTERVIEW_CURRICULUM,
  INTERVIEW_ROLE_TRACKS,
  INTERVIEW_ROUND_TYPES,
} from '../../data/phase5Data';
import {
  InterviewDifficulty,
  InterviewEvaluationReport,
  InterviewRoleTrack,
  InterviewRoundType,
  InterviewTurn,
  Phase5InterviewsProgress,
} from '../../types/phase5';
import { evaluatePhase5Interview, sendPhase5InterviewTurn } from '../../utils/api';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakTrackText,
} from '../../utils/speechHelpers';
import { GlassButton, GlassCard } from '../ui';

interface ExpertInterviewAcademyViewProps {
  progress: Phase5InterviewsProgress;
  onSaveProgress: (next: Phase5InterviewsProgress) => void;
}

function nowHHMM(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export const ExpertInterviewAcademyView: React.FC<ExpertInterviewAcademyViewProps> = ({
  progress,
  onSaveProgress,
}) => {
  const [tab, setTab] = useState<'live' | 'curriculum' | 'history'>('live');
  const [roleTrack, setRoleTrack] = useState<InterviewRoleTrack>('DM Setter');
  const [roundType, setRoundType] = useState<InterviewRoundType>('Hiring Manager Interview');
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('Intermediate');
  const [accent, setAccent] = useState<'british' | 'american'>('british');
  const [focusTopicId, setFocusTopicId] = useState<string>('');

  const [active, setActive] = useState(false);
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [micActive, setMicActive] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [report, setReport] = useState<InterviewEvaluationReport | null>(null);
  const [startedAtMs, setStartedAtMs] = useState<number>(0);

  const recRef = useRef<any>(null);

  const focusTopic = useMemo(
    () => INTERVIEW_CURRICULUM.find((t) => t.id === focusTopicId) || null,
    [focusTopicId]
  );

  const stopMic = () => {
    try {
      recRef.current?.stop?.();
    } catch {
      // ignore
    }
    recRef.current = null;
    setMicActive(false);
  };

  useEffect(() => {
    return () => {
      stopMic();
      if (isSpeechSynthesisSupported()) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const startInterview = (topicOverride?: string) => {
    stopMic();
    setError(null);
    setNotice(null);
    setReport(null);
    const chosenTopic = topicOverride
      ? INTERVIEW_CURRICULUM.find((t) => t.id === topicOverride) || null
      : focusTopic;
    const opener = chosenTopic
      ? chosenTopic.practiceQuestion
      : `Welcome in — thanks for making time for this ${roundType.toLowerCase()} for the ${roleTrack} role. To start, tell me a bit about your background and what drew you specifically to sales.`;

    setTurns([
      {
        id: `int-open-${Date.now()}`,
        sender: 'interviewer',
        text: opener,
        timestamp: nowHHMM(),
      },
    ]);
    setStartedAtMs(Date.now());
    setActive(true);
    setTab('live');
    if (isSpeechSynthesisSupported()) {
      speakTrackText(opener, accent, 0.96);
    }
  };

  const toggleMic = () => {
    if (micActive) {
      stopMic();
      return;
    }
    setNotice(null);
    if (!isSpeechRecognitionSupported()) {
      setNotice('Voice dictation requires Chrome/Edge Web Speech API. You can type your answer below.');
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = accent === 'american' ? 'en-US' : 'en-GB';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onstart = () => {
      if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
      setMicActive(true);
    };
    rec.onresult = (ev: any) => {
      let chunk = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) chunk += `${ev.results[i][0]?.transcript || ''} `;
      }
      if (chunk.trim()) {
        setDraft((prev) => `${prev}${prev ? ' ' : ''}${chunk.trim()}`);
      }
    };
    rec.onerror = () => {
      stopMic();
      setNotice('Microphone stopped or permission denied. You can continue typing.');
    };
    rec.onend = () => setMicActive(false);
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setNotice('Could not start microphone.');
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    stopMic();
    const userTurn: InterviewTurn = {
      id: `cand-${Date.now()}`,
      sender: 'candidate',
      text,
      timestamp: nowHHMM(),
    };
    setTurns((prev) => [...prev, userTurn]);
    setDraft('');
    setSending(true);
    setError(null);
    try {
      const res = await sendPhase5InterviewTurn({
        roleTrack,
        roundType,
        difficulty,
        accent,
        history: turns,
        userMessage: text,
        focusTopic: focusTopic?.title,
      });
      setTurns((prev) => [
        ...prev,
        {
          id: `int-${Date.now()}`,
          sender: 'interviewer',
          text: res.reply,
          timestamp: nowHHMM(),
          coachNote: res.coachNote,
        },
      ]);
      if (isSpeechSynthesisSupported()) {
        speakTrackText(res.reply, accent, 0.96);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI interviewer.');
    } finally {
      setSending(false);
    }
  };

  const handleEndAndScore = async () => {
    stopMic();
    if (turns.filter((t) => t.sender === 'candidate').length === 0) return;
    setEvaluating(true);
    setError(null);
    try {
      const res = await evaluatePhase5Interview({
        roleTrack,
        roundType,
        difficulty,
        accent,
        turns,
      });
      setReport(res);
      const durationSec = Math.max(10, Math.round((Date.now() - startedAtMs) / 1000));
      onSaveProgress({
        ...progress,
        sessions: [
          {
            id: `iv-${Date.now()}`,
            roleTrack,
            roundType,
            difficulty,
            accent,
            overallScore: Math.round(res.overallScore),
            readinessLabel: res.readinessLabel,
            durationSec,
            report: res,
            createdAt: new Date().toISOString(),
          },
          ...progress.sessions,
        ].slice(0, 30),
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate interview.');
    } finally {
      setEvaluating(false);
    }
  };

  const toggleTopicDone = (id: string) => {
    const exists = progress.completedTopics.includes(id);
    onSaveProgress({
      ...progress,
      completedTopics: exists
        ? progress.completedTopics.filter((x) => x !== id)
        : [...progress.completedTopics, id],
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <GlassCard className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <UserCheck className="w-4 h-4" />
            <span>Phase 5 · Expert Live Interview Academy</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Sales Interview Mastery Centre
          </h1>
          <p className="text-sm text-[#475569]">
            Practise HR, hiring manager, and final-round sales interviews across UK, US, and remote tracks — one
            question at a time, with honest STAR feedback and zero fabricated experience.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'live', label: 'Live Interviewer' },
            { id: 'curriculum', label: `Curriculum (${progress.completedTopics.length}/${INTERVIEW_CURRICULUM.length})` },
            { id: 'history', label: `Reports (${progress.sessions.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer border transition-all ${
                tab === t.id
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white/80 text-[#334155] border-slate-200 hover:bg-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </GlassCard>

      {tab === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <GlassCard className="lg:col-span-4 p-5 space-y-3 text-xs">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">Interview Setup</h2>
            <div>
              <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Role Track</label>
              <select
                value={roleTrack}
                onChange={(e) => setRoleTrack(e.target.value as InterviewRoleTrack)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A]"
              >
                {INTERVIEW_ROLE_TRACKS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Interview Round</label>
              <select
                value={roundType}
                onChange={(e) => setRoundType(e.target.value as InterviewRoundType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A]"
              >
                {INTERVIEW_ROUND_TYPES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as InterviewDifficulty)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A]"
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                  <option>Expert</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">English Track</label>
                <select
                  value={accent}
                  onChange={(e) => setAccent(e.target.value as 'british' | 'american')}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A]"
                >
                  <option value="british">British (UK)</option>
                  <option value="american">American (US)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#64748B] mb-1">Optional Focus Topic</label>
              <select
                value={focusTopicId}
                onChange={(e) => setFocusTopicId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A]"
              >
                <option value="">Full adaptive interview</option>
                {INTERVIEW_CURRICULUM.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <GlassButton className="w-full" onClick={() => startInterview()}>
              <Volume2 className="w-4 h-4" />
              {active ? 'Restart Interview' : 'Start Live Interview'}
            </GlassButton>
            <div className="rounded-xl bg-[#EFF6FF]/70 border border-[#BFDBFE] p-3 text-[11px] text-[#1E3A8A] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#2563EB]" />
              <span>Honesty rule: answer using only your real experience. We never invent past jobs or quotas.</span>
            </div>
          </GlassCard>

          <div className="lg:col-span-8 space-y-4">
            {!active ? (
              <GlassCard className="p-8 text-center space-y-2.5">
                <Award className="w-8 h-8 text-[#2563EB] mx-auto" />
                <h2 className="font-display text-lg font-bold text-[#0F172A]">Ready when you are</h2>
                <p className="text-sm text-[#475569] max-w-lg mx-auto">
                  The interviewer asks one question at a time, listens via optional microphone dictation, asks realistic
                  follow-ups, and evaluates your answers with STAR structure feedback.
                </p>
              </GlassCard>
            ) : (
              <GlassCard className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      {roleTrack} · {roundType}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {difficulty} · {accent === 'american' ? 'US' : 'UK'} English
                    </p>
                  </div>
                  <GlassButton variant="glass" size="sm" onClick={handleEndAndScore} disabled={evaluating}>
                    {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    End &amp; Generate Review
                  </GlassButton>
                </div>

                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {turns.map((t) => (
                    <div
                      key={t.id}
                      className={`rounded-2xl p-3.5 border text-xs ${
                        t.sender === 'candidate'
                          ? 'ml-auto max-w-[88%] bg-[#EFF6FF] border-[#BFDBFE] text-[#0F172A]'
                          : 'max-w-[92%] bg-white/90 border-slate-200 text-[#0F172A]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] text-[#64748B] mb-1">
                        <span className="font-semibold">{t.sender === 'candidate' ? 'You' : 'Interviewer'}</span>
                        <span>{t.timestamp}</span>
                      </div>
                      <p className="leading-relaxed">{t.text}</p>
                      {t.coachNote && (
                        <p className="mt-2 pt-1.5 border-t border-slate-200/70 text-[11px] text-[#2563EB]">
                          <strong>Real-time note:</strong> {t.coachNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {notice && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{notice}</p>
                )}
                {error && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</p>
                )}

                <form onSubmit={handleSend} className="flex flex-wrap sm:flex-nowrap gap-2">
                  <GlassButton
                    type="button"
                    variant={micActive ? 'emerald' : 'glass'}
                    onClick={toggleMic}
                    title={micActive ? 'Stop mic' : 'Speak answer'}
                  >
                    {micActive ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  </GlassButton>
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    disabled={sending}
                    placeholder="Speak via mic or type your answer..."
                    className="flex-1 min-w-[160px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
                  />
                  <GlassButton type="submit" disabled={!draft.trim() || sending}>
                    {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Reply
                  </GlassButton>
                </form>
              </GlassCard>
            )}

            {report && (
              <GlassCard className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
                      Interview Evaluation · {report.readinessLabel}
                    </p>
                    <p className="text-sm text-[#0F172A] mt-1">{report.summary}</p>
                  </div>
                  <div className="font-mono text-3xl font-bold text-[#2563EB] tabular-nums">
                    {Math.round(report.overallScore)}/100
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
                  {[
                    { label: 'Relevance', val: report.scores.relevance },
                    { label: 'Clarity', val: report.scores.clarity },
                    { label: 'Confidence', val: report.scores.confidence },
                    { label: 'Structure', val: report.scores.structure },
                    { label: 'Grammar', val: report.scores.grammar },
                    { label: 'Professionalism', val: report.scores.professionalism },
                    { label: 'Sales Grasp', val: report.scores.salesUnderstanding },
                    { label: 'Authenticity', val: report.scores.authenticity },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl bg-white/80 border border-slate-200 p-2.5">
                      <p className="text-[10px] text-[#64748B] font-semibold">{s.label}</p>
                      <p className="font-mono text-lg font-bold text-[#0F172A] tabular-nums">{Math.round(s.val)}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
                  <p><strong>STAR Assessment:</strong> {report.starAssessment}</p>
                  <p><strong>Pronunciation note:</strong> {report.scores.pronunciationNote}</p>
                  <p className="text-[11px] text-[#64748B]">{report.honestNotice}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-1">
                    <p className="font-bold text-emerald-800">Strengths</p>
                    {report.strengths.map((s, i) => (
                      <p key={i} className="text-[#334155]">· {s}</p>
                    ))}
                  </div>
                  <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-1">
                    <p className="font-bold text-amber-800">Weak areas</p>
                    {report.weakAreas.map((w, i) => (
                      <p key={i} className="text-[#334155]">· {w}</p>
                    ))}
                  </div>
                </div>
              </GlassCard>
            )}
          </div>
        </div>
      )}

      {tab === 'curriculum' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INTERVIEW_CURRICULUM.map((topic) => {
            const done = progress.completedTopics.includes(topic.id);
            return (
              <GlassCard key={topic.id} className="p-5 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-[#2563EB]" />
                      {topic.title}
                    </h3>
                    <p className="text-[#475569] mt-1">{topic.summary}</p>
                  </div>
                  {topic.useStar && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4338CA] border border-[#C7D2FE] shrink-0">
                      STAR
                    </span>
                  )}
                </div>
                <div className="space-y-1 text-[#334155]">
                  {topic.keyPoints.map((kp, i) => (
                    <p key={i}>· {kp}</p>
                  ))}
                </div>
                <p className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-[#475569]">
                  <strong>Structure:</strong> {topic.sampleStructure}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <GlassButton size="sm" onClick={() => startInterview(topic.id)}>
                    Practise Live
                  </GlassButton>
                  <GlassButton size="sm" variant={done ? 'emerald' : 'glass'} onClick={() => toggleTopicDone(topic.id)}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {done ? 'Completed' : 'Mark Studied'}
                  </GlassButton>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {tab === 'history' && (
        <GlassCard className="p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Saved Interview Reports ({progress.sessions.length})
          </h2>
          {progress.sessions.length === 0 ? (
            <p className="text-sm text-[#64748B]">Complete a live mock interview to see scored reports here.</p>
          ) : (
            progress.sessions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setReport(s.report);
                  setTab('live');
                  setActive(true);
                }}
                className="w-full text-left rounded-xl border border-slate-200 bg-white/80 p-4 flex items-center justify-between hover:border-[#2563EB]/40 cursor-pointer text-xs"
              >
                <div>
                  <p className="font-bold text-[#0F172A]">
                    {s.roleTrack} · {s.roundType} ({s.difficulty})
                  </p>
                  <p className="text-[#64748B]">
                    {s.readinessLabel} · {Math.round(s.durationSec / 60)}m · {new Date(s.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span className="font-mono text-lg font-bold text-[#2563EB] tabular-nums">{s.overallScore}</span>
              </button>
            ))
          )}
        </GlassCard>
      )}
    </div>
  );
};

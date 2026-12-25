import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
  Play,
  Save,
  Sparkles,
} from 'lucide-react';
import { LessonProgressRecord, PsychologyLesson } from '../../types/psychologyAcademy';
import { GlassButton, GlassCard } from '../ui';

interface LessonReaderProps {
  lesson: PsychologyLesson;
  progress: LessonProgressRecord | undefined;
  onBack: () => void;
  onSaveProgress: (next: LessonProgressRecord) => void;
  onLaunchRoleplay: () => void;
  onNextLesson?: () => void;
}

export const LessonReader: React.FC<LessonReaderProps> = ({
  lesson,
  progress,
  onBack,
  onSaveProgress,
  onLaunchRoleplay,
  onNextLesson,
}) => {
  const [exerciseDraft, setExerciseDraft] = useState(progress?.exerciseResponse || '');
  const [exerciseSavedFlag, setExerciseSavedFlag] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    setExerciseDraft(progress?.exerciseResponse || '');
    setExerciseSavedFlag(false);
    setAnswers({});
    setQuizSubmitted(false);
  }, [lesson.id]);

  const baseRecord = (): LessonProgressRecord => ({
    lessonId: lesson.id,
    completed: progress?.completed || false,
    completedAt: progress?.completedAt,
    quizScore: progress?.quizScore,
    quizAttempts: progress?.quizAttempts || 0,
    quizHistory: progress?.quizHistory || [],
    exerciseResponse: progress?.exerciseResponse,
    exerciseSavedAt: progress?.exerciseSavedAt,
    assessmentChecks: progress?.assessmentChecks || [],
    roleplayLaunchedCount: progress?.roleplayLaunchedCount || 0,
    lastAccessedAt: new Date().toISOString(),
  });

  const handleSaveExercise = () => {
    const clean = exerciseDraft.trim();
    if (!clean) return;
    const now = new Date().toISOString();
    const rec = baseRecord();
    rec.exerciseResponse = clean.slice(0, 2000);
    rec.exerciseSavedAt = now;
    if (rec.quizScore !== undefined && rec.quizScore >= 50) {
      rec.completed = true;
      rec.completedAt = rec.completedAt || now;
    }
    onSaveProgress(rec);
    setExerciseSavedFlag(true);
    setTimeout(() => setExerciseSavedFlag(false), 2500);
  };

  const handleSubmitQuiz = () => {
    const total = lesson.quiz.length;
    if (total === 0) return;
    let correct = 0;
    lesson.quiz.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct += 1;
    });
    const score = Math.round((correct / total) * 100);
    const now = new Date().toISOString();
    const rec = baseRecord();
    rec.quizScore = score;
    rec.quizAttempts += 1;
    rec.quizHistory = [...rec.quizHistory, { score, attemptedAt: now }].slice(-12);
    if (score >= 70) {
      rec.completed = true;
      rec.completedAt = rec.completedAt || now;
    }
    onSaveProgress(rec);
    setQuizSubmitted(true);
  };

  const handleToggleCheck = (idx: number) => {
    const rec = baseRecord();
    const exists = rec.assessmentChecks.includes(idx);
    rec.assessmentChecks = exists
      ? rec.assessmentChecks.filter((i) => i !== idx)
      : [...rec.assessmentChecks, idx].sort((a, b) => a - b);
    onSaveProgress(rec);
  };

  const handleRoleplayClick = () => {
    const rec = baseRecord();
    rec.roleplayLaunchedCount += 1;
    onSaveProgress(rec);
    onLaunchRoleplay();
  };

  const handleToggleComplete = () => {
    const rec = baseRecord();
    rec.completed = !rec.completed;
    rec.completedAt = rec.completed ? new Date().toISOString() : undefined;
    onSaveProgress(rec);
  };

  const allAnswered = lesson.quiz.every((q) => answers[q.id] !== undefined);
  const assessmentChecks = progress?.assessmentChecks || [];
  const assessmentPct =
    lesson.assessmentCriteria.length > 0
      ? Math.round((assessmentChecks.length / lesson.assessmentCriteria.length) * 100)
      : 0;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <GlassButton variant="glass" size="sm" onClick={onBack}>
          <ArrowLeft className="w-3.5 h-3.5" /> All lessons
        </GlassButton>
        <div className="flex items-center gap-2.5">
          <GlassButton
            variant={progress?.completed ? 'emerald' : 'glass'}
            size="sm"
            onClick={handleToggleComplete}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {progress?.completed ? 'Completed' : 'Mark complete'}
          </GlassButton>
          {onNextLesson && (
            <GlassButton variant="primary" size="sm" onClick={onNextLesson}>
              Next lesson <ArrowRight className="w-3.5 h-3.5" />
            </GlassButton>
          )}
        </div>
      </div>

      {/* Lesson Hero */}
      <GlassCard className="p-6 sm:p-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
          <span className="font-semibold text-[#2563EB]">{lesson.tier}</span>
          <span aria-hidden="true">·</span>
          <span>Lesson {lesson.order} of 32</span>
          <span aria-hidden="true">·</span>
          <span>{lesson.skillFocus}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{lesson.estimatedMinutes} min read</span>
          {progress?.quizScore !== undefined && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#059669] font-semibold">
                Best quiz {progress.quizScore}%
              </span>
            </>
          )}
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0F172A]">
          {lesson.title}
        </h2>
        <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed max-w-3xl">
          {lesson.summary}
        </p>
      </GlassCard>

      {/* 1. Detailed Explanation + 2. Simple-Language Explanation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        <GlassCard className="lg:col-span-2 p-6 space-y-3.5">
          <h3 className="font-display text-base font-bold text-[#0F172A]">
            1. Detailed explanation
          </h3>
          <div className="space-y-3 text-sm text-[#334155] leading-relaxed">
            {lesson.detailedExplanation.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-6 flex flex-col justify-between gap-4 bg-[#EFF6FF]/65">
          <div className="space-y-2.5">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              2. In simple terms
            </h3>
            <p className="text-sm text-[#1E3A8A] leading-relaxed font-medium">
              {lesson.simpleExplanation}
            </p>
          </div>
          <div className="pt-3 border-t border-white/80 space-y-1.5">
            <p className="text-xs font-semibold text-[#0F172A]">3. Real business example</p>
            <p className="text-xs text-[#475569] leading-relaxed">{lesson.businessExample}</p>
          </div>
        </GlassCard>
      </div>

      {/* 4. Real Sales Conversation Example */}
      <GlassCard className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#2563EB]" />
          <h3 className="font-display text-base font-bold text-[#0F172A]">
            4. Real sales conversation example
          </h3>
        </div>
        <div className="space-y-3">
          {lesson.conversationExample.map((turn, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl border ${
                turn.speaker === 'Buyer'
                  ? 'bg-white/78 border-white/90 mr-0 sm:mr-10'
                  : 'bg-gradient-to-br from-[#2563EB]/10 to-[#4F46E5]/10 border-[#2563EB]/20 ml-0 sm:ml-10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-[#0F172A]">{turn.speaker}</span>
                {turn.note && (
                  <span className="text-[11px] text-[#475569] italic">{turn.note}</span>
                )}
              </div>
              <p className="text-sm text-[#0F172A] leading-relaxed">&ldquo;{turn.text}&rdquo;</p>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* 5. Practical Exercise + 6. Interactive Roleplay */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <GlassCard className="p-6 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              5. Practical exercise
            </h3>
            {progress?.exerciseSavedAt && (
              <span className="text-[11px] text-[#059669] font-medium">Saved</span>
            )}
          </div>
          <p className="text-xs font-semibold text-[#2563EB]">{lesson.practicalExercise.title}</p>
          <p className="text-sm text-[#334155] leading-relaxed">{lesson.practicalExercise.prompt}</p>
          <p className="text-xs text-[#64748B]">{lesson.practicalExercise.guidance}</p>
          <textarea
            value={exerciseDraft}
            onChange={(e) => setExerciseDraft(e.target.value)}
            rows={4}
            placeholder="Write your practice response here — saved privately to your account..."
            className="w-full p-3.5 rounded-2xl hs-neu-inset text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#64748B]">
              {exerciseSavedFlag ? 'Exercise saved to your account.' : 'Saved strictly to your user profile.'}
            </span>
            <GlassButton
              variant="primary"
              size="sm"
              onClick={handleSaveExercise}
              disabled={!exerciseDraft.trim()}
            >
              <Save className="w-3.5 h-3.5" /> Save exercise
            </GlassButton>
          </div>
        </GlassCard>

        <GlassCard className="p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#4F46E5]" />
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                6. Interactive roleplay
              </h3>
            </div>
            <p className="text-sm text-[#334155] leading-relaxed">{lesson.roleplayBrief.scenario}</p>
            <div className="p-4 rounded-2xl bg-white/70 border border-white/90 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#475569]">Practice objective</p>
              <p className="text-xs text-[#0F172A] leading-relaxed">{lesson.roleplayBrief.objective}</p>
              <p className="text-[11px] font-semibold text-[#475569] pt-2">Opening line</p>
              <p className="text-xs text-[#0F172A] italic">&ldquo;{lesson.roleplayBrief.openingLine}&rdquo;</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-[#64748B] font-mono tabular-nums">
              Launched {progress?.roleplayLaunchedCount || 0}×
            </span>
            <GlassButton variant="primary" size="md" onClick={handleRoleplayClick}>
              <Play className="w-3.5 h-3.5" /> Open Buyer Psychology Simulator
            </GlassButton>
          </div>
        </GlassCard>
      </div>

      {/* 7. Quiz + 8. Assessment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        <GlassCard className="lg:col-span-2 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#0F172A]">7. Knowledge quiz</h3>
            <span className="text-xs text-[#64748B] font-mono tabular-nums">
              {progress?.quizAttempts || 0} attempt{progress?.quizAttempts === 1 ? '' : 's'}
            </span>
          </div>

          <div className="space-y-5">
            {lesson.quiz.map((q, qi) => {
              const selected = answers[q.id];
              return (
                <div key={q.id} className="space-y-2.5">
                  <p className="text-sm font-medium text-[#0F172A]">
                    {qi + 1}. {q.question}
                  </p>
                  <div className="space-y-2">
                    {q.options.map((opt, oi) => {
                      const isChosen = selected === oi;
                      const isCorrect = oi === q.correctIndex;
                      let stateCls = 'bg-white/65 border-white/85 text-[#334155] hover:bg-white/90';
                      if (quizSubmitted && isCorrect) {
                        stateCls = 'bg-emerald-50/90 border-emerald-300 text-emerald-900';
                      } else if (quizSubmitted && isChosen && !isCorrect) {
                        stateCls = 'bg-rose-50/90 border-rose-300 text-rose-900';
                      } else if (isChosen) {
                        stateCls = 'bg-[#2563EB]/10 border-[#2563EB]/40 text-[#1E3A8A]';
                      }
                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                          className={`w-full text-left px-4 py-2.5 rounded-2xl border text-xs sm:text-[13px] transition-colors cursor-pointer disabled:cursor-default ${stateCls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <p className="text-xs text-[#475569] pl-1 leading-relaxed">
                      <span className="font-semibold text-[#0F172A]">Explanation:</span>{' '}
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/75">
            {quizSubmitted ? (
              <>
                <span className="text-xs font-semibold text-[#0F172A] font-mono tabular-nums">
                  Score recorded: {progress?.quizScore ?? 0}%
                </span>
                <GlassButton
                  variant="glass"
                  size="sm"
                  onClick={() => {
                    setAnswers({});
                    setQuizSubmitted(false);
                  }}
                >
                  Retake quiz
                </GlassButton>
              </>
            ) : (
              <>
                <span className="text-xs text-[#64748B]">Answer every question to record your score.</span>
                <GlassButton
                  variant="primary"
                  size="sm"
                  disabled={!allAnswered}
                  onClick={handleSubmitQuiz}
                >
                  Submit quiz
                </GlassButton>
              </>
            )}
          </div>
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#059669]" />
              <h3 className="font-display text-base font-bold text-[#0F172A]">8. Assessment</h3>
            </div>
            <span className="text-xs font-mono font-semibold tabular-nums text-[#059669]">
              {assessmentPct}%
            </span>
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Check each skill only once you can demonstrate it reliably in a real or practice conversation.
          </p>
          <div className="space-y-2.5">
            {lesson.assessmentCriteria.map((criterion, idx) => {
              const checked = assessmentChecks.includes(idx);
              return (
                <label
                  key={idx}
                  className="flex items-start gap-2.5 text-xs text-[#334155] leading-relaxed cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleCheck(idx)}
                    className="mt-0.5 rounded accent-[#2563EB]"
                  />
                  <span>{criterion}</span>
                </label>
              );
            })}
          </div>
        </GlassCard>
      </div>

      {/* 9. Common Mistakes + 10. Further Reading */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <GlassCard className="p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#0F172A]">9. Common mistakes</h3>
          <ul className="space-y-2 text-sm text-[#334155] leading-relaxed">
            {lesson.commonMistakes.map((m, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="text-[#BE123C] font-bold mt-0.5" aria-hidden="true">×</span>
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="p-6 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#2563EB]" />
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              10. Further reading
            </h3>
          </div>
          <div className="space-y-3">
            {lesson.resources.map((r, i) => (
              <div key={i} className="pb-2.5 border-b border-white/70 last:border-b-0 last:pb-0">
                <p className="text-sm font-semibold text-[#0F172A]">{r.title}</p>
                <p className="text-xs text-[#2563EB]">{r.author}</p>
                <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">{r.note}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

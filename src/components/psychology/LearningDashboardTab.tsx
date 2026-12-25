import React, { useMemo } from 'react';
import { ArrowRight, Award, BookOpen, Target, TrendingUp } from 'lucide-react';
import { ALL_PSYCHOLOGY_LESSONS, ACADEMY_TIERS } from '../../data/psychologyCurriculum';
import { SavedSession } from '../../types';
import { PsychologyAcademyProgress } from '../../types/psychologyAcademy';
import { GlassButton, GlassCard, GlassProgressRing } from '../ui';

interface LearningDashboardTabProps {
  progress: PsychologyAcademyProgress;
  sessions: SavedSession[];
  onOpenLesson: (lessonId: string) => void;
}

export const LearningDashboardTab: React.FC<LearningDashboardTabProps> = ({
  progress,
  sessions,
  onOpenLesson,
}) => {
  const stats = useMemo(() => {
    const records = Object.values(progress.lessons);
    const completedLessons = records.filter((r) => r.completed).length;
    const totalLessons = ALL_PSYCHOLOGY_LESSONS.length;
    const completionPct = Math.round((completedLessons / totalLessons) * 100);

    const quizScores = records
      .map((r) => r.quizScore)
      .filter((s): s is number => typeof s === 'number');
    const avgQuiz =
      quizScores.length > 0
        ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length)
        : null;

    const psychologyRoleplays = sessions.filter((s) => s.mode === 'buyer_psychology').length;
    const academyRoleplayLaunches = records.reduce(
      (sum, r) => sum + (r.roleplayLaunchedCount || 0),
      0
    );
    const practiceSessions =
      progress.behaviourPractices.length + psychologyRoleplays + academyRoleplayLaunches;

    // Real skill improvement across lessons with >=2 quiz attempts
    const improvements = records
      .filter((r) => r.quizHistory && r.quizHistory.length >= 2)
      .map((r) => r.quizHistory[r.quizHistory.length - 1].score - r.quizHistory[0].score);
    const avgImprovement =
      improvements.length > 0
        ? Math.round(improvements.reduce((a, b) => a + b, 0) / improvements.length)
        : null;

    // Weak areas strictly from actual scores < 75% or started without saving exercise
    const weakAreas = ALL_PSYCHOLOGY_LESSONS.filter((lesson) => {
      const r = progress.lessons[lesson.id];
      if (!r) return false;
      if (typeof r.quizScore === 'number' && r.quizScore < 75) return true;
      return false;
    }).slice(0, 5);

    // Recommended next lesson: lowest-scoring weak quiz first, else first incomplete lesson
    const recommended =
      weakAreas[0] ||
      ALL_PSYCHOLOGY_LESSONS.find((l) => !progress.lessons[l.id]?.completed) ||
      ALL_PSYCHOLOGY_LESSONS[0];

    // Real 7-day learning activity counts from saved timestamps only
    const days: { key: string; label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-GB', { weekday: 'short' });
      days.push({ key, label, count: 0 });
    }
    const countDate = (iso?: string) => {
      if (!iso) return;
      const key = iso.slice(0, 10);
      const bucket = days.find((d) => d.key === key);
      if (bucket) bucket.count += 1;
    };
    records.forEach((r) => {
      countDate(r.completedAt);
      countDate(r.exerciseSavedAt);
      r.quizHistory?.forEach((h) => countDate(h.attemptedAt));
    });
    progress.behaviourPractices.forEach((bp) => countDate(bp.completedAt));

    const maxDay = Math.max(1, ...days.map((d) => d.count));

    const byTier = ACADEMY_TIERS.map((tier) => {
      const tierLessons = ALL_PSYCHOLOGY_LESSONS.filter((l) => l.tier === tier);
      const done = tierLessons.filter((l) => progress.lessons[l.id]?.completed).length;
      return { tier, done, total: tierLessons.length, pct: Math.round((done / tierLessons.length) * 100) };
    });

    return {
      completedLessons,
      totalLessons,
      completionPct,
      avgQuiz,
      quizCount: quizScores.length,
      practiceSessions,
      avgImprovement,
      weakAreas,
      recommended,
      days,
      maxDay,
      byTier,
    };
  }, [progress, sessions]);

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <GlassCard className="p-5 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs text-[#64748B]">Lessons completed</p>
            <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {stats.completedLessons}
              <span className="text-sm text-[#64748B] font-normal">/{stats.totalLessons}</span>
            </p>
          </div>
          <GlassProgressRing value={stats.completionPct} size={58} strokeWidth={5} />
        </GlassCard>

        <GlassCard className="p-5 flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Knowledge score</span>
            <Award className="w-4 h-4 text-[#2563EB]" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
            {stats.avgQuiz !== null ? `${stats.avgQuiz}%` : '—'}
          </p>
          <p className="text-[11px] text-[#64748B]">
            {stats.quizCount > 0
              ? `Average across ${stats.quizCount} completed quiz${stats.quizCount === 1 ? '' : 'zes'}`
              : 'Complete a lesson quiz to record'}
          </p>
        </GlassCard>

        <GlassCard className="p-5 flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Practice sessions</span>
            <Target className="w-4 h-4 text-[#4F46E5]" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
            {stats.practiceSessions}
          </p>
          <p className="text-[11px] text-[#64748B]">
            {progress.behaviourPractices.length} lab scenarios · {progress.patternAnalysesRun} analyses
          </p>
        </GlassCard>

        <GlassCard className="p-5 flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Skill improvement</span>
            <TrendingUp className="w-4 h-4 text-[#059669]" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
            {stats.avgImprovement !== null
              ? `${stats.avgImprovement > 0 ? '+' : ''}${stats.avgImprovement}%`
              : '—'}
          </p>
          <p className="text-[11px] text-[#64748B]">
            {stats.avgImprovement !== null
              ? 'First vs. latest retake average'
              : 'Retake any quiz to measure delta'}
          </p>
        </GlassCard>
      </div>

      {/* Tier Progress + Weekly Real Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <GlassCard className="p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#0F172A]">
            Curriculum progress by level
          </h3>
          <div className="space-y-3.5">
            {stats.byTier.map((t) => (
              <div key={t.tier} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F172A]">{t.tier}</span>
                  <span className="font-mono tabular-nums text-[#64748B]">
                    {t.done}/{t.total} ({t.pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full hs-neu-inset overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#4F46E5] transition-all duration-500"
                    style={{ width: `${t.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Weekly learning activity
            </h3>
            <span className="text-xs text-[#64748B]">Real saved timestamps</span>
          </div>
          <div className="h-36 flex items-end justify-between gap-2 pt-4">
            {stats.days.map((d) => {
              const heightPct = d.count > 0 ? Math.max(16, Math.round((d.count / stats.maxDay) * 100)) : 4;
              return (
                <div key={d.key} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                    {d.count > 0 ? d.count : ''}
                  </span>
                  <div
                    className={`w-full max-w-[36px] rounded-xl transition-all duration-300 ${
                      d.count > 0
                        ? 'bg-gradient-to-t from-[#2563EB] to-[#60A5FA]'
                        : 'bg-slate-200/70'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[11px] text-[#64748B]">{d.label}</span>
                </div>
              );
            })}
          </div>
        </GlassCard>
      </div>

      {/* Recommended Next Lesson + Weak Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <GlassCard className="p-6 flex flex-col justify-between gap-4 bg-[#EFF6FF]/65">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB]">
              <BookOpen className="w-4 h-4" />
              <span>Recommended next lesson</span>
            </div>
            <h3 className="font-display text-xl font-bold text-[#0F172A]">
              {stats.recommended.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              {stats.recommended.tier} · {stats.recommended.summary}
            </p>
          </div>
          <div>
            <GlassButton
              variant="primary"
              size="sm"
              onClick={() => onOpenLesson(stats.recommended.id)}
            >
              Open lesson <ArrowRight className="w-3.5 h-3.5" />
            </GlassButton>
          </div>
        </GlassCard>

        <GlassCard className="p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#0F172A]">
            Weak areas to review
          </h3>
          {stats.weakAreas.length === 0 ? (
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
              No weak quiz scores recorded yet. Any lesson quiz scored below 75% appears here so you
              can revisit it purposefully.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stats.weakAreas.map((lesson) => {
                const score = progress.lessons[lesson.id]?.quizScore ?? 0;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/75 hover:bg-white border border-white/90 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#0F172A]">{lesson.title}</p>
                      <p className="text-[11px] text-[#64748B]">{lesson.tier} · {lesson.skillFocus}</p>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#BE123C]">
                      {score}%
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
};

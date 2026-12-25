import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  FileSearch,
  GraduationCap,
  Search,
  X,
} from 'lucide-react';
import { ACADEMY_TIERS, ALL_PSYCHOLOGY_LESSONS, getLessonById } from '../data/psychologyCurriculum';
import { SavedSession } from '../types';
import {
  AcademyTier,
  BehaviourPracticeRecord,
  LessonProgressRecord,
  PsychologyAcademyProgress,
} from '../types/psychologyAcademy';
import { GlassCard } from './ui';
import { LessonReader } from './psychology/LessonReader';
import { BehaviourLabTab } from './psychology/BehaviourLabTab';
import { PatternRecognitionTab } from './psychology/PatternRecognitionTab';
import { LearningDashboardTab } from './psychology/LearningDashboardTab';

type AcademyTab = 'academy' | 'behaviour' | 'patterns' | 'dashboard';

interface SalesPsychologyAcademyViewProps {
  sessions: SavedSession[];
  progress: PsychologyAcademyProgress;
  onSaveProgress: (next: PsychologyAcademyProgress) => void;
  onOpenRoleplay: () => void;
}

const TIER_ACCENTS: Record<AcademyTier, string> = {
  Beginner: 'text-[#1D4ED8] bg-[#EFF6FF] border-[#BFDBFE]',
  Intermediate: 'text-[#4338CA] bg-[#EEF2FF] border-[#C7D2FE]',
  Advanced: 'text-[#0F766E] bg-[#F0FDFA] border-[#99F6E4]',
  Expert: 'text-[#6D28D9] bg-[#F5F3FF] border-[#DDD6FE]',
};

export const SalesPsychologyAcademyView: React.FC<SalesPsychologyAcademyViewProps> = ({
  sessions,
  progress,
  onSaveProgress,
  onOpenRoleplay,
}) => {
  const [activeTab, setActiveTab] = useState<AcademyTab>('academy');
  const [selectedTier, setSelectedTier] = useState<AcademyTier | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  const summary = useMemo(() => {
    const records = Object.values(progress.lessons);
    const completedCount = records.filter((r) => r.completed).length;
    const quizScores = records
      .map((r) => r.quizScore)
      .filter((s): s is number => typeof s === 'number');
    const avgQuiz =
      quizScores.length > 0
        ? Math.round(quizScores.reduce((sum, s) => sum + s, 0) / quizScores.length)
        : null;
    return {
      completedCount,
      totalLessons: ALL_PSYCHOLOGY_LESSONS.length,
      avgQuiz,
      labRuns: progress.behaviourPractices.length,
      patternRuns: progress.patternAnalysesRun || 0,
    };
  }, [progress]);

  const activeLesson = useMemo(
    () => (activeLessonId ? getLessonById(activeLessonId) : undefined),
    [activeLessonId]
  );

  const nextLessonId = useMemo(() => {
    if (!activeLesson) return null;
    const idx = ALL_PSYCHOLOGY_LESSONS.findIndex((l) => l.id === activeLesson.id);
    if (idx === -1 || idx + 1 >= ALL_PSYCHOLOGY_LESSONS.length) return null;
    return ALL_PSYCHOLOGY_LESSONS[idx + 1].id;
  }, [activeLesson]);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_PSYCHOLOGY_LESSONS.filter((lesson) => {
      if (selectedTier !== 'All' && lesson.tier !== selectedTier) return false;
      if (!q) return true;
      return (
        lesson.title.toLowerCase().includes(q) ||
        lesson.summary.toLowerCase().includes(q) ||
        lesson.skillFocus.toLowerCase().includes(q)
      );
    });
  }, [selectedTier, searchQuery]);

  const handleSaveLessonProgress = (nextLessonRecord: LessonProgressRecord) => {
    const next: PsychologyAcademyProgress = {
      ...progress,
      lessons: {
        ...progress.lessons,
        [nextLessonRecord.lessonId]: nextLessonRecord,
      },
      lastUpdatedAt: new Date().toISOString(),
    };
    onSaveProgress(next);
  };

  const handleLaunchRoleplayFromLesson = (lessonId: string) => {
    const existing = progress.lessons[lessonId];
    const now = new Date().toISOString();
    const updatedRecord: LessonProgressRecord = {
      lessonId,
      completed: existing?.completed ?? false,
      completedAt: existing?.completedAt,
      quizScore: existing?.quizScore,
      quizAttempts: existing?.quizAttempts ?? 0,
      quizHistory: existing?.quizHistory ?? [],
      exerciseResponse: existing?.exerciseResponse,
      exerciseSavedAt: existing?.exerciseSavedAt,
      assessmentChecks: existing?.assessmentChecks ?? [],
      roleplayLaunchedCount: (existing?.roleplayLaunchedCount ?? 0) + 1,
      lastAccessedAt: now,
    };
    handleSaveLessonProgress(updatedRecord);
    onOpenRoleplay();
  };

  const handleRecordBehaviourPractice = (record: BehaviourPracticeRecord) => {
    const next: PsychologyAcademyProgress = {
      ...progress,
      behaviourPractices: [...progress.behaviourPractices, record].slice(-120),
      lastUpdatedAt: new Date().toISOString(),
    };
    onSaveProgress(next);
  };

  const handleAnalysisRun = () => {
    const next: PsychologyAcademyProgress = {
      ...progress,
      patternAnalysesRun: (progress.patternAnalysesRun || 0) + 1,
      lastUpdatedAt: new Date().toISOString(),
    };
    onSaveProgress(next);
  };

  const handleOpenLessonFromDashboard = (lessonId: string) => {
    setActiveLessonId(lessonId);
    setActiveTab('academy');
  };

  const tabs: { id: AcademyTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'academy', label: 'Academy', icon: BookOpen },
    { id: 'behaviour', label: 'Behaviour Lab', icon: Activity },
    { id: 'patterns', label: 'Pattern Recognition', icon: FileSearch },
    { id: 'dashboard', label: 'Learning Dashboard', icon: BarChart3 },
  ];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <GlassCard className="p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              <GraduationCap className="w-4 h-4" />
              <span>Phase 1 Curriculum</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Sales Psychology &amp; Human Intelligence Academy
            </h1>
            <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
              Structured 32-lesson curriculum from foundational buyer decision-making to ethical
              influence, paired with personality-based behaviour practice and evidence-only
              conversation pattern analysis.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 lg:gap-6 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200/80 pt-4 lg:pt-0 lg:pl-6">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Lessons
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.completedCount}/{summary.totalLessons}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Quiz Avg
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.avgQuiz === null ? '—' : `${summary.avgQuiz}%`}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Lab Runs
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.labRuns}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Analyses
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.patternRuns}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-200/70 pt-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white shadow-[0_8px_20px_-6px_rgba(37,99,235,0.45)]'
                    : 'bg-white/65 text-[#475569] border border-slate-200/80 hover:bg-white hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </GlassCard>

      {activeTab === 'academy' && activeLesson ? (
        <LessonReader
          lesson={activeLesson}
          progress={progress.lessons[activeLesson.id]}
          onBack={() => setActiveLessonId(null)}
          onSaveProgress={handleSaveLessonProgress}
          onLaunchRoleplay={() => handleLaunchRoleplayFromLesson(activeLesson.id)}
          onNextLesson={nextLessonId ? () => setActiveLessonId(nextLessonId) : undefined}
        />
      ) : activeTab === 'academy' ? (
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedTier('All')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                  selectedTier === 'All'
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
                }`}
              >
                All ({ALL_PSYCHOLOGY_LESSONS.length})
              </button>
              {ACADEMY_TIERS.map((tier) => {
                const count = ALL_PSYCHOLOGY_LESSONS.filter((l) => l.tier === tier).length;
                const completedInTier = ALL_PSYCHOLOGY_LESSONS.filter(
                  (l) => l.tier === tier && progress.lessons[l.id]?.completed
                ).length;
                const isSelected = selectedTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setSelectedTier(tier)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                      isSelected
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
                    }`}
                  >
                    {tier} ({completedInTier}/{count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search lessons or skills..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-white/80 border border-slate-200/90 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {filteredLessons.length === 0 ? (
            <GlassCard className="p-8 text-center">
              <p className="text-sm font-medium text-[#475569]">
                No lessons matched &ldquo;{searchQuery}&rdquo;. Try another keyword or clear the
                tier filter.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredLessons.map((lesson) => {
                const record = progress.lessons[lesson.id];
                const isDone = Boolean(record?.completed);
                const hasQuizScore = typeof record?.quizScore === 'number';
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setActiveLessonId(lesson.id)}
                    className="text-left group cursor-pointer h-full"
                  >
                    <GlassCard className="p-5 h-full flex flex-col justify-between transition-all duration-200 group-hover:border-[#2563EB]/40 group-hover:shadow-[0_14px_30px_-14px_rgba(37,99,235,0.22)]">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#64748B] tabular-nums">
                              {String(lesson.order).padStart(2, '0')}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${TIER_ACCENTS[lesson.tier]}`}
                            >
                              {lesson.tier}
                            </span>
                          </div>
                          {isDone ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Done
                            </span>
                          ) : null}
                        </div>

                        <div className="space-y-1.5">
                          <h3 className="font-display text-base font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                            {lesson.title}
                          </h3>
                          <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">
                            {lesson.summary}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs text-[#64748B]">
                        <span className="truncate pr-2 font-medium text-[#475569]">
                          {lesson.skillFocus}
                        </span>
                        <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                          {hasQuizScore ? (
                            <span
                              className={
                                (record?.quizScore ?? 0) >= 75
                                  ? 'text-emerald-700 font-semibold'
                                  : 'text-amber-700 font-semibold'
                              }
                            >
                              {record?.quizScore}%
                            </span>
                          ) : null}
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {lesson.estimatedMinutes}m
                          </span>
                        </div>
                      </div>
                    </GlassCard>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {activeTab === 'behaviour' ? (
        <BehaviourLabTab
          practices={progress.behaviourPractices}
          onRecordPractice={handleRecordBehaviourPractice}
        />
      ) : null}

      {activeTab === 'patterns' ? (
        <PatternRecognitionTab sessions={sessions} onAnalysisRun={handleAnalysisRun} />
      ) : null}

      {activeTab === 'dashboard' ? (
        <LearningDashboardTab
          progress={progress}
          sessions={sessions}
          onOpenLesson={handleOpenLessonFromDashboard}
        />
      ) : null}
    </div>
  );
};

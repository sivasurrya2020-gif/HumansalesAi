import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Loader2, Target } from 'lucide-react';
import { BootcampDayProgress, DailyTargetConfig, NavRoute, SavedSession } from '../types';
import { BOOTCAMP_DAYS, isBootcampDayComplete } from '../data/ultimateConstants';
import { evaluateBootcampExercise } from '../utils/api';
import { getLocalDateKey, getTodayKey } from '../utils/storage';
import { GlassButton, GlassCard, GlassProgressRing, LiquidGlassPanel } from './ui/glass';

interface BootcampPanelProps {
  progress: BootcampDayProgress[];
  onSaveDay: (day: BootcampDayProgress) => Promise<void>;
  onNavigate: (route: NavRoute) => void;
}

export const BootcampPanel: React.FC<BootcampPanelProps> = ({ progress, onSaveDay, onNavigate }) => {
  const progressMap = useMemo(() => {
    const m = new Map<number, BootcampDayProgress>();
    for (const p of progress) m.set(p.dayNumber, p);
    return m;
  }, [progress]);

  const firstIncomplete = useMemo(
    () => BOOTCAMP_DAYS.find((d) => !isBootcampDayComplete(progressMap.get(d.day)))?.day || 1,
    [progressMap]
  );

  const [selectedDay, setSelectedDay] = useState<number>(firstIncomplete);
  const [selectedWeek, setSelectedWeek] = useState<number>(BOOTCAMP_DAYS.find((d) => d.day === firstIncomplete)?.week || 1);
  const [draftAnswer, setDraftAnswer] = useState<string>(progressMap.get(firstIncomplete)?.exerciseAnswer || '');
  const [isGrading, setIsGrading] = useState(false);
  const [gradeErr, setGradeErr] = useState<string | null>(null);

  const spec = BOOTCAMP_DAYS.find((d) => d.day === selectedDay) || BOOTCAMP_DAYS[0];
  const dayState: BootcampDayProgress = progressMap.get(selectedDay) || {
    dayNumber: selectedDay,
    lessonRead: false,
    exerciseDone: false,
    roleplayDone: false,
    assessmentDone: false,
    exerciseAnswer: '',
    updatedAt: new Date().toISOString(),
  };

  const completedDaysCount = BOOTCAMP_DAYS.filter((d) => isBootcampDayComplete(progressMap.get(d.day))).length;
  const weekDays = BOOTCAMP_DAYS.filter((d) => d.week === selectedWeek);

  const selectDay = (dayNum: number) => {
    setSelectedDay(dayNum);
    setDraftAnswer(progressMap.get(dayNum)?.exerciseAnswer || '');
    setGradeErr(null);
  };

  const updateDay = async (patch: Partial<BootcampDayProgress>) => {
    const next: BootcampDayProgress = {
      ...dayState,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    if (next.lessonRead && next.exerciseDone && next.roleplayDone && next.assessmentDone && !next.completedAt) {
      next.completedAt = new Date().toISOString();
    }
    await onSaveDay(next);
  };

  const handleGradeExercise = async () => {
    setIsGrading(true);
    setGradeErr(null);
    try {
      const res = await evaluateBootcampExercise({
        day: spec.day,
        title: spec.title,
        objective: spec.objective,
        exercisePrompt: spec.exercisePrompt,
        userAnswer: draftAnswer,
      });
      await updateDay({
        exerciseAnswer: draftAnswer,
        exerciseDone: res.passed,
        assessmentDone: res.passed,
        score: res.score,
        assessmentFeedback: `${res.feedback}\n\nStronger example: ${res.improvedExample}`,
      });
    } catch (err) {
      setGradeErr(err instanceof Error ? err.message : 'Could not evaluate exercise.');
    } finally {
      setIsGrading(false);
    }
  };

  return (
    <div className="space-y-6">
      <LiquidGlassPanel accent="violet" className="p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">30-Day High-Ticket Sales Bootcamp</p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Days only mark complete after reading the lesson, completing the roleplay, and passing the graded exercise.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <GlassProgressRing
            value={(completedDaysCount / 30) * 100}
            size={64}
            strokeWidth={5}
            color="violet"
            label={`${completedDaysCount}/30`}
          />
          <GlassButton
            variant="glass"
            size="sm"
            onClick={() => {
              const target = BOOTCAMP_DAYS.find((d) => d.day === firstIncomplete);
              if (target) {
                setSelectedWeek(target.week);
                selectDay(target.day);
              }
            }}
          >
            Resume Day {firstIncomplete}
          </GlassButton>
        </div>
      </LiquidGlassPanel>

      {/* Week switcher */}
      <div className="flex flex-wrap gap-2">
        {[
          { w: 1, label: 'Week 1: Foundation' },
          { w: 2, label: 'Week 2: Appointment Setting' },
          { w: 3, label: 'Week 3: Closing' },
          { w: 4, label: 'Week 4: Professional Mastery' },
        ].map((wk) => (
          <button
            key={wk.w}
            type="button"
            onClick={() => {
              setSelectedWeek(wk.w);
              selectDay(BOOTCAMP_DAYS.find((d) => d.week === wk.w)!.day);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-all ${
              selectedWeek === wk.w
                ? 'bg-violet-600/15 dark:bg-violet-500/25 border-violet-500/50 text-slate-900 dark:text-white shadow-sm'
                : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300'
            }`}
          >
            {wk.label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Day list */}
        <div className="space-y-2">
          {weekDays.map((d) => {
            const done = isBootcampDayComplete(progressMap.get(d.day));
            const active = selectedDay === d.day;
            return (
              <button
                key={d.day}
                type="button"
                onClick={() => selectDay(d.day)}
                className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${
                  active
                    ? 'bg-violet-600/12 dark:bg-violet-500/20 border-violet-500/45 text-slate-900 dark:text-white shadow-sm'
                    : 'hs-glass border-transparent text-slate-700 dark:text-slate-300 hover:border-slate-300/60 dark:hover:border-white/[0.1]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">Day {d.day}: {d.title}</p>
                  {progressMap.get(d.day)?.score !== undefined && (
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Score: {progressMap.get(d.day)?.score}/100
                    </p>
                  )}
                </div>
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Active Day Workspace */}
        <GlassCard elevated className="lg:col-span-2 p-5 sm:p-6 space-y-5">
          <div className="space-y-1 pb-4 border-b border-slate-200/70 dark:border-white/[0.08]">
            <p className="text-xs text-violet-600 dark:text-violet-400 font-medium">
              Week {spec.week} · {spec.weekTitle} · Day {spec.day}
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{spec.title}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Objective: {spec.objective}</p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">1. Short Lesson</p>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{spec.lesson}</p>
            <button
              type="button"
              onClick={() => updateDay({ lessonRead: !dayState.lessonRead })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-600 dark:text-violet-300 hover:underline cursor-pointer"
            >
              {dayState.lessonRead ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
              ) : (
                <Circle className="w-4 h-4" />
              )}
              {dayState.lessonRead ? 'Lesson marked read' : 'Mark lesson as read'}
            </button>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-200/70 dark:border-white/[0.06]">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">2. Required AI Roleplay</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">{spec.roleplayGoal}</p>
            <div className="flex flex-wrap items-center gap-3">
              <GlassButton variant="glass" size="sm" onClick={() => onNavigate(spec.roleplayMode)}>
                Open {spec.roleplayMode.replace('_', ' ')} <ArrowRight className="w-3.5 h-3.5" />
              </GlassButton>
              <button
                type="button"
                onClick={() => updateDay({ roleplayDone: !dayState.roleplayDone })}
                className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer"
              >
                {dayState.roleplayDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                ) : (
                  <Circle className="w-4 h-4" />
                )}
                {dayState.roleplayDone ? 'Roleplay logged complete' : 'I completed this roleplay'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-200/70 dark:border-white/[0.06]">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              3. Practical Exercise &amp; Assessment (pass: 60+)
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">{spec.exercisePrompt}</p>
            <textarea
              rows={4}
              value={draftAnswer}
              onChange={(e) => setDraftAnswer(e.target.value)}
              placeholder="Write your answer clearly in your own words..."
              className="w-full px-3.5 py-2.5 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-violet-500/45"
            />
            {gradeErr && <p className="text-xs text-rose-600 dark:text-rose-400">{gradeErr}</p>}
            <GlassButton variant="primary" size="sm" disabled={isGrading} onClick={handleGradeExercise}>
              {isGrading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Submit &amp; Grade Answer
            </GlassButton>

            {dayState.assessmentFeedback && (
              <div className="p-3.5 rounded-xl hs-neu-inset text-xs space-y-1">
                <p
                  className={`font-semibold ${
                    dayState.exerciseDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-300'
                  }`}
                >
                  Score: {dayState.score}/100 · {dayState.exerciseDone ? 'Passed' : 'Revise and retry'}
                </p>
                <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {dayState.assessmentFeedback}
                </p>
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

interface DailyTargetsPanelProps {
  targets: DailyTargetConfig;
  sessions: SavedSession[];
  onSaveTargets: (next: DailyTargetConfig) => void;
}

export const DailyTargetsPanel: React.FC<DailyTargetsPanelProps> = ({ targets, sessions, onSaveTargets }) => {
  const todayKey = getTodayKey();
  const todaySessions = sessions.filter((s) => getLocalDateKey(s.createdAt) === todayKey);

  const actuals = {
    conversations: todaySessions.filter((s) => s.messages.some((m) => m.sender === 'user')).length,
    qualifiedProspects: todaySessions.filter((s) => s.mode === 'discovery_lab' || (s.report.totalScore || 0) >= 65).length,
    followUps: todaySessions.filter((s) => s.mode === 'follow_up' || s.report.outcomeVerdict === 'Follow-up Agreed').length,
    appointments: todaySessions.filter((s) => s.report.outcomeVerdict === 'Appointment Booked').length,
    completedRoleplays: todaySessions.length,
    objectionsHandled: todaySessions.reduce(
      (sum, s) =>
        sum +
        (s.report.objectionsRaised?.length ||
          (s.objectionType && s.objectionType !== 'Natural mix (hidden during call)' ? 1 : 0)),
      0
    ),
  };

  const rows: { key: keyof DailyTargetConfig; label: string; actual: number }[] = [
    { key: 'conversations', label: 'Practice conversations', actual: actuals.conversations },
    { key: 'qualifiedProspects', label: 'Qualified prospects (score 65+ / Discovery)', actual: actuals.qualifiedProspects },
    { key: 'followUps', label: 'Follow-ups sent', actual: actuals.followUps },
    { key: 'appointments', label: 'Appointments booked', actual: actuals.appointments },
    { key: 'completedRoleplays', label: 'Completed roleplays', actual: actuals.completedRoleplays },
    { key: 'objectionsHandled', label: 'Objections handled', actual: actuals.objectionsHandled },
  ];

  const totalPct = Math.round(
    rows.reduce((sum, r) => sum + Math.min(100, (r.actual / Math.max(1, targets[r.key])) * 100), 0) / rows.length
  );

  return (
    <div className="space-y-6">
      <LiquidGlassPanel accent="blue" className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-blue-500 dark:text-blue-400" /> Daily Sales Target Challenge
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Simulated training targets only — counts strictly completed sessions saved today ({todayKey}).
          </p>
        </div>
        <GlassProgressRing value={totalPct} size={78} strokeWidth={6} color="blue" label={`${totalPct}%`} sublabel="Today" />
      </LiquidGlassPanel>

      <div className="grid md:grid-cols-2 gap-4">
        {rows.map((r) => {
          const goal = Math.max(1, targets[r.key]);
          const pct = Math.min(100, Math.round((r.actual / goal) * 100));
          const rem = Math.max(0, goal - r.actual);
          return (
            <GlassCard key={r.key} elevated className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{r.label}</p>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Target
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={targets[r.key]}
                    onChange={(e) => onSaveTargets({ ...targets, [r.key]: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-14 px-2 py-1 rounded-lg hs-neu-inset bg-transparent text-slate-900 dark:text-white font-mono tabular-nums text-center"
                  />
                </label>
              </div>
              <div className="h-2.5 rounded-full hs-neu-inset overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Completed: <span className="text-slate-900 dark:text-white font-semibold">{r.actual}</span> / {goal} · Remaining: {rem} ({pct}%)
              </p>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
};

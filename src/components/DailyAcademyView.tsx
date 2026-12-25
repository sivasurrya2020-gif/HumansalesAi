import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Flame, GraduationCap, Loader2, RefreshCw } from 'lucide-react';
import {
  BootcampDayProgress,
  DailyAcademyPlan,
  DailyTargetConfig,
  NavRoute,
  ProgressStats,
  SavedSession,
} from '../types';
import { generateDailyAcademyPlan } from '../utils/api';
import { getTodayKey, loadAcademyPlan, saveAcademyPlan } from '../utils/storage';
import { BootcampPanel, DailyTargetsPanel } from './BootcampTargetsPanel';
import { GlassButton, GlassCard, GlassKPI, GlassModuleHero, GlassTabs, LiquidGlassPanel } from './ui/glass';

interface DailyAcademyViewProps {
  stats: ProgressStats;
  sessions: SavedSession[];
  bootcampProgress: BootcampDayProgress[];
  dailyTargets: DailyTargetConfig;
  onSaveBootcampDay: (day: BootcampDayProgress) => Promise<void>;
  onSaveDailyTargets: (next: DailyTargetConfig) => void;
  onNavigate: (route: NavRoute) => void;
}

export const DailyAcademyView: React.FC<DailyAcademyViewProps> = ({
  stats,
  sessions,
  bootcampProgress,
  dailyTargets,
  onSaveBootcampDay,
  onSaveDailyTargets,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'plan' | 'bootcamp' | 'targets'>('plan');
  const [plan, setPlan] = useState<DailyAcademyPlan | null>(() => loadAcademyPlan());
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayKey = getTodayKey();
  const isToday = plan?.dateKey === todayKey;

  const completedCount = plan ? plan.modules.filter((m) => m.completed).length : 0;
  const totalCount = plan?.modules.length || 8;

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const fresh = await generateDailyAcademyPlan({
        dateKey: todayKey,
        stats: {
          averageScore: stats.averageScore,
          weakestSkills: stats.weakestSkills,
          dmAverageScore: stats.dmAverageScore,
          closerAverageScore: stats.closerAverageScore,
          liveCallAverageScore: stats.liveCallAverageScore,
          coldCallAverageScore: stats.coldCallAverageScore,
          negotiationAverageScore: stats.negotiationAverageScore,
          englishAverageScore: stats.englishAverageScore,
        },
        recentTitles: sessions.slice(0, 8).map((s) => s.title || `${s.mode} - ${s.industry}`),
        previousModuleTitles: plan?.modules.map((m) => m.title) || [],
      });
      setPlan(fresh);
      saveAcademyPlan(fresh);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate today’s academy plan.');
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleModule = (id: string) => {
    if (!plan) return;
    const updated: DailyAcademyPlan = {
      ...plan,
      modules: plan.modules.map((m) => (m.id === id ? { ...m, completed: !m.completed } : m)),
    };
    setPlan(updated);
    saveAcademyPlan(updated);
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="violet"
        kicker="Structured Training Hub · Built on Your Real Scores"
        title="Daily Sales Academy"
        description="Daily 8-module personalised plans, the 30-Day High-Ticket Sales Bootcamp, and configurable daily target tracking."
        rightSlot={
          tab === 'plan' ? (
            <GlassButton variant="primary" size="sm" disabled={isGenerating} onClick={handleGenerate}>
              {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              {plan && isToday ? 'Generate fresh set' : 'Generate today’s plan'}
            </GlassButton>
          ) : undefined
        }
      />

      <GlassTabs<'plan' | 'bootcamp' | 'targets'>
        active={tab}
        onChange={setTab}
        items={[
          { id: 'plan', label: 'Today’s 8-Module Plan' },
          { id: 'bootcamp', label: '30-Day Bootcamp' },
          { id: 'targets', label: 'Daily Targets' },
        ]}
      />

      {tab === 'bootcamp' ? (
        <BootcampPanel progress={bootcampProgress} onSaveDay={onSaveBootcampDay} onNavigate={onNavigate} />
      ) : tab === 'targets' ? (
        <DailyTargetsPanel targets={dailyTargets} sessions={sessions} onSaveTargets={onSaveDailyTargets} />
      ) : (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <GlassKPI
              label="Daily progress"
              value={plan ? `${completedCount}/${totalCount}` : '0/8'}
              sublabel="Modules completed"
              tone="violet"
            />
            <GlassKPI
              label="Practice streak"
              value={stats.dailyStreak}
              suffix="d"
              sublabel="From saved sessions"
              tone="amber"
              icon={<Flame className="w-4 h-4 text-amber-500 dark:text-amber-400" />}
            />
            <GlassKPI
              label="Weekly performance"
              value={stats.weeklySessionCount > 0 ? stats.weeklyAverageScore : '—'}
              suffix={stats.weeklySessionCount > 0 ? '/100' : undefined}
              sublabel={`${stats.weeklySessionCount} sessions in 7 days`}
              tone="blue"
            />
            <GlassKPI
              label="Monthly performance"
              value={stats.monthlySessionCount > 0 ? stats.monthlyAverageScore : '—'}
              suffix={stats.monthlySessionCount > 0 ? '/100' : undefined}
              sublabel={`${stats.monthlySessionCount} sessions in 30 days`}
              tone="emerald"
            />
          </section>

          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-200">
              {error}
            </div>
          )}

          {!plan ? (
            <GlassCard className="p-12 text-center space-y-4 border-dashed">
              <p className="text-base font-semibold text-slate-900 dark:text-white">No daily plan generated yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Click below to build today’s 8-module plan covering DM setting, discovery, objections, voice delivery, closing, English fluency, a daily challenge, and performance review.
              </p>
              <GlassButton variant="primary" size="md" disabled={isGenerating} onClick={handleGenerate}>
                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <GraduationCap className="w-4 h-4" />}
                Create today’s training plan
              </GlassButton>
            </GlassCard>
          ) : (
            <div className="space-y-6">
              <LiquidGlassPanel accent="violet" className="p-5 space-y-1">
                <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
                  Today’s focus · {plan.dateKey} · Goal: {plan.dailyGoalMinutes} min
                </p>
                <p className="text-sm text-slate-900 dark:text-white leading-relaxed">{plan.focusSummary}</p>
              </LiquidGlassPanel>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {plan.modules.map((mod) => (
                  <GlassCard
                    key={mod.id}
                    elevated
                    lift={!mod.completed}
                    className={`p-5 flex flex-col justify-between gap-4 ${
                      mod.completed ? 'bg-emerald-500/8 dark:bg-emerald-500/10 border-emerald-500/30' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-[11px] font-medium text-violet-600 dark:text-violet-400">
                          {mod.category} · {mod.durationMinutes} min
                        </p>
                        <h3
                          className={`text-sm font-semibold ${
                            mod.completed
                              ? 'text-emerald-700 dark:text-emerald-200 line-through'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {mod.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{mod.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleModule(mod.id)}
                        aria-label={mod.completed ? 'Mark incomplete' : 'Mark complete'}
                        className="p-1 text-slate-400 hover:text-emerald-500 cursor-pointer shrink-0"
                      >
                        {mod.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 dark:border-white/[0.06]">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">Focus: {mod.focusSkill}</span>
                      <button
                        type="button"
                        onClick={() => onNavigate(mod.targetRoute)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 dark:text-violet-300 hover:underline cursor-pointer"
                      >
                        Open drill
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </GlassCard>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

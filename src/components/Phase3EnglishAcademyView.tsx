import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Globe2,
  Languages,
  MessageSquare,
} from 'lucide-react';
import { SessionConfig } from '../types';
import {
  EnglishLevel,
  EnglishTrack,
  Phase3EnglishProgress,
  Phase3SessionRecord,
} from '../types/phase3English';
import { GlassCard } from './ui';
import { TracksAndLevelsTab } from './phase3/TracksAndLevelsTab';
import { DailyTrainingTab } from './phase3/DailyTrainingTab';
import { ConversationCoachTab } from './phase3/ConversationCoachTab';
import { AccentComparisonTab } from './phase3/AccentComparisonTab';
import { EnglishProgressTab } from './phase3/EnglishProgressTab';

type Phase3Tab = 'curriculum' | 'daily' | 'simulator' | 'compare' | 'progress';

interface Phase3EnglishAcademyViewProps {
  progress: Phase3EnglishProgress;
  onSaveProgress: (next: Phase3EnglishProgress) => void;
  onStartLiveVoice: (config: SessionConfig) => void;
}

export const Phase3EnglishAcademyView: React.FC<Phase3EnglishAcademyViewProps> = ({
  progress,
  onSaveProgress,
  onStartLiveVoice,
}) => {
  const [activeTab, setActiveTab] = useState<Phase3Tab>('curriculum');
  const track = progress.selectedTrack;
  const level = progress.selectedLevel;

  const summary = useMemo(() => {
    const modulesDone =
      progress.completedBritishModules.length + progress.completedAmericanModules.length;
    const avgScore =
      progress.sessionRecords.length > 0
        ? Math.round(
            progress.sessionRecords.reduce((a, b) => a + b.overallScore, 0) /
              progress.sessionRecords.length
          )
        : null;
    return {
      modulesDone,
      drillsDone: progress.completedDailyDrills.length,
      comparisonsDone: progress.practicedComparisons.length,
      avgScore,
    };
  }, [progress]);

  const toggleId = (arr: string[], id: string) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  const handleSelectTrack = (nextTrack: EnglishTrack) => {
    onSaveProgress({ ...progress, selectedTrack: nextTrack, lastUpdatedAt: new Date().toISOString() });
  };

  const handleSelectLevel = (nextLevel: EnglishLevel) => {
    onSaveProgress({ ...progress, selectedLevel: nextLevel, lastUpdatedAt: new Date().toISOString() });
  };

  const handleToggleTrackModule = (targetTrack: EnglishTrack, moduleId: string) => {
    if (targetTrack === 'american') {
      onSaveProgress({
        ...progress,
        completedAmericanModules: toggleId(progress.completedAmericanModules, moduleId),
        lastUpdatedAt: new Date().toISOString(),
      });
    } else {
      onSaveProgress({
        ...progress,
        completedBritishModules: toggleId(progress.completedBritishModules, moduleId),
        lastUpdatedAt: new Date().toISOString(),
      });
    }
  };

  const handleToggleLevelDone = (lvl: EnglishLevel) => {
    const exists = progress.completedLevels.includes(lvl);
    onSaveProgress({
      ...progress,
      completedLevels: exists
        ? progress.completedLevels.filter((x) => x !== lvl)
        : [...progress.completedLevels, lvl],
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const handleCompleteDrill = (drillId: string) => {
    const already = progress.completedDailyDrills.some((d) => d.drillId === drillId);
    if (already) return;
    onSaveProgress({
      ...progress,
      completedDailyDrills: [
        ...progress.completedDailyDrills,
        { drillId, track, completedAt: new Date().toISOString() },
      ],
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const handleMarkComparison = (id: string) => {
    if (progress.practicedComparisons.includes(id)) return;
    onSaveProgress({
      ...progress,
      practicedComparisons: [...progress.practicedComparisons, id],
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const handleRecordSession = (record: Phase3SessionRecord) => {
    onSaveProgress({
      ...progress,
      sessionRecords: [...progress.sessionRecords, record].slice(-100),
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const tabs: { id: Phase3Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'curriculum', label: 'Tracks & Levels', icon: BookOpen },
    { id: 'daily', label: 'Daily Training', icon: CalendarCheck },
    { id: 'simulator', label: 'Conversation & Coach', icon: MessageSquare },
    { id: 'compare', label: 'Accent Comparison', icon: Languages },
    { id: 'progress', label: 'Progress', icon: BarChart3 },
  ];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <GlassCard className="p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              <Globe2 className="w-4 h-4" />
              <span>Phase 3 Communication Academy</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Global English &amp; Native-Style Communication Academy
            </h1>
            <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
              Dedicated British and American English tracks across six levels, daily speaking and
              listening drills, natural conversation partners, live/full-review coaching, and side-by-side
              accent comparison built on real measured progress.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 lg:gap-6 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200/80 pt-4 lg:pt-0 lg:pl-6">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Modules
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.modulesDone}/20
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Daily Drills
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.drillsDone}/9
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Recorded
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.comparisonsDone}/10
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Avg Score
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.avgScore === null ? '—' : `${summary.avgScore}%`}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-t border-slate-200/70 pt-4">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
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

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-xl border border-slate-200/85 bg-white/75 p-0.5">
              {(['british', 'american'] as EnglishTrack[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleSelectTrack(t)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    track === t ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {t === 'british' ? 'British' : 'American'}
                </button>
              ))}
            </div>

            <select
              aria-label="Active learning level"
              value={level}
              onChange={(e) => handleSelectLevel(Number(e.target.value) as EnglishLevel)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200/85 bg-white/80 text-xs font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
            >
              <option value={1}>L1 Beginner</option>
              <option value={2}>L2 Elementary</option>
              <option value={3}>L3 Intermediate</option>
              <option value={4}>L4 Upper Int.</option>
              <option value={5}>L5 Advanced</option>
              <option value={6}>L6 Expert</option>
            </select>
          </div>
        </div>
      </GlassCard>

      {activeTab === 'curriculum' ? (
        <TracksAndLevelsTab
          track={track}
          level={level}
          completedBritish={progress.completedBritishModules}
          completedAmerican={progress.completedAmericanModules}
          completedLevels={progress.completedLevels}
          onToggleTrackModule={handleToggleTrackModule}
          onSelectLevel={handleSelectLevel}
          onToggleLevelDone={handleToggleLevelDone}
        />
      ) : null}

      {activeTab === 'daily' ? (
        <DailyTrainingTab
          track={track}
          level={level}
          completedDailyDrills={progress.completedDailyDrills}
          onCompleteDrill={handleCompleteDrill}
          onRecordSession={handleRecordSession}
        />
      ) : null}

      {activeTab === 'simulator' ? (
        <ConversationCoachTab
          track={track}
          level={level}
          onStartLiveVoice={onStartLiveVoice}
          onRecordSession={handleRecordSession}
        />
      ) : null}

      {activeTab === 'compare' ? (
        <AccentComparisonTab
          practicedIds={progress.practicedComparisons}
          onMarkPracticed={handleMarkComparison}
        />
      ) : null}

      {activeTab === 'progress' ? <EnglishProgressTab progress={progress} /> : null}
    </div>
  );
};

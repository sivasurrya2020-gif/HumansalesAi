import React, { useMemo, useState } from 'react';
import { Compass, Handshake, ShieldAlert, ShieldCheck } from 'lucide-react';
import { OPEN_ENDED_LESSONS } from '../data/discoveryMasteryData';
import { NEGOTIATION_LESSONS } from '../data/negotiationMasterclassData';
import { PERSUASION_LESSONS } from '../data/persuasionAcademyData';
import {
  PersuasionAttempt,
  Phase2MasteryProgress,
  Phase2RoleplayRecord,
  QuestionBuilderAttempt,
} from '../types/phase2Mastery';
import { GlassCard } from './ui';
import { DiscoveryMasteryTab } from './phase2/DiscoveryMasteryTab';
import { NegotiationMasterclassTab } from './phase2/NegotiationMasterclassTab';
import { EthicalPersuasionTab } from './phase2/EthicalPersuasionTab';
import { ObjectionSimulatorTab } from './phase2/ObjectionSimulatorTab';

type Phase2Tab = 'discovery' | 'negotiation' | 'persuasion' | 'objections';

interface Phase2MasteryAcademyViewProps {
  progress: Phase2MasteryProgress;
  onSaveProgress: (next: Phase2MasteryProgress) => void;
}

export const Phase2MasteryAcademyView: React.FC<Phase2MasteryAcademyViewProps> = ({
  progress,
  onSaveProgress,
}) => {
  const [activeTab, setActiveTab] = useState<Phase2Tab>('discovery');

  const summary = useMemo(() => {
    const totalLessons =
      OPEN_ENDED_LESSONS.length + NEGOTIATION_LESSONS.length + PERSUASION_LESSONS.length;
    const completedLessons =
      progress.completedDiscoveryLessons.length +
      progress.completedNegotiationLessons.length +
      progress.completedPersuasionLessons.length;

    const scoredRoleplays = progress.roleplayRecords.map((r) => r.overallScore);
    const avgRoleplayScore =
      scoredRoleplays.length > 0
        ? Math.round(scoredRoleplays.reduce((a, b) => a + b, 0) / scoredRoleplays.length)
        : null;

    return {
      completedLessons,
      totalLessons,
      questionDrills: progress.questionAttempts.length,
      persuasionDrills: progress.persuasionAttempts.length,
      avgRoleplayScore,
    };
  }, [progress]);

  const toggleId = (list: string[], id: string) =>
    list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

  const handleToggleDiscoveryLesson = (lessonId: string) => {
    onSaveProgress({
      ...progress,
      completedDiscoveryLessons: toggleId(progress.completedDiscoveryLessons, lessonId),
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const handleToggleNegotiationLesson = (lessonId: string) => {
    onSaveProgress({
      ...progress,
      completedNegotiationLessons: toggleId(progress.completedNegotiationLessons, lessonId),
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const handleTogglePersuasionLesson = (lessonId: string) => {
    onSaveProgress({
      ...progress,
      completedPersuasionLessons: toggleId(progress.completedPersuasionLessons, lessonId),
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const handleRecordQuestionAttempt = (attempt: QuestionBuilderAttempt) => {
    onSaveProgress({
      ...progress,
      questionAttempts: [...progress.questionAttempts, attempt].slice(-120),
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const handleRecordPersuasionAttempt = (attempt: PersuasionAttempt) => {
    onSaveProgress({
      ...progress,
      persuasionAttempts: [...progress.persuasionAttempts, attempt].slice(-120),
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const handleRecordRoleplay = (record: Phase2RoleplayRecord) => {
    onSaveProgress({
      ...progress,
      roleplayRecords: [...progress.roleplayRecords, record].slice(-80),
      lastUpdatedAt: new Date().toISOString(),
    });
  };

  const tabs: { id: Phase2Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'discovery', label: 'Discovery Mastery', icon: Compass },
    { id: 'negotiation', label: 'Negotiation Masterclass', icon: Handshake },
    { id: 'persuasion', label: 'Ethical Persuasion', icon: ShieldCheck },
    { id: 'objections', label: 'Objection Simulator', icon: ShieldAlert },
  ];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <GlassCard className="p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              <Compass className="w-4 h-4" />
              <span>Phase 2 Mastery Academy</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Discovery, Negotiation &amp; Persuasion Mastery
            </h1>
            <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
              Interactive question building, 16-topic commercial negotiation with adaptive AI
              buyers, zero-manipulation ethical persuasion, and multi-motivation objection handling
              with 8-metric evidence-based scoring.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 lg:gap-6 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200/80 pt-4 lg:pt-0 lg:pl-6">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Lessons
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.completedLessons}/{summary.totalLessons}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Questions
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.questionDrills}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Persuasion
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.persuasionDrills}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                Roleplay Avg
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                {summary.avgRoleplayScore === null ? '—' : `${summary.avgRoleplayScore}%`}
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

      {activeTab === 'discovery' ? (
        <DiscoveryMasteryTab
          completedLessons={progress.completedDiscoveryLessons}
          questionAttempts={progress.questionAttempts}
          onToggleLesson={handleToggleDiscoveryLesson}
          onRecordQuestionAttempt={handleRecordQuestionAttempt}
        />
      ) : null}

      {activeTab === 'negotiation' ? (
        <NegotiationMasterclassTab
          completedLessons={progress.completedNegotiationLessons}
          roleplayRecords={progress.roleplayRecords}
          onToggleLesson={handleToggleNegotiationLesson}
          onRecordRoleplay={handleRecordRoleplay}
        />
      ) : null}

      {activeTab === 'persuasion' ? (
        <EthicalPersuasionTab
          completedLessons={progress.completedPersuasionLessons}
          persuasionAttempts={progress.persuasionAttempts}
          onToggleLesson={handleTogglePersuasionLesson}
          onRecordAttempt={handleRecordPersuasionAttempt}
        />
      ) : null}

      {activeTab === 'objections' ? (
        <ObjectionSimulatorTab
          roleplayRecords={progress.roleplayRecords}
          onRecordRoleplay={handleRecordRoleplay}
        />
      ) : null}
    </div>
  );
};

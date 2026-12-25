import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Handshake } from 'lucide-react';
import {
  NEGOTIATION_LESSONS,
  NEGOTIATION_SCENARIOS,
} from '../../data/negotiationMasterclassData';
import { MasteryTier, Phase2RoleplayRecord } from '../../types/phase2Mastery';
import { GlassCard } from '../ui';
import { AdaptiveRoleplayStage } from './AdaptiveRoleplayStage';

interface NegotiationMasterclassTabProps {
  completedLessons: string[];
  roleplayRecords: Phase2RoleplayRecord[];
  onToggleLesson: (lessonId: string) => void;
  onRecordRoleplay: (record: Phase2RoleplayRecord) => void;
}

const TIERS: (MasteryTier | 'All')[] = ['All', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];

export const NegotiationMasterclassTab: React.FC<NegotiationMasterclassTabProps> = ({
  completedLessons,
  roleplayRecords,
  onToggleLesson,
  onRecordRoleplay,
}) => {
  const [subTab, setSubTab] = useState<'lessons' | 'roleplay'>('lessons');
  const [tierFilter, setTierFilter] = useState<MasteryTier | 'All'>('All');
  const [activeScenarioId, setActiveScenarioId] = useState(NEGOTIATION_SCENARIOS[0].id);

  const visibleLessons = useMemo(
    () =>
      tierFilter === 'All'
        ? NEGOTIATION_LESSONS
        : NEGOTIATION_LESSONS.filter((l) => l.tier === tierFilter),
    [tierFilter]
  );

  const activeScenario =
    NEGOTIATION_SCENARIOS.find((s) => s.id === activeScenarioId) || NEGOTIATION_SCENARIOS[0];

  const bestScore = (scenarioId: string) => {
    const matches = roleplayRecords.filter((r) => r.scenarioId === scenarioId);
    if (matches.length === 0) return null;
    return Math.max(...matches.map((m) => m.overallScore));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('lessons')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            subTab === 'lessons'
              ? 'bg-[#0F172A] text-white border-[#0F172A]'
              : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          16-Topic Masterclass ({completedLessons.length}/{NEGOTIATION_LESSONS.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('roleplay')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            subTab === 'roleplay'
              ? 'bg-[#0F172A] text-white border-[#0F172A]'
              : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
          }`}
        >
          <Handshake className="w-3.5 h-3.5" />
          Adaptive AI Roleplay ({NEGOTIATION_SCENARIOS.length} scenarios)
        </button>
      </div>

      {subTab === 'lessons' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {TIERS.map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  tierFilter === tier
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            {visibleLessons.map((lesson) => {
              const done = completedLessons.includes(lesson.id);
              return (
                <GlassCard key={lesson.id} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-[#64748B]">
                          <span className="font-mono font-semibold tabular-nums">
                            {String(lesson.order).padStart(2, '0')}
                          </span>
                          <span className="font-semibold text-[#2563EB]">{lesson.tier}</span>
                        </div>
                        <h3 className="font-display text-base font-bold text-[#0F172A]">
                          {lesson.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleLesson(lesson.id)}
                        className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 cursor-pointer ${
                          done ? 'text-emerald-700' : 'text-[#64748B] hover:text-[#2563EB]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {done ? 'Done' : 'Complete'}
                      </button>
                    </div>

                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                      {lesson.summary}
                    </p>

                    <ul className="space-y-1 text-xs text-[#334155]">
                      {lesson.keyConcepts.map((c, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-[#2563EB] font-bold">·</span>
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="rounded-xl border border-[#BFDBFE]/80 bg-[#EFF6FF]/65 p-3 text-xs text-[#1E3A8A]">
                      <span className="font-semibold">Example: </span>
                      {lesson.realExample}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200/70 text-xs">
                    <div className="space-y-1">
                      <p className="font-semibold text-emerald-700">Do</p>
                      {lesson.doThis.map((d, i) => (
                        <p key={i} className="text-[#334155]">
                          · {d}
                        </p>
                      ))}
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold text-rose-700">Avoid</p>
                      {lesson.avoidThis.map((a, i) => (
                        <p key={i} className="text-[#334155]">
                          · {a}
                        </p>
                      ))}
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <GlassCard className="p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] px-1">
              Select Negotiation Scenario
            </p>
            <div className="space-y-1.5">
              {NEGOTIATION_SCENARIOS.map((sc) => {
                const best = bestScore(sc.id);
                const selected = sc.id === activeScenarioId;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveScenarioId(sc.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                      selected
                        ? 'bg-[#EFF6FF] border-[#93C5FD]'
                        : 'bg-white/65 border-slate-200/75 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#2563EB]">{sc.tier}</span>
                      {best !== null ? (
                        <span className="font-mono font-bold text-emerald-700 tabular-nums">
                          Best {best}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs font-bold text-[#0F172A]">{sc.title}</p>
                    <p className="text-[11px] text-[#64748B]">{sc.buyerName} · {sc.listedPrice}</p>
                  </button>
                );
              })}
            </div>
          </GlassCard>

          <div className="lg:col-span-2">
            <AdaptiveRoleplayStage scenario={activeScenario} onScored={onRecordRoleplay} />
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  OBJECTION_CATEGORIES,
  OBJECTION_SCENARIOS,
} from '../../data/objectionSimulatorData';
import { Phase2RoleplayRecord } from '../../types/phase2Mastery';
import { GlassCard } from '../ui';
import { AdaptiveRoleplayStage } from './AdaptiveRoleplayStage';

interface ObjectionSimulatorTabProps {
  roleplayRecords: Phase2RoleplayRecord[];
  onRecordRoleplay: (record: Phase2RoleplayRecord) => void;
}

export const ObjectionSimulatorTab: React.FC<ObjectionSimulatorTabProps> = ({
  roleplayRecords,
  onRecordRoleplay,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(OBJECTION_CATEGORIES[0]);

  const variants = useMemo(
    () => OBJECTION_SCENARIOS.filter((s) => s.objectionLabel === selectedCategory),
    [selectedCategory]
  );

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(variants[0]?.id || OBJECTION_SCENARIOS[0].id);

  const activeScenario =
    variants.find((v) => v.id === selectedScenarioId) || variants[0] || OBJECTION_SCENARIOS[0];

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    const first = OBJECTION_SCENARIOS.find((s) => s.objectionLabel === cat);
    if (first) setSelectedScenarioId(first.id);
  };

  const bestScore = (scenarioId: string) => {
    const matches = roleplayRecords.filter((r) => r.scenarioId === scenarioId);
    if (matches.length === 0) return null;
    return Math.max(...matches.map((m) => m.overallScore));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {OBJECTION_CATEGORIES.map((cat) => {
          const active = cat === selectedCategory;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <GlassCard className="p-4 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] px-1">
            Distinct Prospect Motivations
          </p>
          <p className="text-xs text-[#64748B] px-1 leading-relaxed">
            The same objection has very different causes depending on the buyer. Choose a scenario
            — the hidden motivation is revealed after you score the conversation.
          </p>
          <div className="space-y-2 pt-1">
            {variants.map((sc, idx) => {
              const selected = sc.id === activeScenario.id;
              const best = bestScore(sc.id);
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedScenarioId(sc.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                    selected
                      ? 'bg-[#EFF6FF] border-[#93C5FD]'
                      : 'bg-white/65 border-slate-200/75 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#2563EB]">
                      Motivation {idx + 1} · {sc.tier}
                    </span>
                    {best !== null ? (
                      <span className="font-mono font-bold text-emerald-700 tabular-nums">
                        Best {best}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs font-bold text-[#0F172A]">{sc.buyerName}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {sc.buyerRole} · {sc.industry}
                  </p>
                </button>
              );
            })}
          </div>
        </GlassCard>

        <div className="lg:col-span-2">
          <AdaptiveRoleplayStage scenario={activeScenario} onScored={onRecordRoleplay} />
        </div>
      </div>
    </div>
  );
};

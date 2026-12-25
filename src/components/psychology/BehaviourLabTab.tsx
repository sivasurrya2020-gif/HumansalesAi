import React, { useState } from 'react';
import { CheckCircle2, MessageSquare, RotateCcw } from 'lucide-react';
import { BEHAVIOUR_MODULES, BEHAVIOUR_SCENARIOS } from '../../data/behaviourLabData';
import { BehaviourPracticeRecord } from '../../types/psychologyAcademy';
import { GlassButton, GlassCard } from '../ui';

interface BehaviourLabTabProps {
  practices: BehaviourPracticeRecord[];
  onRecordPractice: (record: BehaviourPracticeRecord) => void;
}

export const BehaviourLabTab: React.FC<BehaviourLabTabProps> = ({
  practices,
  onRecordPractice,
}) => {
  const [activeScenarioId, setActiveScenarioId] = useState(BEHAVIOUR_SCENARIOS[0].id);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [expandedModuleId, setExpandedModuleId] = useState<string>(BEHAVIOUR_MODULES[0].id);

  const scenario =
    BEHAVIOUR_SCENARIOS.find((s) => s.id === activeScenarioId) || BEHAVIOUR_SCENARIOS[0];
  const chosenOption = scenario.options.find((o) => o.id === selectedOptionId) || null;

  const bestForScenario = (id: string) => {
    const matches = practices.filter((p) => p.scenarioId === id);
    if (matches.length === 0) return null;
    return Math.max(...matches.map((m) => m.score));
  };

  const handleChoose = (optionId: string, score: number) => {
    setSelectedOptionId(optionId);
    onRecordPractice({
      scenarioId: scenario.id,
      optionId,
      score,
      completedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-8">
      {/* Interactive Personality Scenario Trainer */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            Interactive personality scenarios
          </h2>
          <p className="text-xs sm:text-sm text-[#475569]">
            Practice responding to distinct buyer styles. Interpretations are always framed as
            possibilities — never certainty about private emotions or honesty.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Scenario selector list */}
          <div className="space-y-2.5">
            {BEHAVIOUR_SCENARIOS.map((s) => {
              const isActive = s.id === scenario.id;
              const best = bestForScenario(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveScenarioId(s.id);
                    setSelectedOptionId(null);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white/85 border-[#2563EB]/35 shadow-[0_10px_28px_-10px_rgba(37,99,235,0.2)]'
                      : 'hs-glass hover:bg-white/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                    <span className="font-semibold text-[#2563EB]">{s.personality}</span>
                    {best !== null && (
                      <span className="font-mono tabular-nums text-[#059669] font-semibold">
                        Best {best}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[#0F172A] leading-snug">{s.title}</p>
                  <p className="text-[11px] text-[#64748B] mt-1">{s.skillFocus}</p>
                </button>
              );
            })}
          </div>

          {/* Active scenario stage */}
          <GlassCard className="lg:col-span-2 p-6 space-y-5">
            <div className="space-y-1.5 border-b border-white/80 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                <span className="font-semibold text-[#2563EB]">{scenario.personality}</span>
                <span aria-hidden="true">·</span>
                <span>{scenario.skillFocus}</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">{scenario.title}</h3>
              <p className="text-xs text-[#475569] leading-relaxed">{scenario.context}</p>
            </div>

            <div className="p-4 rounded-2xl bg-white/78 border border-white/90 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                <MessageSquare className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Prospect says</span>
              </div>
              <p className="text-sm text-[#0F172A] leading-relaxed">
                &ldquo;{scenario.buyerOpening}&rdquo;
              </p>
              <p className="text-[11px] text-[#64748B] pt-1">
                Observable cue: {scenario.neutralObservation}
              </p>
            </div>

            {!chosenOption ? (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#0F172A]">Choose your response:</p>
                {scenario.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChoose(opt.id, opt.score)}
                    className="w-full text-left p-4 rounded-2xl bg-white/65 hover:bg-white/90 border border-white/90 transition-all cursor-pointer space-y-1"
                  >
                    <p className="text-xs font-semibold text-[#2563EB]">{opt.label}</p>
                    <p className="text-sm text-[#0F172A] leading-relaxed">
                      &ldquo;{opt.repLine}&rdquo;
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-4 animate-fade-in">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-[#2563EB]/10 to-[#4F46E5]/10 border border-[#2563EB]/20 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1E3A8A]">Your response</span>
                    <span className="text-xs font-mono font-bold tabular-nums text-[#0F172A]">
                      {chosenOption.score}/100
                    </span>
                  </div>
                  <p className="text-sm text-[#0F172A]">&ldquo;{chosenOption.repLine}&rdquo;</p>
                </div>

                <div className="p-4 rounded-2xl bg-white/80 border border-white/90 space-y-1">
                  <span className="text-xs font-semibold text-[#0F172A]">Prospect reply</span>
                  <p className="text-sm text-[#0F172A]">&ldquo;{chosenOption.buyerReaction}&rdquo;</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-white/65 border border-white/85 space-y-1">
                    <p className="font-semibold text-[#0F172A]">Possible interpretation</p>
                    <p className="text-[#475569] leading-relaxed">
                      {chosenOption.possibleInterpretation}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/65 border border-white/85 space-y-1">
                    <p className="font-semibold text-[#0F172A]">Alternative explanation</p>
                    <p className="text-[#475569] leading-relaxed">
                      {chosenOption.alternativeExplanation}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/80">
                  <div className="flex items-center gap-2 text-xs text-[#059669]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{chosenOption.coachingNote}</span>
                  </div>
                  <GlassButton
                    variant="glass"
                    size="sm"
                    onClick={() => setSelectedOptionId(null)}
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Try another option
                  </GlassButton>
                </div>
              </div>
            )}
          </GlassCard>
        </div>
      </div>

      {/* 12 Core Human Behaviour Modules */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            12 Human behaviour competencies
          </h2>
          <p className="text-xs sm:text-sm text-[#475569]">
            Explore practical guidance, observable cues, and balanced phrasing for every core skill.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {BEHAVIOUR_MODULES.map((mod) => {
            const expanded = expandedModuleId === mod.id;
            return (
              <GlassCard key={mod.id} className="p-5 space-y-3">
                <button
                  type="button"
                  onClick={() => setExpandedModuleId(expanded ? '' : mod.id)}
                  className="w-full text-left space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">{mod.title}</h3>
                    <span className="text-xs text-[#2563EB] font-medium">
                      {expanded ? 'Hide' : 'Open'}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">{mod.summary}</p>
                </button>

                {expanded && (
                  <div className="space-y-3 pt-3 border-t border-white/80 text-xs animate-fade-in">
                    <div>
                      <p className="font-semibold text-[#0F172A]">Core principle</p>
                      <p className="text-[#475569] mt-0.5 leading-relaxed">{mod.corePrinciple}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#0F172A]">Observable signals</p>
                      <ul className="mt-1 space-y-1 text-[#475569]">
                        {mod.observableSignals.map((sig, i) => (
                          <li key={i}>· {sig}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-[#059669]">Try saying</p>
                      <ul className="mt-1 space-y-1 text-[#334155]">
                        {mod.trySaying.map((line, i) => (
                          <li key={i}>&ldquo;{line}&rdquo;</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-[#BE123C]">Avoid</p>
                      <ul className="mt-1 space-y-1 text-[#64748B]">
                        {mod.avoidSaying.map((line, i) => (
                          <li key={i}>&ldquo;{line}&rdquo;</li>
                        ))}
                      </ul>
                    </div>
                    <p className="pt-2 border-t border-white/75 text-[#1E3A8A] font-medium">
                      Practice: {mod.practicePrompt}
                    </p>
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      </div>
    </div>
  );
};

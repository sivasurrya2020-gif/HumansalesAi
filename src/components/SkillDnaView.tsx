import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { NavRoute, SavedSession } from '../types';
import { computeSkillDna } from '../utils/conversationIntel';
import { usePerformanceTier } from './three/PerformanceTierContext';
import { GlassCard, GlassChartContainer, GlassModuleHero, InteractiveBarChart, LiquidGlassPanel } from './ui';

const SkillDnaModel = lazy(() =>
  import('./three/SkillDnaModel').then((m) => ({ default: m.SkillDnaModel }))
);

function useIsDarkTheme(explicit?: boolean): boolean {
  const [dark, setDark] = useState<boolean>(() =>
    explicit !== undefined
      ? explicit
      : typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  useEffect(() => {
    if (explicit !== undefined) {
      setDark(explicit);
      return;
    }
    const update = () => setDark(document.documentElement.classList.contains('dark'));
    update();
    const obs = new MutationObserver(update);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, [explicit]);
  return dark;
}

interface SkillDnaViewProps {
  sessions: SavedSession[];
  onNavigate: (route: NavRoute) => void;
  isDark?: boolean;
}

export const SkillDnaView: React.FC<SkillDnaViewProps> = ({ sessions, onNavigate, isDark }) => {
  const { tier } = usePerformanceTier();
  const darkTheme = useIsDarkTheme(isDark);
  const dna = useMemo(() => computeSkillDna(sessions), [sessions]);

  const dnaModelInput = useMemo(
    () => dna.dimensions.map((d) => ({ label: d.label, score: d.score })),
    [dna.dimensions]
  );

  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 118;
  const count = dna.dimensions.length;

  const points = dna.dimensions.map((d, idx) => {
    const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
    const val = d.score ?? 0;
    const r = (val / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      lx: cx + (maxR + 30) * Math.cos(angle),
      ly: cy + (maxR + 22) * Math.sin(angle),
      ax: cx + maxR * Math.cos(angle),
      ay: cy + maxR * Math.sin(angle),
      dim: d,
    };
  });

  const polygonPoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Elite Sales Training · Computed Strictly From Saved Session Evidence"
        title="Sales IQ & Skill DNA"
        description="Interactive 3D skill helix paired with your measured 12-dimension sales competency radar."
        rightSlot={
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">Sales IQ</p>
            <p className="font-mono text-4xl font-bold tabular-nums bg-gradient-to-r from-[#6366f1] via-[#818cf8] to-[#8b5cf6] bg-clip-text text-transparent">
              {dna.salesIq !== null ? dna.salesIq : '—'}
            </p>
          </div>
        }
      />

      {/* 3D Interactive Double-Helix + 2D Precision Radar */}
      <div className="grid lg:grid-cols-2 gap-6 items-stretch">
        <div className="rounded-2xl overflow-hidden bg-white dark:bg-[#050507] border border-slate-200/80 dark:border-white/[0.09] flex flex-col shadow-[0_14px_38px_-14px_rgba(15,23,42,0.18)] dark:shadow-[0_18px_46px_-18px_rgba(67,136,255,0.28)]">
          <div className="px-5 pt-5 pb-2 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">3D Skill DNA Helix</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Rung width maps directly to measured score · emerald ≥ 75
              </p>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Interactive
            </span>
          </div>
          <div className="relative h-72 sm:h-80 w-full">
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                  Loading 3D Skill DNA...
                </div>
              }
            >
              <SkillDnaModel
                tier={tier}
                isDark={darkTheme}
                dimensions={dnaModelInput}
                className="w-full h-full"
              />
            </Suspense>
          </div>
        </div>

        <LiquidGlassPanel className="p-5 flex flex-col items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full max-w-[340px]"
            role="img"
            aria-label="12-dimension Skill DNA radar chart"
          >
            {[0.25, 0.5, 0.75, 1].map((ring) => (
              <polygon
                key={ring}
                points={Array.from({ length: count }, (_, idx) => {
                  const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
                  const r = ring * maxR;
                  return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
                }).join(' ')}
                fill="none"
                stroke="currentColor"
                className="text-slate-200 dark:text-white/[0.09]"
                strokeWidth="1"
              />
            ))}
            {points.map((p) => (
              <line
                key={p.dim.key}
                x1={cx}
                y1={cy}
                x2={p.ax}
                y2={p.ay}
                stroke="currentColor"
                className="text-slate-200 dark:text-white/[0.08]"
                strokeWidth="1"
              />
            ))}
            <defs>
              <linearGradient id="hs-dna-radar-fill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.34" />
                <stop offset="50%" stopColor="#818cf8" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.36" />
              </linearGradient>
              <linearGradient id="hs-dna-radar-stroke" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#818cf8" />
                <stop offset="55%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
            <polygon
              points={polygonPoints}
              fill="url(#hs-dna-radar-fill)"
              stroke="url(#hs-dna-radar-stroke)"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            {points.map((p) => (
              <text
                key={`lbl-${p.dim.key}`}
                x={p.lx}
                y={p.ly}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-600 dark:fill-slate-400 text-[9px] font-medium"
              >
                {p.dim.label.split(' ')[0]}
              </text>
            ))}
          </svg>
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center mt-2">{dna.nextMilestone}</p>
        </LiquidGlassPanel>
      </div>

      <div className="grid lg:grid-cols-[1.25fr_0.75fr] gap-6 items-start">
        <GlassCard elevated className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">All 12 Skill Dimensions</h2>
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
            {dna.dimensions.map((d) => (
              <div key={d.key} className="flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-800 dark:text-slate-200 truncate">{d.label}</span>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">
                      {d.score !== null ? `${d.score}/100` : 'No data yet'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full hs-neu-inset overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        d.score !== null && d.score >= 75
                          ? 'bg-gradient-to-r from-[#10b981] to-[#818cf8]'
                          : 'bg-gradient-to-r from-[#6366f1] to-[#8b5cf6]'
                      }`}
                      style={{ width: `${d.score ?? 0}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(d.recommendedRoute)}
                  className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-white/[0.06] text-blue-600 dark:text-blue-400 cursor-pointer shrink-0"
                  title={`Practice ${d.label}`}
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </GlassCard>

        <div className="space-y-4 text-xs">
          <GlassCard className="p-4 space-y-1.5">
            <h3 className="font-semibold text-emerald-700 dark:text-emerald-400">Strengths</h3>
            {dna.strengths.length === 0 ? (
              <p className="text-slate-500 dark:text-slate-400">Complete sessions to reveal verified strengths.</p>
            ) : (
              dna.strengths.map((s) => (
                <p key={s.key} className="text-slate-700 dark:text-slate-300">
                  {s.label} · {s.score}/100
                </p>
              ))
            )}
          </GlassCard>
          <GlassCard className="p-4 space-y-1.5">
            <h3 className="font-semibold text-amber-700 dark:text-amber-400">Focus Next</h3>
            {dna.weaknesses.length === 0 ? (
              <p className="text-slate-500 dark:text-slate-400">No session evidence recorded yet.</p>
            ) : (
              dna.weaknesses.map((s) => (
                <p key={s.key} className="text-slate-700 dark:text-slate-300">
                  {s.label} · {s.score}/100
                </p>
              ))
            )}
          </GlassCard>
        </div>
      </div>

      {dna.timeline.length > 0 && (
        <GlassChartContainer title="Score Development Timeline" subtitle="Measured trajectory across saved sessions">
          <InteractiveBarChart
            data={dna.timeline.map((t) => ({ label: t.date, value: t.score }))}
            maxVal={100}
            barColor="blue"
          />
        </GlassChartContainer>
      )}
    </div>
  );
};


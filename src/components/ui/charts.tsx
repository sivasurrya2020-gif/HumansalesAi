import React, { useEffect, useMemo, useState } from 'react';

export interface ChartDatum {
  label: string;
  value: number;
  secondary?: string;
}

export interface RadarAxis {
  label: string;
  value: number; // 0-100
}

/** Smoothly animates a real numeric KPI value without inventing metrics. */
export const AnimatedCounter: React.FC<{
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
}> = ({ value, decimals = 0, suffix = '', prefix = '', durationMs = 520 }) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || durationMs <= 0) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const startVal = display;
    const delta = value - startVal;
    if (Math.abs(delta) < 0.01) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startVal + delta * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <span className="tabular-nums font-mono">
      {prefix}
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString('en-GB')}
      {suffix}
    </span>
  );
};

/** Gradient SVG Smooth Area Chart strictly driven by real database series. */
export const SmoothAreaChart: React.FC<{
  data: ChartDatum[];
  maxVal?: number;
  height?: number;
  strokeColor?: string;
  unit?: string;
  emptyText?: string;
}> = ({
  data,
  maxVal,
  height = 170,
  strokeColor = '#2563EB',
  unit = '',
  emptyText = 'Complete sessions to visualize your trend.',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (data.length === 0) {
    return (
      <div className="h-36 flex items-center justify-center text-xs text-slate-500 dark:text-[#94a3b8]">
        {emptyText}
      </div>
    );
  }

  const w = 540;
  const h = height;
  const padX = 24;
  const padTop = 18;
  const padBottom = 26;
  const peak = maxVal ?? Math.max(1, ...data.map((d) => d.value));

  const coords = data.map((d, i) => ({
    x: data.length === 1 ? w / 2 : padX + (i / (data.length - 1)) * (w - padX * 2),
    y: padTop + (1 - Math.max(0, Math.min(1, d.value / peak))) * (h - padTop - padBottom),
    datum: d,
  }));

  const buildSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  };

  const linePath = buildSmoothPath(coords);
  const baseline = h - padBottom;
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseline} L ${coords[0].x.toFixed(1)} ${baseline} Z`;
  const gradId = `hs-area-${strokeColor.replace('#', '')}`;

  const activePoint = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto overflow-visible" role="img" aria-label="Trend area chart">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((frac) => {
          const gy = padTop + frac * (h - padTop - padBottom);
          return (
            <line
              key={frac}
              x1={padX}
              x2={w - padX}
              y1={gy}
              y2={gy}
              stroke="currentColor"
              strokeDasharray="3 4"
              className="text-slate-200 dark:text-white/[0.08]"
              strokeWidth="1"
            />
          );
        })}

        <path d={areaPath} fill={`url(#${gradId})`} />
        <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" />

        {coords.map((pt, i) => (
          <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
            <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoverIdx === i ? 5 : 3.2}
              fill={hoverIdx === i ? '#F8FAFC' : strokeColor}
              stroke={hoverIdx === i ? '#818CF8' : strokeColor}
              strokeWidth={hoverIdx === i ? 2.5 : 1.5}
              className="transition-all duration-150"
            />
            <text
              x={pt.x}
              y={h - 6}
              textAnchor="middle"
              className="fill-slate-500 dark:fill-[#64748B] font-mono text-[10px]"
            >
              {pt.datum.label}
            </text>
          </g>
        ))}
      </svg>

      {activePoint && (
        <div
          className="absolute top-0 right-1 px-3 py-1 rounded-full bg-white/92 backdrop-blur-xl border border-white/90 text-[#0F172A] text-[11px] font-mono tabular-nums pointer-events-none shadow-[0_8px_24px_rgba(30,41,59,0.1)]"
        >
          {activePoint.datum.label}: <strong>{activePoint.datum.value}{unit}</strong>
          {activePoint.datum.secondary ? ` — ${activePoint.datum.secondary}` : ''}
        </div>
      )}
    </div>
  );
};

/** Interactive Bar Chart backed strictly by real records. */
export const InteractiveBarChart: React.FC<{
  data: ChartDatum[];
  maxVal?: number;
  unit?: string;
  barColor?: 'blue' | 'cyan' | 'emerald' | 'violet';
  emptyText?: string;
}> = ({
  data,
  maxVal,
  unit = '',
  barColor = 'blue',
  emptyText = 'No recorded data yet.',
}) => {
  if (data.length === 0) {
    return (
      <div className="h-32 flex items-center justify-center text-xs text-slate-500 dark:text-[#94a3b8]">
        {emptyText}
      </div>
    );
  }
  const peak = maxVal ?? Math.max(1, ...data.map((d) => d.value));
  const colorMap: Record<string, string> = {
    blue: 'from-[#2563EB] to-[#4F46E5]',
    cyan: 'from-[#2563EB] to-[#3B82F6]',
    emerald: 'from-[#059669] to-[#10B981]',
    violet: 'from-[#4F46E5] to-[#6366F1]',
  };

  return (
    <div className="flex items-end gap-2 sm:gap-3 h-36 pt-4">
      {data.map((d, i) => {
        const pct = d.value > 0 ? Math.max(10, Math.round((d.value / peak) * 100)) : 4;
        return (
          <div
            key={`${d.label}-${i}`}
            className="flex-1 flex flex-col items-center gap-1.5 min-w-0 group h-full justify-end"
            title={`${d.label}: ${d.value}${unit}${d.secondary ? ` — ${d.secondary}` : ''}`}
          >
            <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-[#94a3b8] group-hover:text-slate-900 dark:group-hover:text-[#f8fafc] transition-colors">
              {d.value > 0 ? `${d.value}${unit}` : '—'}
            </span>
            <div className="w-full max-w-[36px] flex-1 flex items-end">
              <div
                className={`w-full rounded-t-lg transition-all duration-500 ${
                  d.value > 0
                    ? `bg-gradient-to-t ${colorMap[barColor]} opacity-85 group-hover:opacity-100`
                    : 'bg-slate-200/80 dark:bg-white/[0.06]'
                }`}
                style={{ height: `${pct}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 dark:text-[#94a3b8] truncate max-w-full">
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/** Multi-axis Skill Radar Chart with Electric Blue -> Violet gradient fill and interactive hover tooltips. */
export const SkillRadarChart: React.FC<{
  axes: RadarAxis[];
  size?: number;
}> = ({ axes, size = 280 }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.33;
  const levels = [25, 50, 75, 100];
  const step = (Math.PI * 2) / Math.max(3, axes.length);

  const pointAt = (index: number, valuePct: number) => {
    const angle = -Math.PI / 2 + index * step;
    const r = (Math.max(0, Math.min(100, valuePct)) / 100) * radius;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  const dataPoints = axes.map((axis, i) => pointAt(i, axis.value));
  const polygonPath = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const active = hoverIdx !== null ? axes[hoverIdx] : null;

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[290px] h-auto"
        role="img"
        aria-label="Measured skill radar chart"
      >
        <defs>
          <linearGradient id="hs-radar-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.24" />
            <stop offset="55%" stopColor="#3B82F6" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.26" />
          </linearGradient>
          <linearGradient id="hs-radar-stroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="50%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </defs>

        {levels.map((lvl) => {
          const pts = axes.map((_, i) => pointAt(i, lvl));
          return (
            <polygon
              key={lvl}
              points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
              fill="none"
              className="stroke-slate-200 dark:stroke-white/[0.08]"
              strokeWidth="1"
            />
          );
        })}

        {axes.map((axis, i) => {
          const outer = pointAt(i, 100);
          const labelPt = pointAt(i, 126);
          return (
            <g key={axis.label}>
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                className="stroke-slate-200 dark:stroke-white/[0.08]"
                strokeWidth="1"
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className={`text-[10px] font-medium transition-colors ${
                  hoverIdx === i
                    ? 'fill-[#6366F1] dark:fill-[#818CF8]'
                    : 'fill-slate-600 dark:fill-[#94A3B8]'
                }`}
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        <polygon
          points={polygonPath}
          fill="url(#hs-radar-fill)"
          stroke="url(#hs-radar-stroke)"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />

        {dataPoints.map((p, i) => (
          <g
            key={axes[i].label}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === i ? 5 : 3.6}
              fill={hoverIdx === i ? '#4F46E5' : '#2563EB'}
              stroke="#FFFFFF"
              strokeWidth={hoverIdx === i ? 2.2 : 1.5}
              className="transition-all duration-150"
            />
          </g>
        ))}
      </svg>

      {active && (
        <div className="mt-1 px-3 py-1 rounded-full bg-white/92 backdrop-blur-xl border border-white/90 text-[#0F172A] text-[11px] font-mono tabular-nums shadow-[0_8px_24px_rgba(30,41,59,0.1)]">
          {active.label}: <strong>{active.value}/100</strong>
        </div>
      )}
    </div>
  );
};

/** 70-day Training Activity Heatmap derived strictly from real session dates. */
export const ActivityHeatmap: React.FC<{
  dates: string[];
  days?: number;
}> = ({ dates, days = 70 }) => {
  const [hoverDay, setHoverDay] = useState<{ label: string; count: number } | null>(null);

  const cells = useMemo(() => {
    const counts = new Map<string, number>();
    for (const iso of dates) {
      const key = (iso || '').slice(0, 10);
      if (key.length === 10) counts.set(key, (counts.get(key) || 0) + 1);
    }
    const list: { key: string; label: string; count: number }[] = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      list.push({ key, label, count: counts.get(key) || 0 });
    }
    return list;
  }, [dates, days]);

  const activeDays = cells.filter((c) => c.count > 0).length;

  const cellClass = (count: number) => {
    if (count === 0) return 'bg-white/60 border-white/80 shadow-[inset_1px_1px_3px_rgba(148,163,184,0.15)]';
    if (count === 1) return 'bg-[#2563EB]/25 border-[#2563EB]/20';
    if (count === 2) return 'bg-[#2563EB]/50 border-[#2563EB]/30';
    if (count === 3) return 'bg-[#4F46E5]/75 border-[#4F46E5]/40';
    return 'bg-[#059669] border-[#059669]/50 shadow-[0_0_8px_rgba(5,150,105,0.3)]';
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-10 sm:grid-cols-14 gap-1.5">
        {cells.map((cell) => (
          <button
            key={cell.key}
            type="button"
            onMouseEnter={() => setHoverDay({ label: cell.label, count: cell.count })}
            onMouseLeave={() => setHoverDay(null)}
            onFocus={() => setHoverDay({ label: cell.label, count: cell.count })}
            onBlur={() => setHoverDay(null)}
            aria-label={`${cell.label}: ${cell.count} ${cell.count === 1 ? 'session' : 'sessions'}`}
            className={`aspect-square rounded-[4px] border transition-transform duration-150 hover:scale-125 focus:scale-125 focus:outline-none cursor-pointer ${cellClass(cell.count)}`}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-[#94a3b8]">
        <span className="font-mono tabular-nums">
          {hoverDay
            ? `${hoverDay.label}: ${hoverDay.count} ${hoverDay.count === 1 ? 'session' : 'sessions'}`
            : `${activeDays} active ${activeDays === 1 ? 'day' : 'days'} in last ${days} days`}
        </span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span key={lvl} className={`w-2.5 h-2.5 rounded-[2px] border ${cellClass(lvl)}`} aria-hidden="true" />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
};

/** Multi-segment Donut Chart for proportions (talk/listen ratio, pipeline stages, etc.). */
export const DonutChart: React.FC<{
  segments: { label: string; value: number; color: string }[];
  centerValue: string;
  centerLabel?: string;
  size?: number;
}> = ({ segments, centerValue, centerLabel, size = 140 }) => {
  const total = segments.reduce((acc, s) => acc + Math.max(0, s.value), 0);
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  let accum = 0;

  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-slate-200/75 dark:text-white/[0.07]"
          />
          {total > 0 &&
            segments.map((seg, i) => {
              const frac = Math.max(0, seg.value) / total;
              const dash = frac * circ;
              const offset = -accum * circ;
              accum += frac;
              return (
                <circle
                  key={`${seg.label}-${i}`}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${dash} ${circ}`}
                  strokeDashoffset={offset}
                  strokeLinecap={segments.length === 1 ? 'round' : 'butt'}
                  style={{ transition: 'stroke-dasharray 500ms ease' }}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-[#f8fafc] leading-none">
            {centerValue}
          </span>
          {centerLabel && (
            <span className="text-[10px] text-slate-500 dark:text-[#94a3b8] mt-1">
              {centerLabel}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-1.5 text-xs min-w-[120px] flex-1">
        {segments.map((seg, i) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div key={i} className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-slate-700 dark:text-[#94a3b8] truncate">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} />
                {seg.label}
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-[#64748b]">
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Horizontal Funnel Chart for Discovery / CRM pipeline progression. */
export const FunnelChart: React.FC<{
  stages: { label: string; count: number; color?: string }[];
}> = ({ stages }) => {
  const peak = Math.max(1, ...stages.map((s) => s.count));
  return (
    <div className="space-y-2">
      {stages.map((st, idx) => {
        const pct = st.count > 0 ? Math.max(14, Math.round((st.count / peak) * 100)) : 8;
        const barColor =
          st.color ||
          ['#2563EB', '#3B82F6', '#4F46E5', '#6366F1', '#059669'][idx % 5];
        return (
          <div key={st.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-700 dark:text-[#94a3b8] truncate">{st.label}</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-[#64748b]">
                {st.count}
              </span>
            </div>
            <div className="h-3 rounded-full hs-neu-inset overflow-hidden flex items-center">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: barColor, opacity: st.count > 0 ? 0.9 : 0.2 }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Horizontal Comparison Bars (e.g., Original vs Replay score or Budget range). */
export const ComparisonBars: React.FC<{
  items: { label: string; value: number; max?: number; color: string; display?: string }[];
}> = ({ items }) => (
  <div className="space-y-3">
    {items.map((item) => {
      const max = item.max ?? 100;
      const pct = Math.max(0, Math.min(100, (item.value / max) * 100));
      return (
        <div key={item.label} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--hs-text-secondary)] font-medium">{item.label}</span>
            <span className="font-mono tabular-nums text-[var(--hs-text-primary)] font-semibold">
              {item.display ?? `${item.value}/${max}`}
            </span>
          </div>
          <div className="h-2.5 rounded-full hs-neu-inset overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${pct}%`, backgroundColor: item.color }}
            />
          </div>
        </div>
      );
    })}
  </div>
);

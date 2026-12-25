import React, { useMemo, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { ProgressStats, SavedSession, TrainingMode } from '../types';
import { formatMoney, getModeLabel } from '../data/constants';
import { Avatar } from './Avatar';
import { Button, EmptyState, ProgressBar } from './ui/primitives';
import {
  ActivityHeatmap,
  GlassButton,
  GlassCard,
  GlassChartContainer,
  GlassKPI,
  GlassModuleHero,
  InteractiveBarChart,
  LiquidGlassPanel,
  RadarAxis,
  SkillRadarChart,
  SmoothAreaChart,
} from './ui';

interface ProgressViewProps {
  stats: ProgressStats;
  sessions: SavedSession[];
  onOpenSession: (session: SavedSession) => void;
  onDeleteSession: (id: string) => void;
  onStartMode: (mode: TrainingMode) => void;
  onExportWorkspace?: () => void;
}


export const ProgressView: React.FC<ProgressViewProps> = ({
  stats,
  sessions,
  onOpenSession,
  onDeleteSession,
  onStartMode,
  onExportWorkspace,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | TrainingMode>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      if (filterMode !== 'all' && s.mode !== filterMode) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        (s.title || '').toLowerCase().includes(q) ||
        s.prospect.fullName.toLowerCase().includes(q) ||
        s.industry.toLowerCase().includes(q) ||
        s.personality.toLowerCase().includes(q) ||
        s.report.outcomeVerdict.toLowerCase().includes(q)
      );
    });
  }, [sessions, filterMode, query]);

  // Consistency: unique practice days in last 30 days
  const activeDays30 = useMemo(() => {
    const cutoff = Date.now() - 30 * 24 * 3600 * 1000;
    const set = new Set<string>();
    for (const s of sessions) {
      const ts = new Date(s.createdAt).getTime();
      if (!Number.isNaN(ts) && ts >= cutoff) {
        set.add((s.createdAt || '').slice(0, 10));
      }
    }
    return set.size;
  }, [sessions]);

  // Honest radar axes derived strictly from measured session category scores
  const radarAxes = useMemo<RadarAxis[]>(() => {
    const buckets: { label: string; keywords: string[]; values: number[] }[] = [
      { label: 'Discovery', keywords: ['discovery', 'question', 'qualif'], values: [] },
      { label: 'Objections', keywords: ['objection', 'price', 'pushback', 'resistance'], values: [] },
      { label: 'Rapport', keywords: ['rapport', 'empathy', 'trust', 'listening'], values: [] },
      { label: 'Closing', keywords: ['clos', 'book', 'cta', 'commit', 'ask'], values: [] },
      { label: 'Clarity', keywords: ['clarity', 'comm', 'natural', 'tonality', 'pace'], values: [] },
      { label: 'Control', keywords: ['control', 'frame', 'lead', 'structure', 'pace'], values: [] },
    ];
    for (const s of sessions) {
      for (const c of s.report?.categories || []) {
        const lower = (c.name || '').toLowerCase();
        for (const b of buckets) {
          if (b.keywords.some((k) => lower.includes(k))) {
            b.values.push(Math.max(0, Math.min(100, c.score * 10)));
          }
        }
      }
    }
    return buckets
      .filter((b) => b.values.length > 0)
      .map((b) => ({
        label: b.label,
        value: Math.round(b.values.reduce((sum, v) => sum + v, 0) / b.values.length),
      }));
  }, [sessions]);

  const moduleBreakdown = [
    { label: 'DM Setter', avg: stats.dmAverageScore, count: stats.dmSessionCount },
    { label: 'High Ticket Closer', avg: stats.closerAverageScore, count: stats.closerSessionCount },
    { label: 'Live Voice Call', avg: stats.liveCallAverageScore, count: stats.liveCallSessionCount },
    { label: 'Cold Calling', avg: stats.coldCallAverageScore, count: stats.coldCallSessionCount },
    { label: 'No Mercy Mode', avg: stats.noMercyAverageScore, count: stats.noMercySessionCount },
    { label: 'Competitor Mode', avg: stats.competitorAverageScore, count: stats.competitorSessionCount },
    { label: 'Tonality Trainer', avg: stats.tonalityAverageScore, count: stats.tonalitySessionCount },
    { label: 'Setter Audition', avg: stats.auditionAverageScore, count: stats.auditionSessionCount },
    { label: 'Negotiation Lab', avg: stats.negotiationAverageScore, count: stats.negotiationSessionCount },
    { label: 'Follow-up Mastery', avg: stats.followUpAverageScore, count: stats.followUpSessionCount },
    { label: 'English Fluency', avg: stats.englishAverageScore, count: stats.englishSessionCount },
    { label: 'Discovery Lab', avg: stats.discoveryLabAverageScore, count: stats.discoveryLabSessionCount },
    { label: 'Deal Rescue', avg: stats.dealRescueAverageScore, count: stats.dealRescueSessionCount },
    { label: 'Salary Negotiation', avg: stats.salaryNegAverageScore, count: stats.salaryNegSessionCount },
    { label: 'Interview Simulator', avg: stats.interviewAverageScore, count: stats.interviewSessionCount },
  ];

  const trend = stats.scoreTrend;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Performance Intelligence · Verified Session History"
        title="Performance Analytics"
        description="Real session results across every module — zero invented metrics or mock scores."
        rightSlot={
          onExportWorkspace ? (
            <GlassButton variant="glass" size="sm" onClick={onExportWorkspace}>
              Export Data (JSON)
            </GlassButton>
          ) : undefined
        }
      />

      {/* Top KPI row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassKPI
          label="Total sessions"
          value={stats.totalSessions}
          tone="blue"
          sublabel={`${stats.dailyStreak}d streak · ${stats.weeklySessionCount} this week`}
        />
        <GlassKPI
          label="Average score"
          value={stats.totalSessions > 0 ? stats.averageScore : '—'}
          suffix={stats.totalSessions > 0 ? '/100' : undefined}
          tone="emerald"
          sublabel={`7d: ${stats.weeklySessionCount > 0 ? stats.weeklyAverageScore : '—'} · 30d: ${stats.monthlySessionCount > 0 ? stats.monthlyAverageScore : '—'}`}
        />
        <GlassKPI
          label="30-day consistency"
          value={activeDays30}
          suffix="/30 days"
          tone="cyan"
          sublabel={`Career readiness: ${stats.totalSessions > 0 ? `${stats.careerReadinessScore}/100` : '—'}`}
        />
        <GlassKPI
          label="Bookings & closes"
          value={`${stats.successfulAppointments} / ${stats.simulatedSales}`}
          tone="violet"
          sublabel="Appointments / Deals won"
        />
      </section>

      {/* Score Trend + Skill Radar Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <GlassChartContainer
          className="lg:col-span-2"
          title="Score trend over time"
          subtitle={`Last ${trend.length} completed ${trend.length === 1 ? 'session' : 'sessions'} across all modules`}
        >
          <SmoothAreaChart
            data={trend.map((pt) => ({ label: pt.label, value: pt.score }))}
            maxVal={100}
            height={196}
            strokeColor="#6366f1"
            unit="/100"
            emptyText="Complete any simulator session to plot your real score progression."
          />
        </GlassChartContainer>

        <GlassCard elevated className="p-5 sm:p-6 space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Skill Radar</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Measured skill averages out of 100
            </p>
          </div>
          {radarAxes.length >= 3 ? (
            <SkillRadarChart axes={radarAxes} />
          ) : (
            <div className="py-10 text-center border border-dashed border-slate-200/80 dark:border-white/[0.1] rounded-xl px-4 space-y-1.5">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">Waiting for skill data</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Complete sessions covering at least 3 evaluated skill areas to draw your radar chart.
              </p>
            </div>
          )}
          {stats.weakestSkills.length > 0 && (
            <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.07] space-y-1.5">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Focus next</p>
              {stats.weakestSkills.slice(0, 2).map((sk) => (
                <div key={`w-${sk.name}`} className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-300 truncate pr-2">{sk.name}</span>
                  <span className="font-mono text-amber-600 dark:text-amber-400 tabular-nums shrink-0">{sk.averageScore}/10</span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </section>

      {/* 70-day Training Activity Heatmap */}
      <GlassChartContainer
        title="Training Activity Heatmap"
        subtitle="Real daily training cadence over the past 70 days"
        rightSlot={
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-[#94a3b8]">
            {activeDays30} active / 30d
          </span>
        }
      >
        <ActivityHeatmap dates={sessions.map((s) => s.createdAt || '')} days={70} />
      </GlassChartContainer>

      {/* Active Module Bar Comparison */}
      <GlassChartContainer
        title="Average Score by Active Module"
        subtitle="Only modules with completed sessions appear in this chart"
      >
        <InteractiveBarChart
          data={moduleBreakdown
            .filter((m) => m.count > 0)
            .map((m) => ({
              label: m.label.replace(' Simulator', '').replace(' Mastery', ''),
              value: m.avg,
              secondary: `${m.count} ${m.count === 1 ? 'session' : 'sessions'}`,
            }))}
          maxVal={100}
          barColor="cyan"
          emptyText="Complete sessions across modules to compare averages."
        />
      </GlassChartContainer>

      {/* Module Breakdown */}
      <LiquidGlassPanel className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Performance by training module</h2>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">15 tracked modules</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
          {moduleBreakdown.map((m) => (
            <div key={m.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-800 dark:text-slate-200">
                  {m.label} <span className="text-slate-400 dark:text-slate-500">({m.count})</span>
                </span>
                <span className="font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                  {m.count > 0 ? `${m.avg}/100` : '—'}
                </span>
              </div>
              <ProgressBar
                value={m.count > 0 ? Math.max(4, m.avg) : 0}
                tone={m.count === 0 ? 'slate' : m.avg >= 75 ? 'emerald' : 'blue'}
              />
            </div>
          ))}
        </div>
      </LiquidGlassPanel>

      {/* Session History Table */}
      <GlassCard elevated className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value as 'all' | TrainingMode)}
            aria-label="Filter sessions by module"
            className="px-3 py-2 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-700 dark:text-[#f8fafc] w-fit focus:outline-none focus:border-[#6366f1]/60"
          >
            <option value="all">All modules</option>
            <option value="dm_setter">DM Setter</option>
            <option value="closer">High Ticket Closer</option>
            <option value="live_call">Live Voice Call</option>
            <option value="cold_calling">Cold Calling</option>
            <option value="no_mercy">No Mercy Mode</option>
            <option value="competitor">Competitor Mode</option>
            <option value="tonality">Tonality Trainer</option>
            <option value="audition">Setter Audition</option>
            <option value="negotiation">Negotiation Lab</option>
            <option value="follow_up">Follow-up Mastery</option>
            <option value="english">English Fluency</option>
            <option value="discovery_lab">Discovery Lab</option>
            <option value="deal_rescue">Deal Rescue</option>
            <option value="salary_negotiation">Salary Negotiation</option>
            <option value="interview">Interview Simulator</option>
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sessions..."
              aria-label="Search sessions"
              className="w-full pl-9 pr-3 py-2 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-[#f8fafc] placeholder-slate-400 dark:placeholder-[#64748b] focus:outline-none focus:border-[#6366f1]/70"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title={sessions.length === 0 ? 'No saved sessions yet' : 'No matching sessions found'}
              description={
                sessions.length === 0
                  ? 'Launch a voice call or DM roleplay to start building your analytics history.'
                  : 'Adjust your module filter or search query.'
              }
              action={
                sessions.length === 0 ? (
                  <div className="flex items-center justify-center gap-2">
                    <Button variant="primary" size="sm" onClick={() => onStartMode('live_call')}>
                      Start Live Voice Call
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => onStartMode('dm_setter')}>
                      Start DM Setter
                    </Button>
                  </div>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-[#94a3b8] bg-slate-50/80 dark:bg-[#090a0f]/70">
                <tr>
                  <th className="py-3 px-5 font-medium">Session / Prospect</th>
                  <th className="py-3 px-4 font-medium">Module</th>
                  <th className="py-3 px-4 font-medium">Difficulty</th>
                  <th className="py-3 px-4 font-medium">Outcome</th>
                  <th className="py-3 px-4 font-medium text-right">Score</th>
                  <th className="py-3 px-4 font-medium text-right">Date</th>
                  <th className="py-3 px-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {filtered.map((s) => (
                  <tr key={s.id} onClick={() => onOpenSession(s)} className="hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors cursor-pointer">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <Avatar src={s.prospect.avatarUrl} name={s.prospect.fullName} size="xs" />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[200px]">{s.title || s.prospect.fullName}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-500 truncate max-w-[200px]">{s.industry}{s.offerPrice > 0 ? ` · ${formatMoney(s.offerPrice, s.currency)}` : ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{getModeLabel(s.mode)}</td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">{s.difficulty}</td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{s.report.outcomeVerdict}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">{s.report.totalScore}/100</td>
                    <td className="py-3.5 px-4 text-right text-slate-500 dark:text-slate-500 whitespace-nowrap tabular-nums">{new Date(s.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSession(s.id);
                        }}
                        className="p-1.5 rounded-md hover:bg-red-500/15 text-slate-400 hover:text-red-500 cursor-pointer"
                        aria-label="Delete session"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
};

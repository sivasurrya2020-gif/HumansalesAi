import React, { Suspense, useMemo } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Flame,
  GraduationCap,
  Headphones,
  History,
  MessageCircle,
  Mic,
  PhoneCall,
  Play,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  Video,
} from 'lucide-react';
import { ActivityRecord, NavRoute, ProgressStats, SavedSession, TrainingMode } from '../types';
import { PsychologyAcademyProgress } from '../types/psychologyAcademy';
import { Phase2MasteryProgress } from '../types/phase2Mastery';
import { Phase3EnglishProgress } from '../types/phase3English';
import { Phase4StudioProgress } from '../types/phase4Studio';
import {
  Phase5AppointmentsProgress,
  Phase5InterviewsProgress,
  Phase5MindsetProgress,
} from '../types/phase5';
import { Avatar } from './Avatar';
import { COACH_AVATAR, formatMoney, getModeLabel } from '../data/constants';
import {
  ActivityHeatmap,
  AnimatedCounter,
  ComparisonBars,
  EmptyState,
  GlassButton,
  GlassCard,
  GlassChartContainer,
  GlassKPI,
  GlassProgressRing,
  LiquidGlassPanel,
  SkillRadarChart,
  SmoothAreaChart,
} from './ui';
import { STUDIO_PROSPECTS } from '../data/phase4StudioData';
import { ProspectAvatarFallback } from './three/ProspectAvatar3D';
import { usePerformanceTier } from './three/PerformanceTierContext';

const LazySalesIntelligenceCore = React.lazy(() =>
  import('./three/SalesIntelligenceCore').then((m) => ({ default: m.SalesIntelligenceCore }))
);
const LazyPerformanceOrb = React.lazy(() =>
  import('./three/PerformanceOrb').then((m) => ({ default: m.PerformanceOrb }))
);
const LazySalesGrowthStructure = React.lazy(() =>
  import('./three/SalesGrowthStructure').then((m) => ({ default: m.SalesGrowthStructure }))
);
const LazyProspectIntelligenceNodes = React.lazy(() =>
  import('./three/ProspectIntelligenceNodes').then((m) => ({ default: m.ProspectIntelligenceNodes }))
);
const LazyProspectAvatar3D = React.lazy(() =>
  import('./three/ProspectAvatar3D').then((m) => ({ default: m.ProspectAvatar3D }))
);

const VIDEO_STUDIO_SCENARIO_CHIPS = [
  { id: 'vs-appointment', label: 'Appointment Setting' },
  { id: 'vs-high-ticket', label: 'High Ticket Sales' },
  { id: 'vs-dm-discovery', label: 'Discovery Call' },
  { id: 'vs-cold-call', label: 'Cold Calling' },
  { id: 'vs-negotiation', label: 'Negotiation' },
];

interface DashboardViewProps {
  displayName: string;
  email?: string;
  photoUrl?: string;
  dailyRoleplayGoal?: number;
  recentActivities?: ActivityRecord[];
  stats: ProgressStats;
  sessions: SavedSession[];
  prospectCount?: number;
  isDark?: boolean;
  psychologyProgress?: PsychologyAcademyProgress;
  phase2Progress?: Phase2MasteryProgress;
  phase3Progress?: Phase3EnglishProgress;
  phase4History?: Phase4StudioProgress;
  phase5Appointments?: Phase5AppointmentsProgress;
  phase5Interviews?: Phase5InterviewsProgress;
  phase5Mindset?: Phase5MindsetProgress;
  onNavigate: (route: NavRoute) => void;
  onStartQuickMode: (mode: TrainingMode) => void;
  onOpenSession: (session: SavedSession) => void;
  onOpenVideoCallStudio?: (opts?: { view?: 'lobby' | 'history'; scenarioId?: string }) => void;
}

function deriveSkillLevel(stats: ProgressStats): string {
  if (stats.totalSessions === 0) return 'New Trainee';
  if (stats.averageScore >= 85 && stats.totalSessions >= 12) return 'Elite Closer';
  if (stats.averageScore >= 75 && stats.totalSessions >= 6) return 'Advanced';
  if (stats.averageScore >= 60 && stats.totalSessions >= 3) return 'Intermediate';
  return 'Developing';
}

function avgCategoryScore(sessions: SavedSession[], keywords: string[]): { avg: number | null; samples: number } {
  const vals: number[] = [];
  for (const s of sessions) {
    for (const c of s.report?.categories || []) {
      const lower = (c.name || '').toLowerCase();
      if (keywords.some((k) => lower.includes(k))) {
        vals.push(Math.max(0, Math.min(100, c.score * 10)));
      }
    }
  }
  if (vals.length === 0) return { avg: null, samples: 0 };
  return { avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length), samples: vals.length };
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  displayName,
  email,
  photoUrl,
  dailyRoleplayGoal = 4,
  recentActivities = [],
  stats,
  sessions,
  prospectCount = 0,
  isDark = false,
  psychologyProgress,
  phase2Progress,
  phase3Progress,
  phase4History,
  phase5Appointments,
  phase5Interviews,
  phase5Mindset,
  onNavigate,
  onStartQuickMode,
  onOpenSession,
  onOpenVideoCallStudio,
}) => {
  const { tier } = usePerformanceTier();
  const launchVideoStudio = (opts?: { view?: 'lobby' | 'history'; scenarioId?: string }) => {
    if (onOpenVideoCallStudio) {
      onOpenVideoCallStudio(opts);
    } else {
      onNavigate('video_studio');
    }
  };
  const previewProspect = STUDIO_PROSPECTS[0];
  const videoCallSessions = useMemo(
    () => [...(phase4History?.sessions || [])].reverse(),
    [phase4History]
  );
  const totalVideoCalls = videoCallSessions.length;
  const totalVideoSeconds = useMemo(
    () => videoCallSessions.reduce((sum, s) => sum + (s.durationSec || 0), 0),
    [videoCallSessions]
  );
  const videoDurationLabel = useMemo(() => {
    if (totalVideoSeconds === 0) return '0m';
    const hrs = Math.floor(totalVideoSeconds / 3600);
    const mins = Math.floor((totalVideoSeconds % 3600) / 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    if (mins > 0) return `${mins}m`;
    return `${totalVideoSeconds}s`;
  }, [totalVideoSeconds]);
  const avgVideoScore = useMemo(
    () =>
      totalVideoCalls > 0
        ? Math.round(
            videoCallSessions.reduce((sum, s) => sum + (s.overallScore || 0), 0) / totalVideoCalls
          )
        : null,
    [videoCallSessions, totalVideoCalls]
  );
  const lastVideoSession = videoCallSessions[0] || null;
  const recentVideoSessions = videoCallSessions.slice(0, 3);
  const recentSessions = sessions.slice(0, 5);
  const lastSession = sessions[0] || null;
  const firstName = displayName.trim().split(' ')[0] || 'there';
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayCompleted = sessions.filter((s) => (s.createdAt || '').slice(0, 10) === todayKey).length;
  const dailyPct = Math.min(100, Math.round((todayCompleted / Math.max(1, dailyRoleplayGoal)) * 100));
  const skillLevel = deriveSkillLevel(stats);

  const totalSeconds = useMemo(() => {
    const roleplaySec = sessions.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);
    const studioSec = (phase4History?.sessions || []).reduce((sum, s) => sum + (s.durationSec || 0), 0);
    const interviewSec = (phase5Interviews?.sessions || []).reduce((sum, s) => sum + (s.durationSec || 0), 0);
    const mindsetSec = (phase5Mindset?.savedSessions || []).reduce((sum, s) => sum + (s.durationSec || 0), 0);
    return roleplaySec + studioSec + interviewSec + mindsetSec;
  }, [sessions, phase4History, phase5Interviews, phase5Mindset]);
  const totalHoursLabel = useMemo(() => {
    if (totalSeconds === 0) return '0m';
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.round((totalSeconds % 3600) / 60);
    return hrs > 0 ? `${hrs}h ${mins}m` : `${Math.max(1, mins)}m`;
  }, [totalSeconds]);

  const completedLessonsCount = useMemo(() => {
    const p1 = Object.values(psychologyProgress?.lessons || {}).filter((l) => l.completed).length;
    const p2 =
      (phase2Progress?.completedDiscoveryLessons?.length || 0) +
      (phase2Progress?.completedNegotiationLessons?.length || 0) +
      (phase2Progress?.completedPersuasionLessons?.length || 0);
    const p3 =
      (phase3Progress?.completedBritishModules?.length || 0) +
      (phase3Progress?.completedAmericanModules?.length || 0) +
      (phase3Progress?.completedDailyDrills?.length || 0);
    const p5i = phase5Interviews?.completedTopics?.length || 0;
    return p1 + p2 + p3 + p5i;
  }, [psychologyProgress, phase2Progress, phase3Progress, phase5Interviews]);

  const avgNums = (nums: number[]): number | null =>
    nums.length > 0 ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : null;

  // All 13 integrated modules strictly derived from saved training results (null = not practiced yet)
  const integratedModules = useMemo(() => {
    const p1Quiz = Object.values(psychologyProgress?.lessons || {})
      .map((l) => l.quizScore)
      .filter((v): v is number => typeof v === 'number');
    const p1Beh = (psychologyProgress?.behaviourPractices || []).map((b) => b.score);
    const p1Patterns = psychologyProgress?.patternAnalysesRun || 0;

    const p2Disc = (phase2Progress?.questionAttempts || []).map((a) => a.overallScore);
    const p2Neg = (phase2Progress?.roleplayRecords || []).map((r) => r.dimensions.negotiation);
    const p2Pers = (phase2Progress?.persuasionAttempts || []).map((a) => a.overallScore);

    const p3Recs = phase3Progress?.sessionRecords || [];
    const p3Uk = p3Recs.filter((r) => r.track === 'british').map((r) => r.overallScore);
    const p3Us = p3Recs.filter((r) => r.track === 'american').map((r) => r.overallScore);
    const p3Flu = p3Recs.map((r) => r.fluencyScore);

    const p4Scores = (phase4History?.sessions || []).map((s) => s.overallScore);
    const p5IntScores = (phase5Interviews?.sessions || []).map((s) => s.overallScore);
    const p5AptScores = (phase5Appointments?.practices || []).map((p) => p.overallScore);

    const liveScores = [
      ...(stats.liveCallSessionCount > 0 ? [stats.liveCallAverageScore] : []),
      ...p4Scores,
    ];
    const aptScores = [
      ...(stats.dmSessionCount > 0 ? [stats.dmAverageScore] : []),
      ...p5AptScores,
    ];
    const closeScores = stats.closerSessionCount > 0 ? [stats.closerAverageScore] : [];

    return [
      { label: 'Sales Psychology', score: avgNums(p1Quiz), detail: p1Quiz.length ? `${p1Quiz.length} quizzes` : 'Not started', route: 'psychology_academy' as NavRoute },
      { label: 'Human Behaviour', score: avgNums(p1Beh), detail: p1Beh.length ? `${p1Beh.length} drills` : 'Not started', route: 'psychology_academy' as NavRoute },
      { label: 'Pattern Recognition', score: null, detail: p1Patterns > 0 ? `${p1Patterns} analyses run` : 'Not started', route: 'psychology_academy' as NavRoute },
      { label: 'Discovery Questions', score: avgNums(p2Disc), detail: p2Disc.length ? `${p2Disc.length} evaluated` : 'Not started', route: 'mastery_academy' as NavRoute },
      { label: 'Negotiation', score: avgNums(p2Neg), detail: p2Neg.length ? `${p2Neg.length} scored` : 'Not started', route: 'mastery_academy' as NavRoute },
      { label: 'Persuasion', score: avgNums(p2Pers), detail: p2Pers.length ? `${p2Pers.length} exercises` : 'Not started', route: 'mastery_academy' as NavRoute },
      { label: 'British English', score: avgNums(p3Uk), detail: p3Uk.length ? `${p3Uk.length} sessions` : 'Not started', route: 'english_academy' as NavRoute },
      { label: 'American English', score: avgNums(p3Us), detail: p3Us.length ? `${p3Us.length} sessions` : 'Not started', route: 'english_academy' as NavRoute },
      { label: 'Speaking Fluency', score: avgNums(p3Flu), detail: p3Flu.length ? `${p3Flu.length} reviews` : 'Not started', route: 'english_academy' as NavRoute },
      { label: 'Interview Readiness', score: avgNums(p5IntScores), detail: p5IntScores.length ? `${p5IntScores.length} mocks` : 'Not started', route: 'interview_academy' as NavRoute },
      { label: 'Live Call Performance', score: avgNums(liveScores), detail: liveScores.length ? `${stats.liveCallSessionCount + p4Scores.length} calls` : 'Not started', route: 'video_studio' as NavRoute },
      { label: 'Appointment Setting', score: avgNums(aptScores), detail: aptScores.length ? `${stats.dmSessionCount + p5AptScores.length} sessions` : 'Not started', route: 'appointment_studio' as NavRoute },
      { label: 'Closing Skills', score: avgNums(closeScores), detail: closeScores.length ? `${stats.closerSessionCount} sessions` : 'Not started', route: 'closer' as NavRoute },
    ];
  }, [stats, psychologyProgress, phase2Progress, phase3Progress, phase4History, phase5Appointments, phase5Interviews]);

  const realStrengthsWeaknesses = useMemo(() => {
    const scored = integratedModules.filter((m): m is typeof m & { score: number } => m.score !== null);
    const sorted = [...scored].sort((a, b) => b.score - a.score);
    return {
      strengths: sorted.slice(0, 3),
      weaknesses: sorted.length > 1 ? sorted.slice(-3).reverse() : [],
    };
  }, [integratedModules]);

  const discoveryScore = useMemo(() => avgCategoryScore(sessions, ['discovery', 'question', 'qualif']), [sessions]);
  const objectionScore = useMemo(() => avgCategoryScore(sessions, ['objection', 'pushback', 'resistance', 'price']), [sessions]);
  const communicationScore = useMemo(() => avgCategoryScore(sessions, ['rapport', 'tonality', 'clarity', 'comm', 'empathy', 'listening', 'natural']), [sessions]);

  const weeklyDays = useMemo(() => {
    const days: { key: string; label: string; count: number; avgScore: number | null }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-GB', { weekday: 'short' });
      const daySessions = sessions.filter((s) => (s.createdAt || '').slice(0, 10) === key);
      const avgScore =
        daySessions.length > 0
          ? Math.round(daySessions.reduce((sum, s) => sum + (s.report?.totalScore || 0), 0) / daySessions.length)
          : null;
      days.push({ key, label, count: daySessions.length, avgScore });
    }
    return days;
  }, [sessions]);

  const trendSeries = useMemo(
    () =>
      weeklyDays.map((d) => ({
        label: d.label,
        value: d.avgScore ?? 0,
        secondary: `${d.count} session${d.count === 1 ? '' : 's'}`,
      })),
    [weeklyDays]
  );

  const radarAxes = useMemo(() => {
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

  const sessionDates = useMemo(() => sessions.map((s) => s.createdAt || ''), [sessions]);

  const objectionBreakdown = useMemo(() => {
    const groups = [
      { label: 'Price & Value', keywords: ['price', 'cost', 'budget', 'money', 'roi'], color: '#D97706' },
      { label: 'Timing & Urgency', keywords: ['time', 'timing', 'urgenc', 'later', 'delay'], color: '#3B82F6' },
      { label: 'Trust & Proof', keywords: ['trust', 'rapport', 'proof', 'skeptic', 'credib'], color: '#2563EB' },
      { label: 'Resistance & Frames', keywords: ['objection', 'pushback', 'resistance', 'frame', 'control'], color: '#4F46E5' },
    ];
    return groups.map((g) => {
      const res = avgCategoryScore(sessions, g.keywords);
      return {
        label: g.label,
        value: res.avg ?? 0,
        max: 100,
        color: g.color,
        display: res.avg !== null ? `${res.avg}/100` : '—',
      };
    });
  }, [sessions]);

  const modeComparison = useMemo(
    () => [
      {
        label: 'DM Setter',
        value: stats.dmSessionCount > 0 ? stats.dmAverageScore : 0,
        max: 100,
        color: '#3B82F6',
        display: stats.dmSessionCount > 0 ? `${stats.dmAverageScore}/100 (${stats.dmSessionCount})` : 'No sessions',
      },
      {
        label: 'High Ticket Closer',
        value: stats.closerSessionCount > 0 ? stats.closerAverageScore : 0,
        max: 100,
        color: '#059669',
        display: stats.closerSessionCount > 0 ? `${stats.closerAverageScore}/100 (${stats.closerSessionCount})` : 'No sessions',
      },
      {
        label: 'Live Voice Calls',
        value: stats.liveCallSessionCount > 0 ? stats.liveCallAverageScore : 0,
        max: 100,
        color: '#4F46E5',
        display: stats.liveCallSessionCount > 0 ? `${stats.liveCallAverageScore}/100 (${stats.liveCallSessionCount})` : 'No sessions',
      },
    ],
    [stats]
  );

  const recommended = useMemo(() => {
    if (stats.totalSessions === 0) {
      return {
        title: 'Start your baseline DM Setter call',
        reason: 'Complete one realistic conversation to measure your strengths and unlock personalised coaching.',
        actionLabel: 'Launch DM Setter',
        onClick: () => onStartQuickMode('dm_setter'),
      };
    }
    if (stats.weakestSkills.length > 0) {
      const w = stats.weakestSkills[0];
      const lower = w.name.toLowerCase();
      const targetRoute: NavRoute = lower.includes('objection')
        ? 'objections'
        : lower.includes('discovery') || lower.includes('question')
        ? 'discovery_lab'
        : lower.includes('tone') || lower.includes('voice') || lower.includes('pace')
        ? 'tonality'
        : lower.includes('follow')
        ? 'follow_up'
        : 'closer';
      return {
        title: `Drill ${w.name}`,
        reason: `Currently your lowest measured skill at ${w.averageScore}/10. A focused drill moves the needle fastest.`,
        actionLabel: 'Open drill',
        onClick: () => onNavigate(targetRoute),
      };
    }
    if (stats.liveCallSessionCount === 0) {
      return {
        title: 'Try a Live Voice Call',
        reason: 'Speaking out loud builds faster instincts than typing alone. Practice real-time objections.',
        actionLabel: 'Start Voice Call',
        onClick: () => onStartQuickMode('live_call'),
      };
    }
    return {
      title: 'Step up to No Mercy Mode',
      reason: `Your average is ${stats.averageScore}/100 across ${stats.totalSessions} sessions. Test composure with zero hints.`,
      actionLabel: 'Enter No Mercy',
      onClick: () => onNavigate('no_mercy'),
    };
  }, [stats, onNavigate, onStartQuickMode]);

  const monthlyTarget = Math.max(10, dailyRoleplayGoal * 20);
  const monthlyPct = Math.min(100, Math.round((stats.monthlySessionCount / monthlyTarget) * 100));

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 sm:py-8 space-y-7 animate-fade-up">
      {/* Luminous Liquid Glass Hero Chamber */}
      <section
        className="relative rounded-3xl border border-white/90 overflow-hidden hero-chamber-light"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center min-h-[280px] sm:min-h-[304px] lg:min-h-[324px]">
          <div className="lg:col-span-8 p-6 sm:p-8 lg:p-10 space-y-5 relative z-10">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#475569]">
              <span className="font-mono font-semibold uppercase tracking-[0.1em] text-[#2563EB] bg-[#2563EB]/10 border border-[#2563EB]/20 px-2.5 py-0.5 rounded-full">
                {skillLevel}
              </span>
              <span className="w-1 h-1 rounded-full bg-slate-300 hidden sm:inline-block" aria-hidden="true" />
              <span className="tabular-nums font-mono">{todayCompleted}/{dailyRoleplayGoal} daily target</span>
              <span className="w-1 h-1 rounded-full bg-slate-300 hidden sm:inline-block" aria-hidden="true" />
              <span className="tabular-nums font-mono inline-flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#D97706]" />
                {stats.dailyStreak} day streak
              </span>
            </div>

            <div className="space-y-2.5 max-w-2xl">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.06] tracking-[-0.025em] text-[#0F172A] text-balance">
                Welcome back, {firstName}
              </h1>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#475569] max-w-xl">
                {stats.totalSessions === 0
                  ? 'Train inside real-time voice calls, objection drills, and DM conversations powered by honest transcript feedback.'
                  : `${stats.totalSessions} completed ${stats.totalSessions === 1 ? 'roleplay' : 'roleplays'} logged with an overall score of ${stats.averageScore}/100 across ${totalHoursLabel} of practice.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <div>
                <p className="text-[11px] text-[#64748B]">Overall skill score</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F172A] mt-0.5">
                  {stats.totalSessions > 0 ? <AnimatedCounter value={stats.averageScore} /> : '—'}
                  {stats.totalSessions > 0 && <span className="text-xs font-normal text-[#64748B] ml-1">/100</span>}
                </p>
              </div>
              <div className="h-9 w-px bg-slate-300/60" aria-hidden="true" />
              <div>
                <p className="text-[11px] text-[#64748B]">Simulated pipeline</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-[#059669] mt-0.5">
                  <AnimatedCounter value={stats.totalRevenueClosed} prefix="£" />
                </p>
              </div>
              <div className="h-9 w-px bg-slate-300/60 hidden sm:block" aria-hidden="true" />
              <div className="hidden sm:block">
                <p className="text-[11px] text-[#64748B]">Training time</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F172A] mt-0.5">
                  {totalHoursLabel}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => launchVideoStudio({ view: 'lobby' })}
                className="group relative inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold tracking-wide text-white bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] to-[#06B6D4] ring-1 ring-[#38BDF8]/70 shadow-[0_10px_28px_-6px_rgba(14,165,233,0.55),0_0_0_1px_rgba(255,255,255,0.28)_inset] hover:shadow-[0_14px_34px_-6px_rgba(14,165,233,0.72),0_0_18px_rgba(56,189,248,0.45)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <Video className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
                <span>LIVE VIDEO SALES CALL</span>
              </button>
              <GlassButton variant="primary" size="md" onClick={() => onStartQuickMode('live_call')}>
                <Mic className="w-4 h-4" />
                Live Voice Call
              </GlassButton>
              <GlassButton variant="glass" size="md" onClick={() => onStartQuickMode('dm_setter')}>
                <MessageCircle className="w-4 h-4 text-[#2563EB]" />
                DM Setter
              </GlassButton>
              <GlassButton variant="glass" size="md" onClick={() => onStartQuickMode('closer')}>
                <PhoneCall className="w-4 h-4 text-[#059669]" />
                Closer
              </GlassButton>
              <GlassButton variant="ghost" size="md" onClick={() => onNavigate('objections')}>
                <ShieldAlert className="w-4 h-4 text-[#D97706]" />
                Objections
              </GlassButton>
            </div>
          </div>

          <div className="lg:col-span-4 h-[230px] sm:h-[268px] lg:h-[324px] w-full relative">
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-20 h-20 rounded-3xl border border-[#2563EB]/20 hs-skeleton" />
                </div>
              }
            >
              <LazySalesIntelligenceCore
                tier={tier}
                isDark={false}
                score={stats.totalSessions > 0 ? stats.averageScore : 68}
              />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Dedicated Live Video Sales Call Studio Card */}
      <section>
        <GlassCard className="p-0 overflow-hidden border border-[#BAE6FD]/90 shadow-[0_20px_50px_-24px_rgba(14,165,233,0.35)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Realistic 3D Human Avatar Preview */}
            <div className="lg:col-span-4 relative min-h-[240px] sm:min-h-[270px] bg-[#E6ECF5] border-b lg:border-b-0 lg:border-r border-slate-200/80 overflow-hidden">
              {tier !== 'low' ? (
                <Suspense
                  fallback={
                    <ProspectAvatarFallback
                      style={previewProspect.avatarStyle}
                      prospectName={previewProspect.name}
                      emotion="Curiosity"
                      activity="idle"
                    />
                  }
                >
                  <LazyProspectAvatar3D
                    tier={tier}
                    style={previewProspect.avatarStyle}
                    prospectName={previewProspect.name}
                    emotion="Curiosity"
                    activity="idle"
                  />
                </Suspense>
              ) : (
                <ProspectAvatarFallback
                  style={previewProspect.avatarStyle}
                  prospectName={previewProspect.name}
                  emotion="Curiosity"
                  activity="idle"
                />
              )}
              <div className="absolute top-3 left-3 bg-white/95 border border-[#BAE6FD] rounded-lg px-2.5 py-1 shadow-sm flex items-center gap-1.5 text-[11px] font-semibold text-[#0369A1] pointer-events-none">
                <Video className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Live video call</span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 bg-white/92 border border-slate-200/80 rounded-xl px-3 py-1.5 shadow-sm flex items-center justify-between text-[11px] pointer-events-none">
                <span className="font-semibold text-[#0F172A] truncate">{previewProspect.name}</span>
                <span className="text-[#475569] shrink-0 ml-2">{previewProspect.personality}</span>
              </div>
            </div>

            {/* Studio Content & Real Saved Metrics */}
            <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#0284C7]">
                      <Video className="w-3.5 h-3.5" />
                      <span>Face-to-Face Gemini Live + 3D Avatar</span>
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
                      Live Video Sales Call Studio
                    </h2>
                    <p className="text-sm text-[#475569]">
                      Practise real sales conversations face-to-face with an AI prospect.
                    </p>
                  </div>
                </div>

                {/* Real Saved Video Call Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2.5">
                    <p className="text-[11px] text-[#64748B]">Total video calls</p>
                    <p className="font-mono text-lg font-bold text-[#0F172A] tabular-nums mt-0.5">
                      {totalVideoCalls}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2.5">
                    <p className="text-[11px] text-[#64748B]">Practice duration</p>
                    <p className="font-mono text-lg font-bold text-[#0F172A] tabular-nums mt-0.5">
                      {videoDurationLabel}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2.5">
                    <p className="text-[11px] text-[#64748B]">Average call score</p>
                    <p className="font-mono text-lg font-bold text-[#2563EB] tabular-nums mt-0.5">
                      {avgVideoScore !== null ? `${avgVideoScore}/100` : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2.5 min-w-0">
                    <p className="text-[11px] text-[#64748B]">Last practice session</p>
                    {lastVideoSession ? (
                      <p className="text-xs font-semibold text-[#0F172A] truncate mt-1">
                        {lastVideoSession.scenarioTitle} · {lastVideoSession.overallScore}/100
                      </p>
                    ) : (
                      <p className="text-xs font-medium text-[#64748B] mt-1">None logged yet</p>
                    )}
                  </div>
                </div>

                {/* Available Practice Scenarios (clickable to pre-select in studio) */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Available practice scenarios
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {VIDEO_STUDIO_SCENARIO_CHIPS.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => launchVideoStudio({ view: 'lobby', scenarioId: sc.id })}
                        className="px-3 py-1.5 rounded-xl border border-slate-200/90 bg-white/80 hover:bg-[#EFF6FF] hover:border-[#93C5FD] text-xs font-semibold text-[#334155] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recent Saved Video Call Sessions */}
                {recentVideoSessions.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                      Recent video sessions
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {recentVideoSessions.map((vs) => (
                        <button
                          key={vs.id}
                          type="button"
                          onClick={() => launchVideoStudio({ view: 'history' })}
                          className="text-left rounded-xl border border-slate-200/80 bg-white/75 hover:bg-white hover:border-[#93C5FD] px-3 py-2 text-xs transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#0F172A] truncate">{vs.scenarioTitle}</span>
                            <span className="font-mono font-bold text-[#2563EB] shrink-0 tabular-nums">
                              {vs.overallScore}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#64748B] truncate mt-0.5">
                            {vs.prospectName} · {new Date(vs.createdAt).toLocaleDateString()}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200/75">
                <button
                  type="button"
                  onClick={() => launchVideoStudio({ view: 'lobby' })}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold text-white bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] to-[#06B6D4] shadow-[0_8px_22px_-6px_rgba(14,165,233,0.5)] hover:shadow-[0_12px_28px_-6px_rgba(14,165,233,0.68)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>Start Video Sales Call</span>
                </button>
                <GlassButton
                  type="button"
                  variant="glass"
                  size="md"
                  onClick={() => launchVideoStudio({ view: 'history' })}
                >
                  <History className="w-4 h-4 text-[#475569]" />
                  <span>View Call History</span>
                </GlassButton>
              </div>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* 6-KPI Bento Metric Strip */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <GlassKPI
          label="Overall"
          value={stats.totalSessions > 0 ? stats.averageScore : '—'}
          suffix={stats.totalSessions > 0 ? '/100' : undefined}
          sublabel={`${stats.totalSessions} sessions`}
          tone="blue"
          icon={<TrendingUp className="w-3.5 h-3.5" />}
        />
        <GlassKPI
          label="DM Setter"
          value={stats.dmSessionCount > 0 ? stats.dmAverageScore : '—'}
          suffix={stats.dmSessionCount > 0 ? '/100' : undefined}
          sublabel={`${stats.dmSessionCount} sessions`}
          tone="cyan"
        />
        <GlassKPI
          label="Closer"
          value={stats.closerSessionCount > 0 ? stats.closerAverageScore : '—'}
          suffix={stats.closerSessionCount > 0 ? '/100' : undefined}
          sublabel={`${stats.closerSessionCount} sessions`}
          tone="emerald"
        />
        <GlassKPI
          label="Discovery"
          value={discoveryScore.avg !== null ? discoveryScore.avg : '—'}
          suffix={discoveryScore.avg !== null ? '/100' : undefined}
          sublabel={discoveryScore.samples > 0 ? `${discoveryScore.samples} rated` : 'Not rated yet'}
          tone="violet"
        />
        <GlassKPI
          label="Objections"
          value={objectionScore.avg !== null ? objectionScore.avg : '—'}
          suffix={objectionScore.avg !== null ? '/100' : undefined}
          sublabel={objectionScore.samples > 0 ? `${objectionScore.samples} rated` : 'Not rated yet'}
          tone="amber"
        />
        <GlassKPI
          label="Communication"
          value={communicationScore.avg !== null ? communicationScore.avg : '—'}
          suffix={communicationScore.avg !== null ? '/100' : undefined}
          sublabel={communicationScore.samples > 0 ? `${communicationScore.samples} rated` : 'Not rated yet'}
        />
      </section>

      {/* Asymmetric Analytics Bento Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassChartContainer
          className="lg:col-span-8 flex flex-col justify-between"
          title="Weekly Performance Trend"
          subtitle="Real average score and session cadence over the past 7 days"
          rightSlot={
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-[#6366F1] dark:text-[#818CF8] hover:underline whitespace-nowrap cursor-pointer"
            >
              Full analytics
            </button>
          }
        >
          {sessions.length === 0 ? (
            <div className="py-14 text-center border border-dashed border-slate-300/75 rounded-3xl bg-white/40 space-y-2">
              <p className="font-display text-sm font-semibold text-[#0F172A]">No activity recorded yet</p>
              <p className="text-xs text-[#475569] max-w-sm mx-auto leading-relaxed">
                Your 7-day trend populates automatically from real completed voice, DM, and closer sessions.
              </p>
            </div>
          ) : (
            <div className={`grid gap-5 items-center ${tier !== 'low' ? 'sm:grid-cols-[1.45fr_1fr]' : 'grid-cols-1'}`}>
              <SmoothAreaChart
                data={trendSeries}
                maxVal={100}
                strokeColor="#2563EB"
                unit="/100"
              />
              {tier !== 'low' && (
                <div className="hidden sm:block h-44 rounded-3xl overflow-hidden border border-white/85 bg-gradient-to-br from-white/65 to-[#EFF6FF]/60">
                  <Suspense fallback={null}>
                    <LazySalesGrowthStructure
                      tier={tier}
                      isDark={isDark}
                      values={weeklyDays.map((d) => d.count)}
                    />
                  </Suspense>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-4 pt-5 mt-5 border-t border-[var(--hs-border-glass)]">
            <div>
              <p className="text-[11px] text-[var(--hs-text-muted)] inline-flex items-center gap-1.5">
                <Clock className="w-3 h-3" /> Practice logged
              </p>
              <p className="font-mono tabular-nums text-base font-semibold text-[var(--hs-text-primary)] mt-1">
                {totalHoursLabel}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--hs-text-muted)]">Booked / Closed</p>
              <p className="font-mono tabular-nums text-base font-semibold text-emerald-600 dark:text-[#10B981] mt-1">
                {stats.successfulAppointments} / {stats.simulatedSales}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--hs-text-muted)]">Prospect memory</p>
              <p className="font-mono tabular-nums text-base font-semibold text-[var(--hs-text-primary)] mt-1">
                {prospectCount}
              </p>
            </div>
          </div>
        </GlassChartContainer>

        {/* Right Bento Stack */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <LiquidGlassPanel className="p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-display text-xs font-semibold text-[var(--hs-text-primary)]">
                <Target className="w-4 h-4 text-[#10B981]" />
                Goals &amp; Pace
              </div>
              {tier !== 'low' && (
                <div className="w-11 h-11 shrink-0">
                  <Suspense fallback={null}>
                    <LazyPerformanceOrb
                      tier={tier}
                      isDark={isDark}
                      score={stats.averageScore}
                      hasSessions={stats.totalSessions > 0}
                    />
                  </Suspense>
                </div>
              )}
            </div>
            <div className="flex items-center justify-around gap-3 pt-1">
              <GlassProgressRing
                value={dailyPct}
                size={96}
                color={dailyPct >= 100 ? 'emerald' : 'blue'}
                label={`${todayCompleted}/${dailyRoleplayGoal}`}
                sublabel="Daily"
              />
              <GlassProgressRing
                value={monthlyPct}
                size={96}
                color="violet"
                label={`${stats.monthlySessionCount}/${monthlyTarget}`}
                sublabel="Monthly"
              />
            </div>
          </LiquidGlassPanel>

          <LiquidGlassPanel accent="blue" className="p-6 space-y-3.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6366F1] dark:text-[#818CF8]">
              Recommended Next
            </p>
            <div className="space-y-1.5">
              <h3 className="font-display text-sm font-semibold text-[var(--hs-text-primary)]">{recommended.title}</h3>
              <p className="text-xs text-[var(--hs-text-secondary)] leading-relaxed">{recommended.reason}</p>
            </div>
            <GlassButton variant="primary" size="sm" onClick={recommended.onClick} className="w-full">
              {recommended.actionLabel}
              <ArrowRight className="w-3.5 h-3.5" />
            </GlassButton>
          </LiquidGlassPanel>

          {lastSession && (
            <GlassCard lift className="p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--hs-text-muted)]">
                  Resume Last Session
                </p>
                <p className="text-xs font-semibold text-[var(--hs-text-primary)] truncate mt-1">
                  {lastSession.title || lastSession.prospect.fullName}
                </p>
                <p className="font-mono text-[11px] text-[var(--hs-text-secondary)] truncate mt-0.5 tabular-nums">
                  {getModeLabel(lastSession.mode)} · {lastSession.report.totalScore}/100
                </p>
              </div>
              <GlassButton variant="glass" size="sm" onClick={() => onOpenSession(lastSession)}>
                <Play className="w-3 h-3" />
                Open
              </GlassButton>
            </GlassCard>
          )}
        </div>
      </section>

      {/* Skill Radar + 70-Day Heatmap Bento Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassChartContainer
          className="lg:col-span-5"
          title="Skill Development Radar"
          subtitle="Measured average scores across core sales competencies"
          rightSlot={
            <button
              type="button"
              onClick={() => onNavigate('skill_dna')}
              className="text-xs font-medium text-[#6366F1] dark:text-[#818CF8] hover:underline whitespace-nowrap cursor-pointer"
            >
              Skill DNA
            </button>
          }
        >
          {radarAxes.length >= 3 ? (
            <SkillRadarChart axes={radarAxes} size={260} />
          ) : (
            <div className="py-12 text-center border border-dashed border-slate-300/70 dark:border-white/[0.1] rounded-2xl px-4 space-y-1.5">
              <p className="font-display text-xs font-semibold text-[var(--hs-text-primary)]">
                Awaiting measured skills
              </p>
              <p className="text-[11px] text-[var(--hs-text-secondary)] leading-relaxed">
                Complete sessions covering at least 3 skill categories to generate your radar.
              </p>
            </div>
          )}
        </GlassChartContainer>

        <GlassChartContainer
          className="lg:col-span-7 flex flex-col justify-between"
          title="Training Activity Heatmap"
          subtitle="Real session cadence over the last 70 days"
          rightSlot={
            <span className="font-mono text-xs tabular-nums text-[var(--hs-text-secondary)]">
              {stats.dailyStreak}d streak
            </span>
          }
        >
          <ActivityHeatmap dates={sessionDates} days={70} />
        </GlassChartContainer>
      </section>

      {/* Objection Handling Breakdown & Mode Performance Comparison */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassChartContainer
          title="Objection Handling Breakdown"
          subtitle="Average rubric score across real objection and resistance themes"
          rightSlot={
            <button
              type="button"
              onClick={() => onNavigate('objections')}
              className="text-xs font-medium text-[#6366F1] dark:text-[#818CF8] hover:underline whitespace-nowrap cursor-pointer"
            >
              Drill objections
            </button>
          }
        >
          {sessions.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[var(--hs-border-glass)] rounded-2xl text-xs text-[var(--hs-text-secondary)]">
              Complete an evaluated session to measure price, timing, trust, and resistance handling.
            </div>
          ) : (
            <ComparisonBars items={objectionBreakdown} />
          )}
        </GlassChartContainer>

        <GlassChartContainer
          title="Sales Performance Comparison"
          subtitle="Average score comparison across your core simulator tracks"
          rightSlot={
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-[#6366F1] dark:text-[#818CF8] hover:underline whitespace-nowrap cursor-pointer"
            >
              Compare tracks
            </button>
          }
        >
          <ComparisonBars items={modeComparison} />
        </GlassChartContainer>
      </section>

      {/* Integrated Personal Training Matrix (All 13 Real Saved Metrics) */}
      <section className="space-y-4">
        <GlassCard className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Integrated Training Progress (Real Saved Results)
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                {completedLessonsCount} lessons completed · {totalHoursLabel} practice logged · {stats.dailyStreak} day streak · {(phase5Mindset?.savedSessions?.length || 0)} mindset sessions
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <GlassButton size="sm" variant="glass" onClick={() => onNavigate('appointment_studio')}>
                <CalendarCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                Appointment Studio
              </GlassButton>
              <GlassButton size="sm" variant="glass" onClick={() => onNavigate('interview_academy')}>
                <UserCheck className="w-3.5 h-3.5 text-[#4F46E5]" />
                Interview Academy
              </GlassButton>
              <GlassButton size="sm" variant="glass" onClick={() => onNavigate('mindset_studio')}>
                <Headphones className="w-3.5 h-3.5 text-[#059669]" />
                Mindset Studio
              </GlassButton>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {integratedModules.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => onNavigate(m.route)}
                className="text-left rounded-2xl border border-slate-200/80 bg-white/80 hover:bg-white hover:border-[#93C5FD] p-3.5 transition-all cursor-pointer space-y-1"
              >
                <p className="text-[11px] font-semibold text-[#475569] truncate">{m.label}</p>
                <p className="font-mono text-xl font-bold tabular-nums text-[#0F172A]">
                  {m.score !== null ? `${m.score}` : '—'}
                  {m.score !== null && <span className="text-[10px] font-normal text-[#64748B]">/100</span>}
                </p>
                <p className="text-[10px] text-[#64748B] truncate">{m.detail}</p>
              </button>
            ))}
          </div>

          {(realStrengthsWeaknesses.strengths.length > 0 || realStrengthsWeaknesses.weaknesses.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200/75 text-xs">
              <div className="space-y-1.5">
                <p className="font-semibold text-emerald-800">Measured Strengths</p>
                {realStrengthsWeaknesses.strengths.map((s) => (
                  <p key={s.label} className="text-[#334155]">
                    · {s.label}: <strong className="font-mono">{s.score}/100</strong>
                  </p>
                ))}
              </div>
              <div className="space-y-1.5">
                <p className="font-semibold text-amber-800">Focus Areas (Lowest Measured)</p>
                {realStrengthsWeaknesses.weaknesses.length === 0 ? (
                  <p className="text-[#64748B]">Complete one more module to compare strengths and gaps.</p>
                ) : (
                  realStrengthsWeaknesses.weaknesses.map((w) => (
                    <p key={w.label} className="text-[#334155]">
                      · {w.label}: <strong className="font-mono">{w.score}/100</strong>
                    </p>
                  ))
                )}
              </div>
            </div>
          )}
        </GlassCard>
      </section>

      {/* Training Tracks Bento Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { route: 'no_mercy' as NavRoute, label: 'No Mercy Mode', sub: 'Zero hints · 4 pressure tiers' },
          { route: 'cold_calling' as NavRoute, label: 'Cold Calling', sub: 'Gatekeepers & pattern interrupts' },
          { route: 'discovery_lab' as NavRoute, label: 'Discovery Lab', sub: 'Uncover hidden buyer agendas' },
          { route: 'tonality' as NavRoute, label: 'Tonality Trainer', sub: 'Real microphone pace & clarity' },
          { route: 'negotiation' as NavRoute, label: 'Negotiation Lab', sub: 'Defend margin without discounting' },
          { route: 'follow_up' as NavRoute, label: 'Follow-up Mastery', sub: 'Recover quiet & ghosted leads' },
          { route: 'crm' as NavRoute, label: 'CRM Pipeline', sub: 'Drag-and-drop 11-stage board' },
          { route: 'skill_dna' as NavRoute, label: 'Sales IQ & Skill DNA', sub: 'Interactive 3D skill helix' },
        ].map((item) => (
          <button
            key={item.route}
            type="button"
            onClick={() => onNavigate(item.route)}
            className="group hs-glass hs-surface-lift text-left p-5 rounded-3xl hover:bg-white/85 hover:border-white cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-xs font-semibold text-[#0F172A]">{item.label}</p>
              <ArrowRight className="w-3.5 h-3.5 text-[#64748B] group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition-all shrink-0" />
            </div>
            <p className="text-[11px] text-[#475569] mt-1.5 leading-relaxed">{item.sub}</p>
          </button>
        ))}
      </section>

      {/* Bottom Bento Row: Recent Roleplays + Coach & Prospect Intelligence */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <LiquidGlassPanel className="lg:col-span-8 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--hs-border-glass)]">
            <div>
              <h2 className="font-display text-sm font-semibold text-[var(--hs-text-primary)]">Recent Sessions</h2>
              <p className="text-xs text-[var(--hs-text-secondary)] mt-0.5">Select any session to inspect its full evaluation and transcript</p>
            </div>
            {sessions.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-[#6366F1] dark:text-[#818CF8] hover:underline whitespace-nowrap cursor-pointer"
              >
                View all
              </button>
            )}
          </div>

          {recentSessions.length === 0 ? (
            <div className="p-8 flex-1 flex items-center justify-center">
              <EmptyState
                title="No roleplay sessions yet"
                description="Start your first DM Setter, High Ticket Closer, or Live Voice session to get honest scoring out of 100."
                action={
                  <GlassButton variant="primary" size="sm" onClick={() => onStartQuickMode('dm_setter')}>
                    Start first session
                  </GlassButton>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-[var(--hs-border-glass)]">
              {recentSessions.map((session) => (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => onOpenSession(session)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-200/40 dark:hover:bg-[#14161F]/80 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <Avatar src={session.prospect.avatarUrl} name={session.prospect.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--hs-text-primary)] truncate">
                        {session.title || session.prospect.fullName}
                      </p>
                      <p className="text-xs text-[var(--hs-text-secondary)] truncate mt-0.5">
                        {getModeLabel(session.mode)} · {session.industry} · {formatMoney(session.offerPrice, session.currency)} · {session.difficulty}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`font-mono tabular-nums text-sm font-semibold ${
                      session.report.totalScore >= 75
                        ? 'text-emerald-600 dark:text-[#10B981]'
                        : session.report.totalScore >= 55
                        ? 'text-amber-600 dark:text-[#F59E0B]'
                        : 'text-rose-600 dark:text-[#EF4444]'
                    }`}>
                      {session.report.totalScore}/100
                    </p>
                    <p className="text-[11px] text-[var(--hs-text-muted)] mt-0.5">
                      {session.report.outcomeVerdict}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </LiquidGlassPanel>

        <div className="lg:col-span-4 flex flex-col gap-5">
          <LiquidGlassPanel accent="violet" className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <Avatar src={COACH_AVATAR} name="David Reid" size="md" />
              <div className="min-w-0">
                <h2 className="font-display text-sm font-semibold text-[var(--hs-text-primary)]">David Reid</h2>
                <p className="text-xs text-[var(--hs-text-secondary)]">AI Sales Coach</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[var(--hs-text-secondary)]">
              Share a tough objection or cold transcript for clear rewrites and a focused practice plan.
            </p>
            <GlassButton variant="glass" size="sm" onClick={() => onNavigate('coach')} className="w-full">
              <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6] dark:text-[#A78BFA]" />
              Open AI Sales Coach
            </GlassButton>
          </LiquidGlassPanel>

          <GlassCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-display text-xs font-semibold text-[var(--hs-text-primary)]">Prospect Intelligence</p>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="font-mono text-[11px] font-medium text-[#6366F1] dark:text-[#818CF8] hover:underline cursor-pointer tabular-nums"
              >
                {prospectCount} saved
              </button>
            </div>
            {tier !== 'low' && (
              <div className="h-28 rounded-2xl overflow-hidden bg-gradient-to-br from-white/70 to-[#EEF2FF]/65 border border-white/85">
                <Suspense fallback={null}>
                  <LazyProspectIntelligenceNodes
                    tier={tier}
                    isDark={false}
                    nodeCount={prospectCount || stats.totalSessions}
                  />
                </Suspense>
              </div>
            )}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2 min-w-0">
                {photoUrl ? (
                  <img src={photoUrl} alt={displayName} className="w-6 h-6 rounded-full object-cover shrink-0 border border-white/90 shadow-sm" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                    {firstName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <span className="text-[11px] text-[var(--hs-text-secondary)] truncate">{email || displayName}</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('academy')}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--hs-text-secondary)] hover:text-[#6366F1] dark:hover:text-[#818CF8] cursor-pointer shrink-0 transition-colors"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                Academy
              </button>
            </div>
            {recentActivities.length > 0 && (
              <p className="text-[11px] text-[var(--hs-text-muted)] truncate pt-2 border-t border-[var(--hs-border-glass)]">
                Latest: {recentActivities[0].title}
              </p>
            )}
          </GlassCard>
        </div>
      </section>
    </div>
  );
};

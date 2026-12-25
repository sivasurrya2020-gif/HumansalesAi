import {
  AppSettings,
  CoachMessage,
  DailyAcademyPlan,
  DailyTargetConfig,
  ProgressStats,
  SalesCompanyState,
  SavedSession,
  TonalityComparison,
} from '../types';
import { DEFAULT_SALES_COMPANY_STATE } from '../data/ultimateConstants';
import { saveCloudWorkspaceState } from './cloudWorkspace';

const SESSIONS_KEY = 'humansales_ai_sessions_v1';
const SETTINGS_KEY = 'humansales_ai_settings_v1';
const COACH_KEY = 'humansales_ai_coach_messages_v1';
const ACADEMY_KEY = 'humansales_ai_academy_v1';
const TONALITY_KEY = 'humansales_ai_tonality_v1';
const TARGETS_KEY = 'humansales_ai_daily_targets_v1';
const COMPANY_KEY = 'humansales_ai_company_state_v1';

let activeStorageUid: string | null = null;

export function setActiveStorageUser(uid: string | null): void {
  activeStorageUid = uid;
}

function scopedKey(baseKey: string): string {
  return activeStorageUid ? `humansales_ai_u_${activeStorageUid}_${baseKey}` : baseKey;
}

function syncStateToCloud<T>(stateKey: string, value: T): void {
  if (!activeStorageUid) return;
  void saveCloudWorkspaceState(activeStorageUid, stateKey, value).catch((err) => {
    console.error(`Cloud state sync failed (${stateKey}):`, err);
  });
}

export function hydrateUserStorage(
  uid: string,
  data: {
    coachMessages?: CoachMessage[];
    academyPlan?: DailyAcademyPlan | null;
    tonalityComparisons?: Record<string, TonalityComparison>;
    dailyTargets?: DailyTargetConfig;
    salesCompanyState?: SalesCompanyState;
  }
): void {
  activeStorageUid = uid;
  try {
    if (data.coachMessages) {
      localStorage.setItem(scopedKey(COACH_KEY), JSON.stringify(data.coachMessages.slice(-60)));
    }
    if (data.academyPlan) {
      localStorage.setItem(scopedKey(ACADEMY_KEY), JSON.stringify(data.academyPlan));
    }
    if (data.tonalityComparisons) {
      localStorage.setItem(scopedKey(TONALITY_KEY), JSON.stringify(data.tonalityComparisons));
    }
    if (data.dailyTargets) {
      localStorage.setItem(scopedKey(TARGETS_KEY), JSON.stringify(data.dailyTargets));
    }
    if (data.salesCompanyState) {
      localStorage.setItem(scopedKey(COMPANY_KEY), JSON.stringify(data.salesCompanyState));
    }
  } catch {
    // ignore quota errors
  }
}

export const DEFAULT_SETTINGS: AppSettings = {
  showLiveEmotionPanel: true,
  realisticTypingSpeed: true,
  enableVoiceReadout: false,
  defaultDifficulty: 'Beginner',
  defaultOfferPrice: 3000,
  defaultIndustry: 'Business Coaching',
  defaultMarket: 'UK',
  defaultAccent: 'british',
  displayName: 'Sales Trainee',
  theme: 'dark',
  whisperCoachMode: 'beginner',
};

export const DEFAULT_DAILY_TARGETS: DailyTargetConfig = {
  conversations: 6,
  qualifiedProspects: 3,
  followUps: 2,
  appointments: 1,
  completedRoleplays: 4,
  objectionsHandled: 2,
};

export function loadSessions(): SavedSession[] {
  if (activeStorageUid) return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(scopedKey(SETTINGS_KEY));
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(scopedKey(SETTINGS_KEY), JSON.stringify(settings));
}

export function loadCoachMessages(): CoachMessage[] {
  try {
    const raw = localStorage.getItem(scopedKey(COACH_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCoachMessages(messages: CoachMessage[]): void {
  const trimmed = messages.slice(-60);
  localStorage.setItem(scopedKey(COACH_KEY), JSON.stringify(trimmed));
  syncStateToCloud('coach_messages', trimmed);
}

export function loadAcademyPlan(): DailyAcademyPlan | null {
  try {
    const raw = localStorage.getItem(scopedKey(ACADEMY_KEY));
    if (!raw) return null;
    return JSON.parse(raw) as DailyAcademyPlan;
  } catch {
    return null;
  }
}

export function saveAcademyPlan(plan: DailyAcademyPlan): void {
  try {
    localStorage.setItem(scopedKey(ACADEMY_KEY), JSON.stringify(plan));
  } catch {
    // ignore quota errors
  }
  syncStateToCloud('academy_plan', plan);
}

export function loadTonalityComparisons(): Record<string, TonalityComparison> {
  try {
    const raw = localStorage.getItem(scopedKey(TONALITY_KEY));
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TonalityComparison>;
  } catch {
    return {};
  }
}

export function saveTonalityComparisons(map: Record<string, TonalityComparison>): void {
  try {
    localStorage.setItem(scopedKey(TONALITY_KEY), JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
  syncStateToCloud('tonality_comparisons', map);
}

export function loadDailyTargets(): DailyTargetConfig {
  try {
    const raw = localStorage.getItem(scopedKey(TARGETS_KEY));
    if (!raw) return DEFAULT_DAILY_TARGETS;
    return { ...DEFAULT_DAILY_TARGETS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_DAILY_TARGETS;
  }
}

export function saveDailyTargets(config: DailyTargetConfig): void {
  try {
    localStorage.setItem(scopedKey(TARGETS_KEY), JSON.stringify(config));
  } catch {
    // ignore quota errors
  }
  syncStateToCloud('daily_targets', config);
}

export function loadSalesCompanyState(): SalesCompanyState {
  try {
    const raw = localStorage.getItem(scopedKey(COMPANY_KEY));
    if (!raw) return DEFAULT_SALES_COMPANY_STATE;
    return { ...DEFAULT_SALES_COMPANY_STATE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SALES_COMPANY_STATE;
  }
}

export function saveSalesCompanyState(state: SalesCompanyState): void {
  try {
    localStorage.setItem(scopedKey(COMPANY_KEY), JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
  syncStateToCloud('sales_company_state', state);
}

export function clearSettingsAndCoach(): void {
  localStorage.removeItem(scopedKey(COACH_KEY));
  localStorage.removeItem(scopedKey(SETTINGS_KEY));
  localStorage.removeItem(scopedKey(ACADEMY_KEY));
  localStorage.removeItem(scopedKey(TONALITY_KEY));
  localStorage.removeItem(scopedKey(TARGETS_KEY));
  localStorage.removeItem(scopedKey(COMPANY_KEY));
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getLocalDateKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function computeDailyStreak(sessions: SavedSession[]): number {
  if (sessions.length === 0) return 0;
  const uniqueDays = new Set(sessions.map((s) => getLocalDateKey(s.createdAt)));
  const today = new Date();
  let streak = 0;

  const todayKey = getLocalDateKey(today.toISOString());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday.toISOString());

  let cursor = new Date(today);
  if (!uniqueDays.has(todayKey) && uniqueDays.has(yesterdayKey)) {
    cursor = yesterday;
  } else if (!uniqueDays.has(todayKey)) {
    return 0;
  }

  while (uniqueDays.has(getLocalDateKey(cursor.toISOString()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

const MODE_LABEL: Record<string, string> = {
  dm_setter: 'DM',
  closer: 'Closer',
  live_call: 'Voice Call',
  cold_calling: 'Cold Call',
  no_mercy: 'No Mercy',
  competitor: 'Competitor',
  tonality: 'Tonality',
  audition: 'Audition',
  negotiation: 'Negotiation',
  follow_up: 'Follow-up',
  english: 'English',
  discovery_lab: 'Discovery Lab',
  deal_rescue: 'Deal Rescue',
  salary_negotiation: 'Salary Neg',
  interview: 'Interview',
};

export function computeProgressStats(sessions: SavedSession[]): ProgressStats {
  const totalSessions = sessions.length;
  const totalMessagesSent = sessions.reduce(
    (sum, s) => sum + s.messages.filter((m) => m.sender === 'user').length,
    0
  );
  const successfulAppointments = sessions.filter(
    (s) =>
      s.finalState.outcome === 'booked' || s.report.outcomeVerdict === 'Appointment Booked'
  ).length;
  const closedSessions = sessions.filter(
    (s) =>
      ['closer', 'live_call', 'no_mercy', 'competitor', 'negotiation', 'deal_rescue'].includes(s.mode) &&
      (s.finalState.outcome === 'closed_won' ||
        s.report.outcomeVerdict === 'Deal Closed' ||
        s.report.outcomeVerdict === 'Deal Recovered')
  );
  const simulatedSales = closedSessions.length;
  const totalRevenueClosed = closedSessions.reduce((sum, s) => sum + (s.offerPrice || 0), 0);

  const avg = (nums: number[]) =>
    nums.length === 0 ? 0 : Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);

  const byMode = (mode: string) => sessions.filter((s) => s.mode === mode);
  const dm = byMode('dm_setter');
  const closer = byMode('closer');
  const live = byMode('live_call');
  const cold = byMode('cold_calling');
  const noMercy = byMode('no_mercy');
  const competitor = byMode('competitor');
  const tonality = byMode('tonality');
  const audition = byMode('audition');
  const negotiation = byMode('negotiation');
  const followUp = byMode('follow_up');
  const english = byMode('english');
  const discoveryLab = byMode('discovery_lab');
  const dealRescue = byMode('deal_rescue');
  const salaryNeg = byMode('salary_negotiation');
  const interview = byMode('interview');

  const now = Date.now();
  const weekly = sessions.filter((s) => now - new Date(s.createdAt).getTime() <= 7 * 86400_000);
  const monthly = sessions.filter((s) => now - new Date(s.createdAt).getTime() <= 30 * 86400_000);
  const previousBatch = sessions.slice(weekly.length, weekly.length + Math.max(weekly.length, 5));

  const catBuckets = new Map<string, { scores: number[]; modes: Set<string> }>();
  for (const s of sessions) {
    const m = MODE_LABEL[s.mode] || 'Session';
    for (const c of s.report.categories || []) {
      const entry = catBuckets.get(c.name) ?? { scores: [], modes: new Set() };
      entry.scores.push(c.score);
      entry.modes.add(m);
      catBuckets.set(c.name, entry);
    }
  }

  const getBucketAvg = (keywords: string[]): number => {
    const matched: number[] = [];
    catBuckets.forEach((val, key) => {
      const lower = key.toLowerCase();
      if (keywords.some((k) => lower.includes(k))) {
        matched.push(...val.scores);
      }
    });
    if (matched.length === 0) return 0;
    return Math.round((matched.reduce((a, b) => a + b, 0) / matched.length) * 10) / 10;
  };

  const allSkills = Array.from(catBuckets.entries()).map(([name, val]) => ({
    name,
    averageScore: Math.round((val.scores.reduce((a, b) => a + b, 0) / val.scores.length) * 10) / 10,
    mode: val.modes.size > 1 ? 'Multiple' : Array.from(val.modes)[0],
  }));

  const weakestSkills = [...allSkills].sort((a, b) => a.averageScore - b.averageScore).slice(0, 5);
  const strongestSkills = [...allSkills].sort((a, b) => b.averageScore - a.averageScore).slice(0, 5);

  const latestAudition = audition[0];
  const auditionReadiness: ProgressStats['auditionReadiness'] = latestAudition
    ? latestAudition.report.auditionVerdict ||
      (latestAudition.report.outcomeVerdict === 'Pass'
        ? 'Pass'
        : latestAudition.report.outcomeVerdict === 'Not ready'
        ? 'Not ready'
        : 'Needs improvement')
    : 'Not assessed';

  // Transparent Career Readiness Index computed strictly from real completed records
  const avgScore = avg(sessions.map((s) => s.report.totalScore || 0));
  const distinctModesCompleted = new Set(sessions.map((s) => s.mode)).size;
  const careerReadinessScore =
    totalSessions === 0
      ? 0
      : Math.min(
          100,
          Math.round(
            avgScore * 0.45 +
              Math.min(25, distinctModesCompleted * 3) +
              Math.min(15, totalSessions * 1.2) +
              (auditionReadiness === 'Pass' ? 15 : auditionReadiness === 'Needs improvement' ? 7 : 0)
          )
        );

  const scoreTrend = [...sessions]
    .slice(0, 14)
    .reverse()
    .map((s, idx) => ({
      label: `#${Math.max(1, sessions.length - Math.min(13, sessions.length - 1) + idx)}`,
      score: s.report.totalScore || 0,
      mode: s.mode,
      date: new Date(s.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    }));

  return {
    totalSessions,
    totalConversations: totalSessions,
    totalMessagesSent,
    successfulAppointments,
    simulatedSales,
    totalRevenueClosed,
    averageScore: avgScore,
    dmAverageScore: avg(dm.map((s) => s.report.totalScore || 0)),
    closerAverageScore: avg(closer.map((s) => s.report.totalScore || 0)),
    liveCallAverageScore: avg(live.map((s) => s.report.totalScore || 0)),
    coldCallAverageScore: avg(cold.map((s) => s.report.totalScore || 0)),
    noMercyAverageScore: avg(noMercy.map((s) => s.report.totalScore || 0)),
    competitorAverageScore: avg(competitor.map((s) => s.report.totalScore || 0)),
    tonalityAverageScore: avg(tonality.map((s) => s.report.totalScore || 0)),
    auditionAverageScore: avg(audition.map((s) => s.report.totalScore || 0)),
    negotiationAverageScore: avg(negotiation.map((s) => s.report.totalScore || 0)),
    followUpAverageScore: avg(followUp.map((s) => s.report.totalScore || 0)),
    englishAverageScore: avg(english.map((s) => s.report.totalScore || 0)),
    discoveryLabAverageScore: avg(discoveryLab.map((s) => s.report.totalScore || 0)),
    dealRescueAverageScore: avg(dealRescue.map((s) => s.report.totalScore || 0)),
    salaryNegAverageScore: avg(salaryNeg.map((s) => s.report.totalScore || 0)),
    interviewAverageScore: avg(interview.map((s) => s.report.totalScore || 0)),
    dmSessionCount: dm.length,
    closerSessionCount: closer.length,
    liveCallSessionCount: live.length,
    coldCallSessionCount: cold.length,
    noMercySessionCount: noMercy.length,
    competitorSessionCount: competitor.length,
    tonalitySessionCount: tonality.length,
    auditionSessionCount: audition.length,
    negotiationSessionCount: negotiation.length,
    followUpSessionCount: followUp.length,
    englishSessionCount: english.length,
    discoveryLabSessionCount: discoveryLab.length,
    dealRescueSessionCount: dealRescue.length,
    salaryNegSessionCount: salaryNeg.length,
    interviewSessionCount: interview.length,
    objectionHandlingScore: getBucketAvg(['objection']),
    discoverySkillsScore: getBucketAvg(['discovery', 'pain', 'problem']),
    closingSkillsScore: getBucketAvg(['closing', 'appointment']),
    auditionReadiness,
    careerReadinessScore,
    weeklyAverageScore: avg(weekly.map((s) => s.report.totalScore || 0)),
    weeklySessionCount: weekly.length,
    monthlyAverageScore: avg(monthly.map((s) => s.report.totalScore || 0)),
    monthlySessionCount: monthly.length,
    previousAverageScore: avg(previousBatch.map((s) => s.report.totalScore || 0)),
    dailyStreak: computeDailyStreak(sessions),
    strongestSkills,
    weakestSkills,
    scoreTrend,
  };
}

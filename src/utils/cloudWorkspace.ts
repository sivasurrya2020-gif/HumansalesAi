import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ActivityRecord,
  BattleArenaResult,
  BootcampDayProgress,
  CallBreakdownReport,
  CertificationRecord,
  ChampionshipRecord,
  CoachMessage,
  CommissionScenario,
  ConversationIntelReport,
  CrmLead,
  DailyAcademyPlan,
  DailyTargetConfig,
  DealRoomRecord,
  EthicsAssessmentRecord,
  JobApplicationRecord,
  MultiChannelThread,
  ReplayRecord,
  ResumeDocument,
  SalesCompanyState,
  SavedProspectMemory,
  SavedSession,
  TonalityComparison,
} from '../types';
import { PsychologyAcademyProgress } from '../types/psychologyAcademy';
import { Phase2MasteryProgress } from '../types/phase2Mastery';
import { Phase3EnglishProgress } from '../types/phase3English';
import { Phase4StudioProgress } from '../types/phase4Studio';
import {
  Phase5AppointmentsProgress,
  Phase5InterviewsProgress,
  Phase5MindsetProgress,
} from '../types/phase5';
import { db, handleFirestoreError, OperationType, sanitizeDocId, stripUndefined } from './firebase';

export type WorkspaceCollectionName =
  | 'sessions'
  | 'prospects'
  | 'crm_leads'
  | 'activities'
  | 'bootcamp'
  | 'call_breakdowns'
  | 'comp_scenarios'
  | 'resumes'
  | 'conv_intel'
  | 'replays'
  | 'championships'
  | 'certifications'
  | 'job_applications'
  | 'multichannel_threads'
  | 'deal_rooms'
  | 'battle_results'
  | 'ethics_assessments'
  | 'workspace_state';

export interface CloudWorkspaceSnapshot {
  sessions: SavedSession[];
  prospects: SavedProspectMemory[];
  crmLeads: CrmLead[];
  activities: ActivityRecord[];
  bootcamp: BootcampDayProgress[];
  callBreakdowns: CallBreakdownReport[];
  compScenarios: CommissionScenario[];
  resumes: ResumeDocument[];
  convIntel: ConversationIntelReport[];
  replays: ReplayRecord[];
  championships: ChampionshipRecord[];
  certifications: CertificationRecord[];
  jobApplications: JobApplicationRecord[];
  multiChannelThreads: MultiChannelThread[];
  dealRooms: DealRoomRecord[];
  battleResults: BattleArenaResult[];
  ethicsAssessments: EthicsAssessmentRecord[];
  coachMessages?: CoachMessage[];
  academyPlan?: DailyAcademyPlan | null;
  tonalityComparisons?: Record<string, TonalityComparison>;
  dailyTargets?: DailyTargetConfig;
  salesCompanyState?: SalesCompanyState;
  psychologyProgress?: PsychologyAcademyProgress;
  phase2Progress?: Phase2MasteryProgress;
  phase3Progress?: Phase3EnglishProgress;
  phase4History?: Phase4StudioProgress;
  phase5Appointments?: Phase5AppointmentsProgress;
  phase5Interviews?: Phase5InterviewsProgress;
  phase5Mindset?: Phase5MindsetProgress;
  migrationCompletedAt?: string | null;
}

export interface LegacyDataSummary {
  totalRecords: number;
  sessionsCount: number;
  prospectsCount: number;
  crmLeadsCount: number;
  activitiesCount: number;
  bootcampCount: number;
  resumesCount: number;
  enterpriseCount: number;
  rawData: {
    sessions: SavedSession[];
    prospects: SavedProspectMemory[];
    crmLeads: CrmLead[];
    activities: ActivityRecord[];
    bootcamp: BootcampDayProgress[];
    callBreakdowns: CallBreakdownReport[];
    compScenarios: CommissionScenario[];
    resumes: ResumeDocument[];
    convIntel: ConversationIntelReport[];
    replays: ReplayRecord[];
    championships: ChampionshipRecord[];
    certifications: CertificationRecord[];
    jobApplications: JobApplicationRecord[];
    multiChannelThreads: MultiChannelThread[];
    dealRooms: DealRoomRecord[];
    battleResults: BattleArenaResult[];
    ethicsAssessments: EthicsAssessmentRecord[];
    coachMessages: CoachMessage[];
    academyPlan: DailyAcademyPlan | null;
    tonalityComparisons: Record<string, TonalityComparison>;
    dailyTargets: DailyTargetConfig | null;
    salesCompanyState: SalesCompanyState | null;
  };
}

export async function saveCloudRecord<T>(
  uid: string,
  colName: WorkspaceCollectionName,
  rawId: string,
  kind: string,
  payload: T,
  title?: string
): Promise<void> {
  if (!uid) return;
  const docId = sanitizeDocId(rawId);
  const path = `users/${uid}/${colName}/${docId}`;
  const ref = doc(db, 'users', uid, colName, docId);
  const cleanPayload = stripUndefined(payload as Record<string, unknown>);
  const cleanTitle = title ? String(title).slice(0, 240) : undefined;

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const updateData: Record<string, unknown> = {
        payload: cleanPayload,
        updatedAt: serverTimestamp(),
      };
      if (cleanTitle !== undefined) updateData.title = cleanTitle;
      await updateDoc(ref, updateData);
    } else {
      const createData: Record<string, unknown> = {
        id: docId,
        ownerId: uid,
        kind: kind.slice(0, 48),
        payload: cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanTitle !== undefined) createData.title = cleanTitle;
      await setDoc(ref, createData);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudRecord(
  uid: string,
  colName: WorkspaceCollectionName,
  rawId: string
): Promise<void> {
  if (!uid) return;
  const docId = sanitizeDocId(rawId);
  const path = `users/${uid}/${colName}/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, colName, docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

async function listCollection<T>(
  uid: string,
  colName: WorkspaceCollectionName,
  maxItems = 150
): Promise<T[]> {
  const path = `users/${uid}/${colName}`;
  try {
    const q = query(
      collection(db, 'users', uid, colName),
      where('ownerId', '==', uid),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data()?.payload as T | undefined)
      .filter((v): v is T => v !== undefined && v !== null);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCloudWorkspaceState<T>(uid: string, stateKey: string, value: T): Promise<void> {
  await saveCloudRecord(uid, 'workspace_state', stateKey, 'state', { value }, stateKey);
}

export async function loadCloudWorkspace(uid: string): Promise<CloudWorkspaceSnapshot> {
  const [
    sessions,
    prospects,
    crmLeads,
    activities,
    bootcamp,
    callBreakdowns,
    compScenarios,
    resumes,
    convIntel,
    replays,
    championships,
    certifications,
    jobApplications,
    multiChannelThreads,
    dealRooms,
    battleResults,
    ethicsAssessments,
    stateDocs,
  ] = await Promise.all([
    listCollection<SavedSession>(uid, 'sessions', 200),
    listCollection<SavedProspectMemory>(uid, 'prospects', 200),
    listCollection<CrmLead>(uid, 'crm_leads', 200),
    listCollection<ActivityRecord>(uid, 'activities', 100),
    listCollection<BootcampDayProgress>(uid, 'bootcamp', 40),
    listCollection<CallBreakdownReport>(uid, 'call_breakdowns', 100),
    listCollection<CommissionScenario>(uid, 'comp_scenarios', 100),
    listCollection<ResumeDocument>(uid, 'resumes', 50),
    listCollection<ConversationIntelReport>(uid, 'conv_intel', 100),
    listCollection<ReplayRecord>(uid, 'replays', 100),
    listCollection<ChampionshipRecord>(uid, 'championships', 100),
    listCollection<CertificationRecord>(uid, 'certifications', 50),
    listCollection<JobApplicationRecord>(uid, 'job_applications', 100),
    listCollection<MultiChannelThread>(uid, 'multichannel_threads', 100),
    listCollection<DealRoomRecord>(uid, 'deal_rooms', 100),
    listCollection<BattleArenaResult>(uid, 'battle_results', 100),
    listCollection<EthicsAssessmentRecord>(uid, 'ethics_assessments', 100),
    (async () => {
      const path = `users/${uid}/workspace_state`;
      try {
        const q = query(
          collection(db, 'users', uid, 'workspace_state'),
          where('ownerId', '==', uid),
          limit(30)
        );
        const snap = await getDocs(q);
        const map: Record<string, unknown> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          if (data?.id && data?.payload && 'value' in data.payload) {
            map[String(data.id)] = data.payload.value;
          }
        });
        return map;
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    })(),
  ]);

  sessions.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  prospects.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  crmLeads.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  activities.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  bootcamp.sort((a, b) => a.dayNumber - b.dayNumber);

  const metaMigration = stateDocs['meta_migration'] as { completedAt?: string } | undefined;

  return {
    sessions,
    prospects,
    crmLeads,
    activities,
    bootcamp,
    callBreakdowns,
    compScenarios,
    resumes,
    convIntel,
    replays,
    championships,
    certifications,
    jobApplications,
    multiChannelThreads,
    dealRooms,
    battleResults,
    ethicsAssessments,
    coachMessages: Array.isArray(stateDocs['coach_messages'])
      ? (stateDocs['coach_messages'] as CoachMessage[])
      : undefined,
    academyPlan: (stateDocs['academy_plan'] as DailyAcademyPlan | null) ?? undefined,
    tonalityComparisons: (stateDocs['tonality_comparisons'] as Record<string, TonalityComparison>) ?? undefined,
    dailyTargets: (stateDocs['daily_targets'] as DailyTargetConfig) ?? undefined,
    salesCompanyState: (stateDocs['sales_company_state'] as SalesCompanyState) ?? undefined,
    psychologyProgress: (stateDocs['psychology_academy_progress'] as PsychologyAcademyProgress) ?? undefined,
    phase2Progress: (stateDocs['phase2_mastery_progress'] as Phase2MasteryProgress) ?? undefined,
    phase3Progress: (stateDocs['phase3_english_progress'] as Phase3EnglishProgress) ?? undefined,
    phase4History: (stateDocs['phase4_video_studio_history'] as Phase4StudioProgress) ?? undefined,
    phase5Appointments: (stateDocs['phase5_appointments'] as Phase5AppointmentsProgress) ?? undefined,
    phase5Interviews: (stateDocs['phase5_interviews'] as Phase5InterviewsProgress) ?? undefined,
    phase5Mindset: (stateDocs['phase5_mindset'] as Phase5MindsetProgress) ?? undefined,
    migrationCompletedAt: metaMigration?.completedAt ?? null,
  };
}

export async function clearCloudWorkspace(uid: string): Promise<void> {
  const cols: WorkspaceCollectionName[] = [
    'sessions',
    'prospects',
    'crm_leads',
    'activities',
    'bootcamp',
    'call_breakdowns',
    'comp_scenarios',
    'resumes',
    'conv_intel',
    'replays',
    'championships',
    'certifications',
    'job_applications',
    'multichannel_threads',
    'deal_rooms',
    'battle_results',
    'ethics_assessments',
    'workspace_state',
  ];

  for (const colName of cols) {
    const path = `users/${uid}/${colName}`;
    try {
      const q = query(collection(db, 'users', uid, colName), where('ownerId', '==', uid), limit(200));
      const snap = await getDocs(q);
      if (snap.empty) continue;
      let batch = writeBatch(db);
      let count = 0;
      for (const d of snap.docs) {
        batch.delete(d.ref);
        count++;
        if (count >= 400) {
          await batch.commit();
          batch = writeBatch(db);
          count = 0;
        }
      }
      if (count > 0) await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }
}

// ── Non-Destructive Legacy Local Data Detection & Copy Migration ──

function readAllFromLegacyStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve) => {
    if (!db.objectStoreNames.contains(storeName)) {
      resolve([]);
      return;
    }
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

function readLegacyDbReadOnly(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open('humansales_ai_db');
      req.onupgradeneeded = () => {
        // Never create/modify legacy DB if it doesn't already exist
        req.transaction?.abort();
        resolve(null);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function safeParseJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function detectLegacyLocalData(): Promise<LegacyDataSummary | null> {
  const legacyDb = await readLegacyDbReadOnly();
  let sessions: SavedSession[] = [];
  let prospects: SavedProspectMemory[] = [];
  let crmLeads: CrmLead[] = [];
  let activities: ActivityRecord[] = [];
  let bootcamp: BootcampDayProgress[] = [];
  let callBreakdowns: CallBreakdownReport[] = [];
  let compScenarios: CommissionScenario[] = [];
  let resumes: ResumeDocument[] = [];
  let convIntel: ConversationIntelReport[] = [];
  let replays: ReplayRecord[] = [];
  let championships: ChampionshipRecord[] = [];
  let certifications: CertificationRecord[] = [];
  let jobApplications: JobApplicationRecord[] = [];
  let multiChannelThreads: MultiChannelThread[] = [];
  let dealRooms: DealRoomRecord[] = [];
  let battleResults: BattleArenaResult[] = [];
  let ethicsAssessments: EthicsAssessmentRecord[] = [];

  if (legacyDb) {
    try {
      [
        sessions,
        prospects,
        crmLeads,
        activities,
        bootcamp,
        callBreakdowns,
        compScenarios,
        resumes,
        convIntel,
        replays,
        championships,
        certifications,
        jobApplications,
        multiChannelThreads,
        dealRooms,
        battleResults,
        ethicsAssessments,
      ] = await Promise.all([
        readAllFromLegacyStore<SavedSession>(legacyDb, 'sessions'),
        readAllFromLegacyStore<SavedProspectMemory>(legacyDb, 'prospects'),
        readAllFromLegacyStore<CrmLead>(legacyDb, 'crm_leads'),
        readAllFromLegacyStore<ActivityRecord>(legacyDb, 'activities'),
        readAllFromLegacyStore<BootcampDayProgress>(legacyDb, 'bootcamp'),
        readAllFromLegacyStore<CallBreakdownReport>(legacyDb, 'call_breakdowns'),
        readAllFromLegacyStore<CommissionScenario>(legacyDb, 'comp_scenarios'),
        readAllFromLegacyStore<ResumeDocument>(legacyDb, 'resumes'),
        readAllFromLegacyStore<ConversationIntelReport>(legacyDb, 'conv_intel'),
        readAllFromLegacyStore<ReplayRecord>(legacyDb, 'replays'),
        readAllFromLegacyStore<ChampionshipRecord>(legacyDb, 'championships'),
        readAllFromLegacyStore<CertificationRecord>(legacyDb, 'certifications'),
        readAllFromLegacyStore<JobApplicationRecord>(legacyDb, 'job_applications'),
        readAllFromLegacyStore<MultiChannelThread>(legacyDb, 'multichannel_threads'),
        readAllFromLegacyStore<DealRoomRecord>(legacyDb, 'deal_rooms'),
        readAllFromLegacyStore<BattleArenaResult>(legacyDb, 'battle_results'),
        readAllFromLegacyStore<EthicsAssessmentRecord>(legacyDb, 'ethics_assessments'),
      ]);
    } finally {
      legacyDb.close();
    }
  }

  // Include legacy localStorage sessions fallback if IndexedDB was empty
  if (sessions.length === 0) {
    sessions = safeParseJson<SavedSession[]>('humansales_ai_sessions_v1', []);
  }
  if (prospects.length === 0) {
    prospects = safeParseJson<SavedProspectMemory[]>('humansales_ai_prospects_v1', []);
  }

  const coachMessages = safeParseJson<CoachMessage[]>('humansales_ai_coach_messages_v1', []);
  const academyPlan = safeParseJson<DailyAcademyPlan | null>('humansales_ai_academy_v1', null);
  const tonalityComparisons = safeParseJson<Record<string, TonalityComparison>>('humansales_ai_tonality_v1', {});
  const dailyTargets = safeParseJson<DailyTargetConfig | null>('humansales_ai_daily_targets_v1', null);
  const salesCompanyState = safeParseJson<SalesCompanyState | null>('humansales_ai_company_state_v1', null);

  const enterpriseCount =
    convIntel.length +
    replays.length +
    championships.length +
    certifications.length +
    jobApplications.length +
    multiChannelThreads.length +
    dealRooms.length +
    battleResults.length +
    ethicsAssessments.length;

  const totalRecords =
    sessions.length +
    prospects.length +
    crmLeads.length +
    activities.length +
    bootcamp.length +
    callBreakdowns.length +
    compScenarios.length +
    resumes.length +
    enterpriseCount +
    (coachMessages.length > 0 ? 1 : 0);

  if (totalRecords === 0) return null;

  return {
    totalRecords,
    sessionsCount: sessions.length,
    prospectsCount: prospects.length,
    crmLeadsCount: crmLeads.length,
    activitiesCount: activities.length,
    bootcampCount: bootcamp.length,
    resumesCount: resumes.length,
    enterpriseCount,
    rawData: {
      sessions,
      prospects,
      crmLeads,
      activities,
      bootcamp,
      callBreakdowns,
      compScenarios,
      resumes,
      convIntel,
      replays,
      championships,
      certifications,
      jobApplications,
      multiChannelThreads,
      dealRooms,
      battleResults,
      ethicsAssessments,
      coachMessages,
      academyPlan,
      tonalityComparisons,
      dailyTargets,
      salesCompanyState,
    },
  };
}

export async function migrateLegacyDataToUser(uid: string, summary: LegacyDataSummary): Promise<number> {
  const { rawData } = summary;
  const tasks: Array<{ col: WorkspaceCollectionName; id: string; kind: string; title?: string; payload: unknown }> = [];

  rawData.sessions.forEach((s) => tasks.push({ col: 'sessions', id: s.id, kind: 'session', title: `${s.mode} - ${s.industry}`, payload: s }));
  rawData.prospects.forEach((p) => tasks.push({ col: 'prospects', id: p.id, kind: 'prospect', title: p.name, payload: p }));
  rawData.crmLeads.forEach((c) => tasks.push({ col: 'crm_leads', id: c.id, kind: 'crm_lead', title: c.name, payload: c }));
  rawData.activities.forEach((a) => tasks.push({ col: 'activities', id: a.id, kind: 'activity', title: a.title, payload: a }));
  rawData.bootcamp.forEach((b) => tasks.push({ col: 'bootcamp', id: `day-${b.dayNumber}`, kind: 'bootcamp', title: `Day ${b.dayNumber}`, payload: b }));
  rawData.callBreakdowns.forEach((b) => tasks.push({ col: 'call_breakdowns', id: b.sessionId, kind: 'breakdown', title: b.sessionId, payload: b }));
  rawData.compScenarios.forEach((c) => tasks.push({ col: 'comp_scenarios', id: c.id, kind: 'comp', title: c.name, payload: c }));
  rawData.resumes.forEach((r) => tasks.push({ col: 'resumes', id: r.id, kind: 'resume', title: r.fullName || r.rolePreset, payload: r }));
  rawData.convIntel.forEach((r) => tasks.push({ col: 'conv_intel', id: r.sessionId, kind: 'conv_intel', title: r.sessionId, payload: r }));
  rawData.replays.forEach((r) => tasks.push({ col: 'replays', id: r.id, kind: 'replay', title: r.prospectName, payload: r }));
  rawData.championships.forEach((c) => tasks.push({ col: 'championships', id: c.id, kind: 'championship', title: c.challengeTitle, payload: c }));
  rawData.certifications.forEach((c) => tasks.push({ col: 'certifications', id: c.certId || c.id, kind: 'certification', title: c.title, payload: c }));
  rawData.jobApplications.forEach((j) => tasks.push({ col: 'job_applications', id: j.id, kind: 'job', title: `${j.role} - ${j.company}`, payload: j }));
  rawData.multiChannelThreads.forEach((t) => tasks.push({ col: 'multichannel_threads', id: t.id, kind: 'multichannel', title: t.prospectName, payload: t }));
  rawData.dealRooms.forEach((d) => tasks.push({ col: 'deal_rooms', id: d.id, kind: 'deal_room', title: d.title, payload: d }));
  rawData.battleResults.forEach((b) => tasks.push({ col: 'battle_results', id: b.id, kind: 'battle', title: b.scenarioTitle, payload: b }));
  rawData.ethicsAssessments.forEach((e) => tasks.push({ col: 'ethics_assessments', id: e.id, kind: 'ethics', title: e.scenarioTitle, payload: e }));

  if (rawData.coachMessages.length > 0) {
    tasks.push({ col: 'workspace_state', id: 'coach_messages', kind: 'state', title: 'coach_messages', payload: { value: rawData.coachMessages.slice(-60) } });
  }
  if (rawData.academyPlan) {
    tasks.push({ col: 'workspace_state', id: 'academy_plan', kind: 'state', title: 'academy_plan', payload: { value: rawData.academyPlan } });
  }
  if (Object.keys(rawData.tonalityComparisons).length > 0) {
    tasks.push({ col: 'workspace_state', id: 'tonality_comparisons', kind: 'state', title: 'tonality_comparisons', payload: { value: rawData.tonalityComparisons } });
  }
  if (rawData.dailyTargets) {
    tasks.push({ col: 'workspace_state', id: 'daily_targets', kind: 'state', title: 'daily_targets', payload: { value: rawData.dailyTargets } });
  }
  if (rawData.salesCompanyState) {
    tasks.push({ col: 'workspace_state', id: 'sales_company_state', kind: 'state', title: 'sales_company_state', payload: { value: rawData.salesCompanyState } });
  }

  let copied = 0;
  // Write in small parallel chunks (original legacy DB is NEVER modified or deleted)
  for (let i = 0; i < tasks.length; i += 8) {
    const chunk = tasks.slice(i, i + 8);
    await Promise.all(
      chunk.map((t) =>
        saveCloudRecord(uid, t.col, t.id, t.kind, t.payload, t.title).then(() => {
          copied++;
        })
      )
    );
  }

  await saveCloudWorkspaceState(uid, 'meta_migration', {
    completedAt: new Date().toISOString(),
    copiedCount: copied,
  });

  // Record a non-destructive marker in localStorage so we don't re-prompt the same browser+user
  try {
    const raw = localStorage.getItem('humansales_ai_legacy_migrated_uids');
    const arr: string[] = raw ? JSON.parse(raw) : [];
    if (!arr.includes(uid)) {
      arr.push(uid);
      localStorage.setItem('humansales_ai_legacy_migrated_uids', JSON.stringify(arr));
    }
  } catch {
    // ignore storage errors
  }

  return copied;
}

export function isLegacyPromptDismissedForUser(uid: string): boolean {
  try {
    const migratedRaw = localStorage.getItem('humansales_ai_legacy_migrated_uids');
    const migrated: string[] = migratedRaw ? JSON.parse(migratedRaw) : [];
    if (migrated.includes(uid)) return true;
    const dismissedRaw = localStorage.getItem('humansales_ai_legacy_dismissed_uids');
    const dismissed: string[] = dismissedRaw ? JSON.parse(dismissedRaw) : [];
    return dismissed.includes(uid);
  } catch {
    return false;
  }
}

export function dismissLegacyPromptForUser(uid: string): void {
  try {
    const dismissedRaw = localStorage.getItem('humansales_ai_legacy_dismissed_uids');
    const dismissed: string[] = dismissedRaw ? JSON.parse(dismissedRaw) : [];
    if (!dismissed.includes(uid)) {
      dismissed.push(uid);
      localStorage.setItem('humansales_ai_legacy_dismissed_uids', JSON.stringify(dismissed));
    }
  } catch {
    // ignore
  }
}

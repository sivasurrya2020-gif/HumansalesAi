import {
  ActivityRecord,
  BattleArenaResult,
  BootcampDayProgress,
  CallBreakdownReport,
  CertificationRecord,
  ChampionshipRecord,
  CommissionScenario,
  ConversationIntelReport,
  CrmDealStage,
  CrmLead,
  DealRoomRecord,
  EthicsAssessmentRecord,
  JobApplicationRecord,
  MultiChannelThread,
  ReplayRecord,
  ResumeDocument,
  SavedProspectMemory,
  SavedSession,
} from '../types';
import { createSeedActivities, DEMO_CRM_LEADS } from '../data/ultimateConstants';
import {
  clearCloudWorkspace,
  CloudWorkspaceSnapshot,
  deleteCloudRecord,
  saveCloudRecord,
  WorkspaceCollectionName,
} from './cloudWorkspace';

/**
 * Shared persistent repository backed by user-isolated IndexedDB + Cloud Firestore.
 * Legacy `humansales_ai_db` is never overwritten or deleted when switching to user accounts.
 */

const LEGACY_DB_NAME = 'humansales_ai_db';
const DB_VERSION = 4;
let activeWorkspaceUid: string | null = null;

function getDbName(): string {
  return activeWorkspaceUid ? `humansales_ai_ws_${activeWorkspaceUid}` : LEGACY_DB_NAME;
}

export function setActiveWorkspaceUser(uid: string | null): void {
  activeWorkspaceUid = uid;
}

function mirrorUpsert<T>(col: WorkspaceCollectionName, id: string, kind: string, payload: T, title?: string): void {
  if (!activeWorkspaceUid) return;
  void saveCloudRecord(activeWorkspaceUid, col, id, kind, payload, title).catch((err) => {
    console.error(`Cloud sync upsert failed (${col}/${id}):`, err);
  });
}

function mirrorDelete(col: WorkspaceCollectionName, id: string): void {
  if (!activeWorkspaceUid) return;
  void deleteCloudRecord(activeWorkspaceUid, col, id).catch((err) => {
    console.error(`Cloud sync delete failed (${col}/${id}):`, err);
  });
}
const STORE_SESSIONS = 'sessions';
const STORE_PROSPECTS = 'prospects';
const STORE_CRM = 'crm_leads';
const STORE_ACTIVITIES = 'activities';
const STORE_BOOTCAMP = 'bootcamp';
const STORE_BREAKDOWNS = 'call_breakdowns';
const STORE_COMP = 'comp_scenarios';
const STORE_RESUMES = 'resumes';
const STORE_CONV_INTEL = 'conv_intel';
const STORE_REPLAYS = 'replays';
const STORE_CHAMPS = 'championships';
const STORE_CERTS = 'certifications';
const STORE_JOBS = 'job_applications';
const STORE_MULTICHANNEL = 'multichannel_threads';
const STORE_DEAL_ROOMS = 'deal_rooms';
const STORE_BATTLES = 'battle_results';
const STORE_ETHICS = 'ethics_assessments';

const LEGACY_LS_KEY = 'humansales_ai_sessions_v1';
const LEGACY_PROSPECTS_KEY = 'humansales_ai_prospects_v1';

export interface WorkspaceExportBundle {
  exportedAt: string;
  version: number;
  sessions: SavedSession[];
  prospects: SavedProspectMemory[];
  crmLeads: CrmLead[];
  activities: ActivityRecord[];
  bootcamp: BootcampDayProgress[];
  commissionScenarios: CommissionScenario[];
  resumes: ResumeDocument[];
  replays?: ReplayRecord[];
  championships?: ChampionshipRecord[];
  certifications?: CertificationRecord[];
  jobApplications?: JobApplicationRecord[];
  multiChannelThreads?: MultiChannelThread[];
  dealRooms?: DealRoomRecord[];
  battleResults?: BattleArenaResult[];
  ethicsAssessments?: EthicsAssessmentRecord[];
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable in this browser'));
      return;
    }
    const req = indexedDB.open(getDbName(), DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
        const s = db.createObjectStore(STORE_SESSIONS, { keyPath: 'id' });
        s.createIndex('createdAt', 'createdAt', { unique: false });
        s.createIndex('mode', 'mode', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PROSPECTS)) {
        const p = db.createObjectStore(STORE_PROSPECTS, { keyPath: 'id' });
        p.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_CRM)) {
        const c = db.createObjectStore(STORE_CRM, { keyPath: 'id' });
        c.createIndex('updatedAt', 'updatedAt', { unique: false });
        c.createIndex('stage', 'stage', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_ACTIVITIES)) {
        const a = db.createObjectStore(STORE_ACTIVITIES, { keyPath: 'id' });
        a.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_BOOTCAMP)) {
        db.createObjectStore(STORE_BOOTCAMP, { keyPath: 'dayNumber' });
      }
      if (!db.objectStoreNames.contains(STORE_BREAKDOWNS)) {
        db.createObjectStore(STORE_BREAKDOWNS, { keyPath: 'sessionId' });
      }
      if (!db.objectStoreNames.contains(STORE_COMP)) {
        db.createObjectStore(STORE_COMP, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_RESUMES)) {
        db.createObjectStore(STORE_RESUMES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CONV_INTEL)) {
        db.createObjectStore(STORE_CONV_INTEL, { keyPath: 'sessionId' });
      }
      if (!db.objectStoreNames.contains(STORE_REPLAYS)) {
        db.createObjectStore(STORE_REPLAYS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CHAMPS)) {
        db.createObjectStore(STORE_CHAMPS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CERTS)) {
        db.createObjectStore(STORE_CERTS, { keyPath: 'certId' });
      }
      if (!db.objectStoreNames.contains(STORE_JOBS)) {
        db.createObjectStore(STORE_JOBS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_MULTICHANNEL)) {
        db.createObjectStore(STORE_MULTICHANNEL, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_DEAL_ROOMS)) {
        db.createObjectStore(STORE_DEAL_ROOMS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BATTLES)) {
        db.createObjectStore(STORE_BATTLES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_ETHICS)) {
        db.createObjectStore(STORE_ETHICS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

function readLegacyLocalStorage(): SavedSession[] {
  if (activeWorkspaceUid) return [];
  try {
    const raw = localStorage.getItem(LEGACY_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLegacyBackup(sessions: SavedSession[]): void {
  if (activeWorkspaceUid) return;
  try {
    localStorage.setItem(LEGACY_LS_KEY, JSON.stringify(sessions.slice(0, 60)));
  } catch {
    // ignore quota errors
  }
}

function readLegacyProspects(): SavedProspectMemory[] {
  if (activeWorkspaceUid) return [];
  try {
    const raw = localStorage.getItem(LEGACY_PROSPECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLegacyProspects(list: SavedProspectMemory[]): void {
  if (activeWorkspaceUid) return;
  try {
    localStorage.setItem(LEGACY_PROSPECTS_KEY, JSON.stringify(list.slice(0, 120)));
  } catch {
    // ignore quota errors
  }
}

async function getAllFromStore<T>(db: IDBDatabase, storeName: string, sortField?: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => {
      const items = (req.result as Record<string, unknown>[]) || [];
      if (sortField) {
        items.sort(
          (a, b) =>
            new Date(String(b[sortField] || 0)).getTime() - new Date(String(a[sortField] || 0)).getTime()
        );
      }
      resolve(items as T[]);
    };
    req.onerror = () => reject(req.error || new Error(`Failed to read ${storeName}`));
  });
}

async function putToStore<T>(db: IDBDatabase, storeName: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error(`Failed to write ${storeName}`));
  });
}

async function removeFromStore(db: IDBDatabase, storeName: string, key: IDBValidKey): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error(`Failed to delete from ${storeName}`));
  });
}

async function clearStore(db: IDBDatabase, storeName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error(`Failed to clear ${storeName}`));
  });
}

export function buildProspectMemoryFromSession(
  session: SavedSession,
  existing?: SavedProspectMemory
): SavedProspectMemory {
  const id = session.prospectId || session.prospect.id || existing?.id || `pr-${session.id}`;
  const snippetLines = session.messages
    .filter((m) => !m.isSystemNote)
    .slice(-8)
    .map((m) => `${m.sender === 'user' ? 'You' : session.prospect.fullName}: ${m.text.slice(0, 140)}`);

  const prevDetails = existing?.previousConversationDetails || [];
  const mergedDetails = [...prevDetails, ...snippetLines].slice(-18);

  return {
    id,
    name: session.prospect.fullName,
    age: session.prospect.age || existing?.age || 35,
    ageRange: session.prospect.ageRange || existing?.ageRange || 'mid_career',
    country: session.market || session.prospect.country || existing?.country || 'UK',
    location: session.prospect.location || existing?.location || 'London',
    industry: session.industry || existing?.industry || 'Business Coaching',
    occupation: session.prospect.occupation || existing?.occupation || 'Business owner',
    personality: session.personality || existing?.personality || 'Skeptical prospect',
    background: session.prospect.hiddenBackstory || session.prospect.bio || existing?.background || '',
    goals: session.prospect.personalGoals || existing?.goals || [],
    problems: session.prospect.personalProblems || existing?.problems || [],
    previousExperiences: session.prospect.previousExperiences || existing?.previousExperiences || '',
    financialConcerns: session.prospect.financialConcerns || existing?.financialConcerns || '',
    buyingMotivations: session.prospect.buyingMotivations || existing?.buyingMotivations || [],
    hiddenObjections: session.prospect.hiddenObjections || existing?.hiddenObjections || [],
    communicationPreferences: session.prospect.communicationStyle || existing?.communicationPreferences || '',
    trustLevel: session.finalState.trustScore ?? existing?.trustLevel ?? 35,
    lastSessionId: session.id,
    lastMode: session.mode,
    lastSummary: session.report.executiveSummary?.slice(0, 260) || existing?.lastSummary || '',
    previousConversationDetails: mergedDetails,
    conversationCount: (existing?.conversationCount || 0) + 1,
    avatarUrl: session.prospect.avatarUrl || existing?.avatarUrl || '',
    createdAt: existing?.createdAt || session.createdAt,
    updatedAt: new Date().toISOString(),
  };
}

function mapVerdictToCrmStage(session: SavedSession): { stage: CrmDealStage; outcome: CrmLead['dealOutcome']; appointment: CrmLead['appointmentStatus']; status: CrmLead['status'] } {
  const v = session.report.outcomeVerdict;
  if (v === 'Deal Closed' || v === 'Deal Recovered') {
    return { stage: 'Won', outcome: 'Won', appointment: 'Completed', status: 'Closed' };
  }
  if (v === 'Appointment Booked') {
    return { stage: 'Appointment Booked', outcome: 'Open', appointment: 'Booked', status: 'Warm' };
  }
  if (v === 'Follow-up Agreed' || v === 'Decision Postponed') {
    return { stage: 'Follow-up Required', outcome: 'Postponed', appointment: 'Pending', status: 'Warm' };
  }
  if (v === 'Prospect Lost' || v === 'Hung Up / Rejected' || v === 'Deal Lost') {
    return { stage: 'Lost', outcome: 'Lost', appointment: 'None', status: 'Closed' };
  }
  if (session.mode === 'negotiation') {
    return { stage: 'Negotiation', outcome: 'Open', appointment: 'Completed', status: 'Warm' };
  }
  if (session.mode === 'closer' || session.mode === 'live_call' || session.mode === 'no_mercy' || session.mode === 'competitor') {
    return { stage: 'Call Completed', outcome: 'Open', appointment: 'Completed', status: 'Warm' };
  }
  if (session.mode === 'discovery_lab') {
    return { stage: 'Qualified', outcome: 'Open', appointment: 'Pending', status: 'Warm' };
  }
  if (session.mode === 'cold_calling') {
    return { stage: 'Contacted', outcome: 'Open', appointment: 'None', status: 'Active' };
  }
  return { stage: 'Responded', outcome: 'Open', appointment: 'None', status: 'Active' };
}

function buildCrmLeadFromSession(session: SavedSession, existing?: CrmLead): CrmLead {
  const mapped = mapVerdictToCrmStage(session);
  const newObjections = session.report.objectionsRaised?.length
    ? session.report.objectionsRaised
    : session.objectionType && session.objectionType !== 'Natural mix (hidden during call)'
    ? [session.objectionType]
    : [];
  const mergedObjections = Array.from(new Set([...(existing?.objectionHistory || []), ...newObjections]));
  const sessionIds = Array.from(new Set([session.id, ...(existing?.sessionIds || [])]));
  const noteText = `[${session.mode.replace('_', ' ')}] ${session.report.totalScore}/100 (${session.report.outcomeVerdict}) — ${session.report.executiveSummary?.slice(0, 180) || 'Roleplay logged.'}`;

  return {
    id: existing?.id || session.crmLeadId || `lead-${session.prospectId || session.id}`,
    prospectId: session.prospectId || session.prospect.id || existing?.prospectId,
    name: existing?.name || session.prospect.fullName,
    company: existing?.company || `${session.prospect.occupation || 'Independent'}`,
    role: existing?.role || session.prospect.occupation || 'Decision Maker',
    source:
      existing?.source ||
      (session.mode === 'dm_setter'
        ? 'Instagram DM'
        : session.mode === 'cold_calling'
        ? 'Cold Call'
        : 'Roleplay Simulator'),
    industry: session.industry || existing?.industry || 'Business Coaching',
    country: session.market || existing?.country || 'UK',
    currency: session.currency || existing?.currency || 'GBP',
    email: existing?.email || `${session.prospect.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@example.test`,
    phone: existing?.phone || 'Fictional training prospect',
    status: mapped.status,
    stage: mapped.stage,
    priority: existing?.priority || (session.report.totalScore >= 70 ? 'High' : 'Medium'),
    estimatedValue: session.offerPrice || existing?.estimatedValue || 3000,
    nextFollowUpDate:
      mapped.stage === 'Follow-up Required'
        ? new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10)
        : existing?.nextFollowUpDate,
    appointmentStatus: mapped.appointment,
    dealOutcome: mapped.outcome,
    personality: session.personality || existing?.personality || 'Skeptical prospect',
    objectionHistory: mergedObjections,
    notes: [
      { id: `note-${Date.now()}`, text: noteText, createdAt: new Date().toISOString() },
      ...(existing?.notes || []),
    ].slice(0, 30),
    sessionIds,
    lastInteractionSummary: session.report.executiveSummary?.slice(0, 200) || existing?.lastInteractionSummary,
    lastInteractionAt: session.createdAt,
    assignedCompanyId: existing?.assignedCompanyId,
    isDemoSample: existing?.isDemoSample || false,
    createdAt: existing?.createdAt || session.createdAt,
    updatedAt: new Date().toISOString(),
  };
}

export const historyDb = {
  // ---------- Sessions ----------
  async listSessions(): Promise<SavedSession[]> {
    try {
      const db = await openDb();
      let items = await getAllFromStore<SavedSession>(db, STORE_SESSIONS, 'createdAt');
      const legacy = readLegacyLocalStorage();
      if (items.length === 0 && legacy.length > 0) {
        for (const s of legacy) await putToStore(db, STORE_SESSIONS, s);
        items = await getAllFromStore<SavedSession>(db, STORE_SESSIONS, 'createdAt');
      }
      db.close();
      return items;
    } catch {
      return readLegacyLocalStorage();
    }
  },

  async upsertSession(session: SavedSession): Promise<SavedSession[]> {
    const withTimestamp: SavedSession = {
      ...session,
      updatedAt: new Date().toISOString(),
    };
    try {
      const db = await openDb();
      await putToStore(db, STORE_SESSIONS, withTimestamp);
      const updated = await getAllFromStore<SavedSession>(db, STORE_SESSIONS, 'createdAt');
      db.close();
      writeLegacyBackup(updated);
      mirrorUpsert('sessions', withTimestamp.id, 'session', withTimestamp, `${withTimestamp.mode} - ${withTimestamp.industry}`);

      // Sync Prospect Memory + CRM Lead + Activity Log automatically for sales simulations
      const prospectModes = new Set([
        'dm_setter',
        'closer',
        'live_call',
        'cold_calling',
        'no_mercy',
        'competitor',
        'discovery_lab',
        'deal_rescue',
        'negotiation',
        'follow_up',
      ]);
      if (prospectModes.has(session.mode) && session.prospect?.fullName) {
        const prospects = await this.listProspects();
        const existingId = session.prospectId || session.prospect.id;
        const existingProspect = existingId
          ? prospects.find((p) => p.id === existingId)
          : prospects.find((p) => p.name === session.prospect.fullName && p.industry === session.industry);
        await this.upsertProspect(buildProspectMemoryFromSession(withTimestamp, existingProspect));

        const leads = await this.listCrmLeads();
        const existingLead = session.crmLeadId
          ? leads.find((l) => l.id === session.crmLeadId)
          : leads.find((l) => l.name === session.prospect.fullName && l.industry === session.industry);
        const syncedLead = buildCrmLeadFromSession(withTimestamp, existingLead);
        await this.upsertCrmLead(syncedLead);

        await this.addActivity({
          id: `act-${session.id}`,
          type: ['live_call', 'cold_calling', 'no_mercy'].includes(session.mode) ? 'call' : 'roleplay',
          title: `${session.mode.replace('_', ' ')} — ${session.prospect.fullName}`,
          summary: `Scored ${session.report.totalScore}/100 · ${session.report.outcomeVerdict}`,
          route: session.mode as ActivityRecord['route'],
          crmLeadId: syncedLead.id,
          sessionId: session.id,
          score: session.report.totalScore,
          createdAt: session.createdAt,
        });
      } else {
        await this.addActivity({
          id: `act-${session.id}`,
          type: session.mode === 'interview' || session.mode === 'salary_negotiation' ? 'interview' : 'roleplay',
          title: `${session.mode.replace('_', ' ')} completed`,
          summary: `Scored ${session.report.totalScore}/100 · ${session.report.outcomeVerdict}`,
          route: session.mode as ActivityRecord['route'],
          sessionId: session.id,
          score: session.report.totalScore,
          createdAt: session.createdAt,
        });
      }
      return updated;
    } catch {
      const legacy = [withTimestamp, ...readLegacyLocalStorage().filter((s) => s.id !== session.id)];
      writeLegacyBackup(legacy);
      return legacy;
    }
  },

  async renameSession(id: string, title: string): Promise<SavedSession[]> {
    const clean = title.trim();
    const list = await this.listSessions();
    const target = list.find((s) => s.id === id);
    if (!target) return list;
    const withTimestamp: SavedSession = {
      ...target,
      title: clean || undefined,
      updatedAt: new Date().toISOString(),
    };
    const db = await openDb();
    await putToStore(db, STORE_SESSIONS, withTimestamp);
    const updated = await getAllFromStore<SavedSession>(db, STORE_SESSIONS, 'createdAt');
    db.close();
    writeLegacyBackup(updated);
    mirrorUpsert('sessions', withTimestamp.id, 'session', withTimestamp, clean || `${withTimestamp.mode} - ${withTimestamp.industry}`);
    return updated;
  },

  async deleteSession(id: string): Promise<SavedSession[]> {
    try {
      const db = await openDb();
      await removeFromStore(db, STORE_SESSIONS, id);
      const updated = await getAllFromStore<SavedSession>(db, STORE_SESSIONS, 'createdAt');
      db.close();
      writeLegacyBackup(updated);
      mirrorDelete('sessions', id);
      return updated;
    } catch {
      const updated = readLegacyLocalStorage().filter((s) => s.id !== id);
      writeLegacyBackup(updated);
      return updated;
    }
  },

  async importSessions(sessions: SavedSession[]): Promise<SavedSession[]> {
    const valid = sessions.filter((s) => s && typeof s.id === 'string' && s.prospect && s.report);
    const db = await openDb();
    for (const s of valid) {
      await putToStore(db, STORE_SESSIONS, s);
      mirrorUpsert('sessions', s.id, 'session', s, `${s.mode} - ${s.industry}`);
    }
    const updated = await getAllFromStore<SavedSession>(db, STORE_SESSIONS, 'createdAt');
    db.close();
    writeLegacyBackup(updated);
    return updated;
  },

  // ---------- Prospects ----------
  async listProspects(): Promise<SavedProspectMemory[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<SavedProspectMemory>(db, STORE_PROSPECTS, 'updatedAt');
      db.close();
      return items;
    } catch {
      return readLegacyProspects();
    }
  },

  async upsertProspect(profile: SavedProspectMemory): Promise<SavedProspectMemory[]> {
    try {
      const db = await openDb();
      await putToStore(db, STORE_PROSPECTS, profile);
      const items = await getAllFromStore<SavedProspectMemory>(db, STORE_PROSPECTS, 'updatedAt');
      db.close();
      writeLegacyProspects(items);
      mirrorUpsert('prospects', profile.id, 'prospect', profile, profile.name);
      return items;
    } catch {
      const updated = [profile, ...readLegacyProspects().filter((p) => p.id !== profile.id)];
      writeLegacyProspects(updated);
      return updated;
    }
  },

  async deleteProspect(id: string): Promise<SavedProspectMemory[]> {
    try {
      const db = await openDb();
      await removeFromStore(db, STORE_PROSPECTS, id);
      const items = await getAllFromStore<SavedProspectMemory>(db, STORE_PROSPECTS, 'updatedAt');
      db.close();
      writeLegacyProspects(items);
      mirrorDelete('prospects', id);
      return items;
    } catch {
      const updated = readLegacyProspects().filter((p) => p.id !== id);
      writeLegacyProspects(updated);
      return updated;
    }
  },

  // ---------- CRM Leads ----------
  async listCrmLeads(): Promise<CrmLead[]> {
    try {
      const db = await openDb();
      let items = await getAllFromStore<CrmLead>(db, STORE_CRM, 'updatedAt');
      // Never auto-seed fake CRM leads inside an authenticated personal workspace
      if (items.length === 0 && !activeWorkspaceUid) {
        const seededFlag = localStorage.getItem('hs_crm_seeded_v1');
        if (!seededFlag) {
          for (const lead of DEMO_CRM_LEADS) await putToStore(db, STORE_CRM, lead);
          localStorage.setItem('hs_crm_seeded_v1', '1');
          items = await getAllFromStore<CrmLead>(db, STORE_CRM, 'updatedAt');
        }
      }
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async upsertCrmLead(lead: CrmLead): Promise<CrmLead[]> {
    const withTs = { ...lead, updatedAt: new Date().toISOString() };
    const db = await openDb();
    await putToStore(db, STORE_CRM, withTs);
    const items = await getAllFromStore<CrmLead>(db, STORE_CRM, 'updatedAt');
    db.close();
    mirrorUpsert('crm_leads', withTs.id, 'crm_lead', withTs, withTs.name);
    return items;
  },

  async deleteCrmLead(id: string): Promise<CrmLead[]> {
    const db = await openDb();
    await removeFromStore(db, STORE_CRM, id);
    const items = await getAllFromStore<CrmLead>(db, STORE_CRM, 'updatedAt');
    db.close();
    mirrorDelete('crm_leads', id);
    return items;
  },

  // ---------- Activities ----------
  async listActivities(): Promise<ActivityRecord[]> {
    try {
      const db = await openDb();
      let items = await getAllFromStore<ActivityRecord>(db, STORE_ACTIVITIES, 'createdAt');
      // Never auto-seed fake activities inside an authenticated personal workspace
      if (items.length === 0 && !activeWorkspaceUid) {
        const seeds = createSeedActivities();
        for (const a of seeds) await putToStore(db, STORE_ACTIVITIES, a);
        items = await getAllFromStore<ActivityRecord>(db, STORE_ACTIVITIES, 'createdAt');
      }
      db.close();
      return items.slice(0, 120);
    } catch {
      return [];
    }
  },

  async addActivity(record: ActivityRecord): Promise<ActivityRecord[]> {
    try {
      const db = await openDb();
      await putToStore(db, STORE_ACTIVITIES, record);
      const items = await getAllFromStore<ActivityRecord>(db, STORE_ACTIVITIES, 'createdAt');
      db.close();
      mirrorUpsert('activities', record.id, 'activity', record, record.title);
      return items.slice(0, 120);
    } catch {
      return [];
    }
  },

  // ---------- 30-Day Bootcamp ----------
  async listBootcampProgress(): Promise<BootcampDayProgress[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<BootcampDayProgress>(db, STORE_BOOTCAMP);
      db.close();
      return items.sort((a, b) => a.dayNumber - b.dayNumber);
    } catch {
      return [];
    }
  },

  async upsertBootcampDay(entry: BootcampDayProgress): Promise<BootcampDayProgress[]> {
    const withTs = { ...entry, updatedAt: new Date().toISOString() };
    const db = await openDb();
    await putToStore(db, STORE_BOOTCAMP, withTs);
    const items = await getAllFromStore<BootcampDayProgress>(db, STORE_BOOTCAMP);
    db.close();
    mirrorUpsert('bootcamp', `day-${withTs.dayNumber}`, 'bootcamp', withTs, `Day ${withTs.dayNumber}`);
    return items.sort((a, b) => a.dayNumber - b.dayNumber);
  },

  // ---------- Call Breakdowns ----------
  async getCallBreakdown(sessionId: string): Promise<CallBreakdownReport | null> {
    try {
      const db = await openDb();
      const res = await new Promise<CallBreakdownReport | null>((resolve, reject) => {
        const tx = db.transaction(STORE_BREAKDOWNS, 'readonly');
        const req = tx.objectStore(STORE_BREAKDOWNS).get(sessionId);
        req.onsuccess = () => resolve((req.result as CallBreakdownReport) || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return res;
    } catch {
      return null;
    }
  },

  async saveCallBreakdown(report: CallBreakdownReport): Promise<void> {
    const db = await openDb();
    await putToStore(db, STORE_BREAKDOWNS, report);
    db.close();
    mirrorUpsert('call_breakdowns', report.sessionId, 'breakdown', report, report.sessionId);
  },

  // ---------- Commission Scenarios ----------
  async listCommissionScenarios(): Promise<CommissionScenario[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<CommissionScenario>(db, STORE_COMP, 'createdAt');
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async upsertCommissionScenario(scenario: CommissionScenario): Promise<CommissionScenario[]> {
    const db = await openDb();
    await putToStore(db, STORE_COMP, scenario);
    const items = await getAllFromStore<CommissionScenario>(db, STORE_COMP, 'createdAt');
    db.close();
    mirrorUpsert('comp_scenarios', scenario.id, 'comp', scenario, scenario.name);
    return items;
  },

  async deleteCommissionScenario(id: string): Promise<CommissionScenario[]> {
    const db = await openDb();
    await removeFromStore(db, STORE_COMP, id);
    const items = await getAllFromStore<CommissionScenario>(db, STORE_COMP, 'createdAt');
    db.close();
    mirrorDelete('comp_scenarios', id);
    return items;
  },

  // ---------- Resumes ----------
  async listResumes(): Promise<ResumeDocument[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<ResumeDocument>(db, STORE_RESUMES, 'updatedAt');
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async upsertResume(doc: ResumeDocument): Promise<ResumeDocument[]> {
    const withTs = { ...doc, updatedAt: new Date().toISOString() };
    const db = await openDb();
    await putToStore(db, STORE_RESUMES, withTs);
    const items = await getAllFromStore<ResumeDocument>(db, STORE_RESUMES, 'updatedAt');
    db.close();
    mirrorUpsert('resumes', withTs.id, 'resume', withTs, withTs.fullName || withTs.rolePreset);
    return items;
  },

  async deleteResume(id: string): Promise<ResumeDocument[]> {
    const db = await openDb();
    await removeFromStore(db, STORE_RESUMES, id);
    const items = await getAllFromStore<ResumeDocument>(db, STORE_RESUMES, 'updatedAt');
    db.close();
    mirrorDelete('resumes', id);
    return items;
  },

  // ---------- Conversation Intelligence Pro ----------
  async getConversationIntel(sessionId: string): Promise<ConversationIntelReport | null> {
    try {
      const db = await openDb();
      const res = await new Promise<ConversationIntelReport | null>((resolve, reject) => {
        const tx = db.transaction(STORE_CONV_INTEL, 'readonly');
        const req = tx.objectStore(STORE_CONV_INTEL).get(sessionId);
        req.onsuccess = () => resolve((req.result as ConversationIntelReport) || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return res;
    } catch {
      return null;
    }
  },

  async saveConversationIntel(report: ConversationIntelReport): Promise<void> {
    const db = await openDb();
    await putToStore(db, STORE_CONV_INTEL, report);
    db.close();
    mirrorUpsert('conv_intel', report.sessionId, 'conv_intel', report, report.sessionId);
  },

  // ---------- Replay Lab ----------
  async listReplays(): Promise<ReplayRecord[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<ReplayRecord>(db, STORE_REPLAYS, 'createdAt');
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async saveReplay(rec: ReplayRecord): Promise<ReplayRecord[]> {
    const db = await openDb();
    await putToStore(db, STORE_REPLAYS, rec);
    const items = await getAllFromStore<ReplayRecord>(db, STORE_REPLAYS, 'createdAt');
    db.close();
    mirrorUpsert('replays', rec.id, 'replay', rec, rec.prospectName);
    return items;
  },

  // ---------- Championship ----------
  async listChampionships(): Promise<ChampionshipRecord[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<ChampionshipRecord>(db, STORE_CHAMPS, 'createdAt');
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async saveChampionship(rec: ChampionshipRecord): Promise<ChampionshipRecord[]> {
    const db = await openDb();
    await putToStore(db, STORE_CHAMPS, rec);
    const items = await getAllFromStore<ChampionshipRecord>(db, STORE_CHAMPS, 'createdAt');
    db.close();
    mirrorUpsert('championships', rec.id, 'championship', rec, rec.challengeTitle);
    return items;
  },

  // ---------- Certifications ----------
  async listCertifications(): Promise<CertificationRecord[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<CertificationRecord>(db, STORE_CERTS, 'updatedAt');
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async saveCertification(rec: CertificationRecord): Promise<CertificationRecord[]> {
    const withTs = { ...rec, updatedAt: new Date().toISOString() };
    const db = await openDb();
    await putToStore(db, STORE_CERTS, withTs);
    const items = await getAllFromStore<CertificationRecord>(db, STORE_CERTS, 'updatedAt');
    db.close();
    mirrorUpsert('certifications', withTs.certId || withTs.id, 'certification', withTs, withTs.title);
    return items;
  },

  // ---------- Job Applications ----------
  async listJobApplications(): Promise<JobApplicationRecord[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<JobApplicationRecord>(db, STORE_JOBS, 'updatedAt');
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async upsertJobApplication(rec: JobApplicationRecord): Promise<JobApplicationRecord[]> {
    const withTs = { ...rec, updatedAt: new Date().toISOString() };
    const db = await openDb();
    await putToStore(db, STORE_JOBS, withTs);
    const items = await getAllFromStore<JobApplicationRecord>(db, STORE_JOBS, 'updatedAt');
    db.close();
    mirrorUpsert('job_applications', withTs.id, 'job', withTs, `${withTs.role} - ${withTs.company}`);
    return items;
  },

  async deleteJobApplication(id: string): Promise<JobApplicationRecord[]> {
    const db = await openDb();
    await removeFromStore(db, STORE_JOBS, id);
    const items = await getAllFromStore<JobApplicationRecord>(db, STORE_JOBS, 'updatedAt');
    db.close();
    mirrorDelete('job_applications', id);
    return items;
  },

  // ---------- Multi-Channel Threads ----------
  async listMultiChannelThreads(): Promise<MultiChannelThread[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<MultiChannelThread>(db, STORE_MULTICHANNEL, 'updatedAt');
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async upsertMultiChannelThread(thread: MultiChannelThread): Promise<MultiChannelThread[]> {
    const withTs = { ...thread, updatedAt: new Date().toISOString() };
    const db = await openDb();
    await putToStore(db, STORE_MULTICHANNEL, withTs);
    const items = await getAllFromStore<MultiChannelThread>(db, STORE_MULTICHANNEL, 'updatedAt');
    db.close();
    mirrorUpsert('multichannel_threads', withTs.id, 'multichannel', withTs, withTs.prospectName);
    return items;
  },

  // ---------- Enterprise Deal Rooms ----------
  async listDealRooms(): Promise<DealRoomRecord[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<DealRoomRecord>(db, STORE_DEAL_ROOMS, 'updatedAt');
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async upsertDealRoom(room: DealRoomRecord): Promise<DealRoomRecord[]> {
    const withTs = { ...room, updatedAt: new Date().toISOString() };
    const db = await openDb();
    await putToStore(db, STORE_DEAL_ROOMS, withTs);
    const items = await getAllFromStore<DealRoomRecord>(db, STORE_DEAL_ROOMS, 'updatedAt');
    db.close();
    mirrorUpsert('deal_rooms', withTs.id, 'deal_room', withTs, withTs.title);
    return items;
  },

  // ---------- Battle Arena ----------
  async listBattleResults(): Promise<BattleArenaResult[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<BattleArenaResult>(db, STORE_BATTLES, 'createdAt');
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async saveBattleResult(rec: BattleArenaResult): Promise<BattleArenaResult[]> {
    const db = await openDb();
    await putToStore(db, STORE_BATTLES, rec);
    const items = await getAllFromStore<BattleArenaResult>(db, STORE_BATTLES, 'createdAt');
    db.close();
    mirrorUpsert('battle_results', rec.id, 'battle', rec, rec.scenarioTitle);
    return items;
  },

  // ---------- Ethics Assessments ----------
  async listEthicsAssessments(): Promise<EthicsAssessmentRecord[]> {
    try {
      const db = await openDb();
      const items = await getAllFromStore<EthicsAssessmentRecord>(db, STORE_ETHICS, 'createdAt');
      db.close();
      return items;
    } catch {
      return [];
    }
  },

  async saveEthicsAssessment(rec: EthicsAssessmentRecord): Promise<EthicsAssessmentRecord[]> {
    const db = await openDb();
    await putToStore(db, STORE_ETHICS, rec);
    const items = await getAllFromStore<EthicsAssessmentRecord>(db, STORE_ETHICS, 'createdAt');
    db.close();
    mirrorUpsert('ethics_assessments', rec.id, 'ethics', rec, rec.scenarioTitle);
    return items;
  },

  // ---------- Hydrate User-Scoped IDB from Cloud Firestore ----------
  async hydrateFromCloud(uid: string, snapshot: CloudWorkspaceSnapshot): Promise<void> {
    activeWorkspaceUid = uid;
    try {
      const db = await openDb();
      await Promise.all([
        clearStore(db, STORE_SESSIONS),
        clearStore(db, STORE_PROSPECTS),
        clearStore(db, STORE_CRM),
        clearStore(db, STORE_ACTIVITIES),
        clearStore(db, STORE_BOOTCAMP),
        clearStore(db, STORE_BREAKDOWNS),
        clearStore(db, STORE_COMP),
        clearStore(db, STORE_RESUMES),
        clearStore(db, STORE_CONV_INTEL),
        clearStore(db, STORE_REPLAYS),
        clearStore(db, STORE_CHAMPS),
        clearStore(db, STORE_CERTS),
        clearStore(db, STORE_JOBS),
        clearStore(db, STORE_MULTICHANNEL),
        clearStore(db, STORE_DEAL_ROOMS),
        clearStore(db, STORE_BATTLES),
        clearStore(db, STORE_ETHICS),
      ]);
      for (const s of snapshot.sessions) await putToStore(db, STORE_SESSIONS, s);
      for (const p of snapshot.prospects) await putToStore(db, STORE_PROSPECTS, p);
      for (const c of snapshot.crmLeads) await putToStore(db, STORE_CRM, c);
      for (const a of snapshot.activities) await putToStore(db, STORE_ACTIVITIES, a);
      for (const b of snapshot.bootcamp) await putToStore(db, STORE_BOOTCAMP, b);
      for (const b of snapshot.callBreakdowns) await putToStore(db, STORE_BREAKDOWNS, b);
      for (const c of snapshot.compScenarios) await putToStore(db, STORE_COMP, c);
      for (const r of snapshot.resumes) await putToStore(db, STORE_RESUMES, r);
      for (const r of snapshot.convIntel) await putToStore(db, STORE_CONV_INTEL, r);
      for (const r of snapshot.replays) await putToStore(db, STORE_REPLAYS, r);
      for (const c of snapshot.championships) await putToStore(db, STORE_CHAMPS, c);
      for (const c of snapshot.certifications) await putToStore(db, STORE_CERTS, c);
      for (const j of snapshot.jobApplications) await putToStore(db, STORE_JOBS, j);
      for (const t of snapshot.multiChannelThreads) await putToStore(db, STORE_MULTICHANNEL, t);
      for (const d of snapshot.dealRooms) await putToStore(db, STORE_DEAL_ROOMS, d);
      for (const b of snapshot.battleResults) await putToStore(db, STORE_BATTLES, b);
      for (const e of snapshot.ethicsAssessments) await putToStore(db, STORE_ETHICS, e);
      db.close();
    } catch (err) {
      console.error('Could not hydrate local cache from cloud:', err);
    }
  },

  // ---------- Full Export & Reset ----------
  async exportFullWorkspace(): Promise<WorkspaceExportBundle> {
    const [
      sessions,
      prospects,
      crmLeads,
      activities,
      bootcamp,
      commissionScenarios,
      resumes,
      replays,
      championships,
      certifications,
      jobApplications,
      multiChannelThreads,
      dealRooms,
      battleResults,
      ethicsAssessments,
    ] = await Promise.all([
      this.listSessions(),
      this.listProspects(),
      this.listCrmLeads(),
      this.listActivities(),
      this.listBootcampProgress(),
      this.listCommissionScenarios(),
      this.listResumes(),
      this.listReplays(),
      this.listChampionships(),
      this.listCertifications(),
      this.listJobApplications(),
      this.listMultiChannelThreads(),
      this.listDealRooms(),
      this.listBattleResults(),
      this.listEthicsAssessments(),
    ]);
    return {
      exportedAt: new Date().toISOString(),
      version: DB_VERSION,
      sessions,
      prospects,
      crmLeads,
      activities,
      bootcamp,
      commissionScenarios,
      resumes,
      replays,
      championships,
      certifications,
      jobApplications,
      multiChannelThreads,
      dealRooms,
      battleResults,
      ethicsAssessments,
    };
  },

  async clearAll(): Promise<void> {
    try {
      const db = await openDb();
      await Promise.all([
        clearStore(db, STORE_SESSIONS),
        clearStore(db, STORE_PROSPECTS),
        clearStore(db, STORE_CRM),
        clearStore(db, STORE_ACTIVITIES),
        clearStore(db, STORE_BOOTCAMP),
        clearStore(db, STORE_BREAKDOWNS),
        clearStore(db, STORE_COMP),
        clearStore(db, STORE_RESUMES),
        clearStore(db, STORE_CONV_INTEL),
        clearStore(db, STORE_REPLAYS),
        clearStore(db, STORE_CHAMPS),
        clearStore(db, STORE_CERTS),
        clearStore(db, STORE_JOBS),
        clearStore(db, STORE_MULTICHANNEL),
        clearStore(db, STORE_DEAL_ROOMS),
        clearStore(db, STORE_BATTLES),
        clearStore(db, STORE_ETHICS),
      ]);
      db.close();
    } catch {
      // ignore
    }
    if (activeWorkspaceUid) {
      await clearCloudWorkspace(activeWorkspaceUid).catch((err) => {
        console.error('Could not clear cloud workspace:', err);
      });
    } else {
      try {
        localStorage.removeItem(LEGACY_LS_KEY);
        localStorage.removeItem(LEGACY_PROSPECTS_KEY);
        localStorage.removeItem('hs_crm_seeded_v1');
      } catch {
        // ignore
      }
    }
  },
};

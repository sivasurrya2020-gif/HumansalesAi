export type AppointmentSequenceStage =
  | 'opening'
  | 'rapport'
  | 'situation'
  | 'problem'
  | 'outcome'
  | 'qualification'
  | 'interest'
  | 'call_value'
  | 'permission'
  | 'slot_offer'
  | 'timezone'
  | 'datetime_confirm'
  | 'completed'
  | 'declined'
  | 'follow_up';

export type AppointmentProspectReaction =
  | 'accept'
  | 'decline'
  | 'ask_questions'
  | 'more_info'
  | 'unavailable'
  | 'suggest_other_date'
  | 'hesitate'
  | 'consult_someone';

export interface AppointmentScenarioDef {
  id: string;
  title: string;
  channel: string;
  industry: string;
  offerName: string;
  prospectName: string;
  prospectRole: string;
  prospectTimezone: string;
  defaultPersonality: string;
  openingMessage: string;
  context: string;
  intendedResistance: AppointmentProspectReaction;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
}

export interface AppointmentTurn {
  id: string;
  sender: 'user' | 'prospect';
  text: string;
  timestamp: string;
  stage?: AppointmentSequenceStage;
  reactionType?: AppointmentProspectReaction;
}

export interface AppointmentBookingRecord {
  id: string;
  kind: 'practice' | 'calendly';
  status: 'confirmed' | 'pending_link' | 'declined' | 'follow_up' | 'rescheduled' | 'cancelled';
  prospectName: string;
  scenarioTitle: string;
  timezone: string;
  scheduledIso?: string;
  eventTypeName?: string;
  schedulingUrl?: string;
  calendlyEventUri?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentEvaluation {
  overallScore: number;
  conversationQuality: number;
  qualificationScore: number;
  timingScore: number;
  naturalnessScore: number;
  bookingAccuracy: number;
  outcome: 'booked' | 'declined' | 'follow_up' | 'incomplete';
  stagesCovered: AppointmentSequenceStage[];
  strengths: string[];
  gaps: string[];
  betterPhrasing: { original: string; better: string; why: string }[];
  summary: string;
}

export interface SavedAppointmentPractice {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  prospectName: string;
  outcome: AppointmentEvaluation['outcome'];
  overallScore: number;
  evaluation: AppointmentEvaluation;
  createdAt: string;
}

export interface Phase5AppointmentsProgress {
  practices: SavedAppointmentPractice[];
  bookings: AppointmentBookingRecord[];
  lastUpdatedAt: string;
}

export function createEmptyPhase5Appointments(): Phase5AppointmentsProgress {
  return {
    practices: [],
    bookings: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}

// ── Calendly Types ──

export interface CalendlyStatus {
  configured: boolean;
  webhookConfigured: boolean;
  requiredEnv: string[];
  user?: {
    uri: string;
    name: string;
    email: string;
    timezone: string;
    schedulingUrl: string;
  };
  error?: string;
}

export interface CalendlyEventType {
  uri: string;
  name: string;
  slug: string;
  duration: number;
  schedulingUrl: string;
  active: boolean;
  description?: string;
}

export interface CalendlyAvailableSlot {
  startTime: string;
  status: string;
  inviteesRemaining?: number;
  schedulingUrl?: string;
}

export interface CalendlyScheduledEvent {
  uri: string;
  uuid: string;
  name: string;
  status: 'active' | 'canceled';
  startTime: string;
  endTime: string;
  createdAt: string;
  cancelReason?: string;
  eventType?: string;
  locationLabel?: string;
}

// ── Live Interview Academy Types ──

export type InterviewRoleTrack =
  | 'Sales Fresher'
  | 'DM Setter'
  | 'Appointment Setter'
  | 'SDR'
  | 'High Ticket Closer'
  | 'Remote International Sales'
  | 'UK Company Sales Role'
  | 'US Company Sales Role';

export type InterviewRoundType = 'HR Interview' | 'Hiring Manager Interview' | 'Final-Round Interview';

export type InterviewDifficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export interface InterviewCurriculumTopic {
  id: string;
  title: string;
  summary: string;
  useStar: boolean;
  keyPoints: string[];
  avoidSaying: string[];
  sampleStructure: string;
  practiceQuestion: string;
}

export interface InterviewTurn {
  id: string;
  sender: 'interviewer' | 'candidate';
  text: string;
  timestamp: string;
  coachNote?: string;
}

export interface InterviewEvaluationReport {
  overallScore: number;
  readinessLabel: 'Ready' | 'Developing' | 'Needs Practice';
  scores: {
    relevance: number;
    clarity: number;
    confidence: number;
    structure: number;
    grammar: number;
    pronunciationNote: string;
    professionalism: number;
    salesUnderstanding: number;
    authenticity: number;
  };
  starAssessment: string;
  strengths: string[];
  weakAreas: string[];
  followUpSuggestions: { original: string; stronger: string; reason: string }[];
  honestNotice: string;
  summary: string;
}

export interface SavedInterviewSession {
  id: string;
  roleTrack: InterviewRoleTrack;
  roundType: InterviewRoundType;
  difficulty: InterviewDifficulty;
  accent: 'british' | 'american';
  overallScore: number;
  readinessLabel: InterviewEvaluationReport['readinessLabel'];
  durationSec: number;
  report: InterviewEvaluationReport;
  createdAt: string;
}

export interface Phase5InterviewsProgress {
  sessions: SavedInterviewSession[];
  completedTopics: string[];
  lastUpdatedAt: string;
}

export function createEmptyPhase5Interviews(): Phase5InterviewsProgress {
  return {
    sessions: [],
    completedTopics: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}

// ── Mindset & Focus Studio Types ──

export type MindsetCategoryId =
  | 'pre_call_confidence'
  | 'million_deal_visualisation'
  | 'rejection_resilience'
  | 'calm_under_pressure'
  | 'negotiation_prep'
  | 'sales_focus'
  | 'professional_confidence'
  | 'discipline_consistency'
  | 'learning_motivation'
  | 'post_call_reflection';

export interface MindsetSessionDef {
  id: MindsetCategoryId;
  title: string;
  tagline: string;
  defaultDurationMin: number;
  ambientBaseHz: number;
  binauralDiffHz: number;
  accentColor: string;
  visualisationScript: string[];
  affirmations: string[];
  reflectionPrompt: string;
}

export interface SavedMindsetSession {
  id: string;
  categoryId: MindsetCategoryId;
  title: string;
  durationSec: number;
  usedBinaural: boolean;
  reflectionNote?: string;
  completedAt: string;
}

export interface Phase5MindsetProgress {
  savedSessions: SavedMindsetSession[];
  favoriteCategories: MindsetCategoryId[];
  lastUpdatedAt: string;
}

export function createEmptyPhase5Mindset(): Phase5MindsetProgress {
  return {
    savedSessions: [],
    favoriteCategories: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}

export type TrainingMode =
  | 'dm_setter'
  | 'closer'
  | 'live_call'
  | 'cold_calling'
  | 'no_mercy'
  | 'competitor'
  | 'tonality'
  | 'audition'
  | 'negotiation'
  | 'follow_up'
  | 'english'
  | 'discovery_lab'
  | 'deal_rescue'
  | 'salary_negotiation'
  | 'interview'
  | 'replay_lab'
  | 'championship'
  | 'deal_room'
  | 'product_demo'
  | 'buyer_psychology'
  | 'certifications'
  | 'accent_lab'
  | 'multichannel'
  | 'battle_arena'
  | 'retention_lab'
  | 'ethics_lab';

export type NavRoute =
  | 'dashboard'
  | 'academy'
  | 'dm_setter'
  | 'closer'
  | 'live_call'
  | 'cold_calling'
  | 'no_mercy'
  | 'competitor'
  | 'objections'
  | 'tonality'
  | 'audition'
  | 'crm'
  | 'sales_floor'
  | 'sales_company'
  | 'call_breakdown'
  | 'discovery_lab'
  | 'deal_rescue'
  | 'negotiation'
  | 'follow_up'
  | 'english'
  | 'salary_negotiation'
  | 'commission_calc'
  | 'resume_portfolio'
  | 'interview'
  | 'history'
  | 'coach'
  | 'progress'
  | 'settings'
  | 'conv_intel'
  | 'replay_lab'
  | 'championship'
  | 'skill_dna'
  | 'deal_room'
  | 'product_demo'
  | 'buyer_psychology'
  | 'psychology_academy'
  | 'mastery_academy'
  | 'english_academy'
  | 'video_studio'
  | 'appointment_studio'
  | 'interview_academy'
  | 'mindset_studio'
  | 'certifications'
  | 'career_launch'
  | 'accent_lab'
  | 'multichannel'
  | 'battle_arena'
  | 'retention_lab'
  | 'ethics_lab';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert' | 'Elite';

export type NoMercyDifficulty = 'Difficult' | 'Very Difficult' | 'Expert' | 'Elite';

export type MarketCountry = 'UK' | 'US' | 'UAE' | 'Canada' | 'Australia' | 'India';

export type CurrencyCode = 'GBP' | 'USD' | 'AED' | 'CAD' | 'AUD' | 'INR';

export type AccentCode = 'british' | 'american' | 'australian' | 'canadian';

export type AccentPreference = AccentCode | 'random';

export type GenderPreference = 'any' | 'male' | 'female';

export type AgeRangePreference = 'any' | 'young_adult' | 'mid_career' | 'mature';

export type VoicePersonality =
  | 'Calm'
  | 'Energetic'
  | 'Professional'
  | 'Nervous'
  | 'Confident'
  | 'Skeptical'
  | 'Friendly'
  | 'Serious';

export type CallDrillFocus =
  | 'full_call'
  | 'objection_drill'
  | 'no_mercy'
  | 'cold_call'
  | 'competitor'
  | 'english_tutor';

export type EmotionState =
  | 'Curious'
  | 'Excited'
  | 'Confused'
  | 'Nervous'
  | 'Frustrated'
  | 'Skeptical'
  | 'Defensive'
  | 'Interested'
  | 'Overwhelmed'
  | 'Trusting'
  | 'Hesitant'
  | 'Ready to buy';

export type SessionOutcome =
  | 'ongoing'
  | 'booked'
  | 'closed_won'
  | 'lost'
  | 'ended_early'
  | 'follow_up'
  | 'hung_up'
  | 'voicemail'
  | 'blocked'
  | 'pass'
  | 'needs_improvement'
  | 'not_ready'
  | 'completed'
  | 'deal_recovered'
  | 'decision_postponed';

export interface EmotionalStateSnapshot {
  turn: number;
  emotion: EmotionState;
  trust: number;
  interest: number;
  comfort?: number;
  skepticism?: number;
  urgency?: number;
  engagement?: number;
  purchaseReadiness?: number;
  note?: string;
}

export interface ProspectProfile {
  id?: string;
  fullName: string;
  handle: string;
  age: number;
  ageRange?: AgeRangePreference;
  country?: MarketCountry;
  location: string;
  industry?: string;
  occupation: string;
  bio: string;
  followerCount: string;
  onlineStatus: string;
  personalitySummary: string;
  communicationStyle: string;
  decisionMakingStyle?: string;
  previousExperiences?: string;
  storyCaption: string;
  storyTimeAgo: string;
  preCallNotes: string;
  openingLineForCloser: string;
  startingEmotion: EmotionState;
  startingTrust: number;
  startingInterest: number;
  personalGoals: string[];
  personalProblems: string[];
  financialConcerns: string;
  buyingMotivations: string[];
  hiddenBackstory: string;
  hiddenObjections: string[];
  avatarUrl: string;
  competitorName?: string;
  competitorClaims?: string;
  hiddenAgenda?: {
    publicGoal: string;
    underlyingMotivation: string;
    hiddenConcern: string;
    constraint: string;
    contradiction: string;
  };
}

export interface SavedProspectMemory {
  id: string;
  name: string;
  age: number;
  ageRange: string;
  country: MarketCountry;
  location: string;
  industry: string;
  occupation: string;
  personality: string;
  background: string;
  goals: string[];
  problems: string[];
  previousExperiences: string;
  financialConcerns: string;
  buyingMotivations: string[];
  hiddenObjections: string[];
  communicationPreferences: string;
  trustLevel: number;
  lastSessionId: string;
  lastMode: TrainingMode;
  lastSummary: string;
  previousConversationDetails: string[];
  conversationCount: number;
  avatarUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'prospect';
  text: string;
  timestamp: string;
  seen?: boolean;
  isSystemNote?: boolean;
  leftOnRead?: boolean;
}

export interface RoleplayLiveState {
  emotion: EmotionState;
  privateThought: string;
  trustScore: number;
  interestScore: number;
  comfortScore?: number;
  skepticismScore?: number;
  urgencyScore?: number;
  engagementScore?: number;
  purchaseReadinessScore?: number;
  stage: string;
  revealedFacts: string[];
  turnCount: number;
  outcome: SessionOutcome;
  leftOnReadActive: boolean;
  emotionHistory: EmotionalStateSnapshot[];
}

export interface SessionConfig {
  mode: TrainingMode;
  industry: string;
  market: MarketCountry;
  currency: CurrencyCode;
  offerPrice: number;
  personality: string;
  difficulty: DifficultyLevel;
  scenario: string;
  objective: string;
  gender: GenderPreference;
  ageRange: AgeRangePreference;
  accent: AccentPreference;
  voicePersonality: VoicePersonality;
  preferredVoiceId?: string;
  objectionType: string;
  drillFocus?: CallDrillFocus;
  noMercyDifficulty?: NoMercyDifficulty;
  noMercyScenario?: string;
  coldCallScenario?: string;
  competitorName?: string;
  competitorOffer?: string;
  linkedCrmLeadId?: string;
  restoredProspect?: ProspectProfile;
  priorConversationSummary?: string[];
}

export interface ResolvedLiveIdentity {
  gender: 'male' | 'female';
  ageRange: 'young_adult' | 'mid_career' | 'mature';
  accent: AccentCode;
  voiceName: string;
  voiceDisplayName: string;
  voicePersonality: VoicePersonality;
}

export interface EvaluationCategory {
  name: string;
  score: number;
  comment: string;
}

export interface BetterResponseItem {
  yourMessage: string;
  betterMessage: string;
  whyItWorks: string;
}

export interface ExactImprovementItem {
  quote: string;
  issue: string;
  suggestedRewrite: string;
}

export interface RecommendedNextSession {
  mode: TrainingMode;
  industry: string;
  difficulty: DifficultyLevel;
  objective: string;
  reason: string;
}

export interface PresentationFeedbackItem {
  area: string;
  observation: string;
  tip: string;
}

export type VerdictType =
  | 'Appointment Booked'
  | 'Deal Closed'
  | 'Missed Opportunity'
  | 'Prospect Lost'
  | 'Ended Early'
  | 'Follow-up Agreed'
  | 'Hung Up / Rejected'
  | 'Voicemail Left'
  | 'Gatekeeper Blocked'
  | 'Pass'
  | 'Needs improvement'
  | 'Not ready'
  | 'Completed'
  | 'Deal Recovered'
  | 'Decision Postponed'
  | 'Deal Lost'
  | 'Retained'
  | 'Upsold'
  | 'Cancelled'
  | 'Certified'
  | 'Ethical Pass';

export interface EvaluationReport {
  totalScore: number;
  outcomeVerdict: VerdictType;
  executiveSummary: string;
  categories: EvaluationCategory[];
  didWell: string[];
  biggestMistakes: string[];
  missedOpportunities: string[];
  betterResponses: BetterResponseItem[];
  exactImprovements: ExactImprovementItem[];
  recommendedNextSession: RecommendedNextSession;
  presentationFeedback?: PresentationFeedbackItem[];
  callSummary?: string;
  objectionsRaised?: string[];
  auditionVerdict?: 'Pass' | 'Needs improvement' | 'Not ready';
  verdictReasons?: string[];
  honestNotice?: string;
}

export interface TonalityMetrics {
  durationSeconds: number;
  wordCount: number;
  wordsPerMinute: number;
  volumeAvgDb: number;
  volumeConsistencyScore: number;
  volumeVarianceDb: number;
  longPauseCount: number;
  longestPauseSeconds: number;
  fillerWordCount: number;
  fillerWordsFound: { word: string; count: number }[];
  energyVarianceScore: number;
  sentenceCount: number;
  questionCount: number;
  avgWordsPerSentence: number;
  transcript: string;
  speakingRatioPct: number;
}

export interface TonalityComparison {
  exerciseId: string;
  exerciseTitle: string;
  before?: TonalityMetrics & { score: number; recordedAt: string };
  after?: TonalityMetrics & { score: number; recordedAt: string };
}

export interface SavedSession {
  id: string;
  title?: string;
  createdAt: string;
  updatedAt?: string;
  durationSeconds: number;
  mode: TrainingMode;
  industry: string;
  market?: MarketCountry;
  currency?: CurrencyCode;
  offerPrice: number;
  personality: string;
  difficulty: DifficultyLevel;
  scenario: string;
  objective: string;
  objectionType?: string;
  drillFocus?: CallDrillFocus;
  accent?: AccentCode;
  voiceName?: string;
  voicePersonality?: string;
  callNotes?: string;
  prospectId?: string;
  crmLeadId?: string;
  extraMeta?: Record<string, unknown>;
  prospect: ProspectProfile;
  messages: ChatMessage[];
  finalState: RoleplayLiveState;
  report: EvaluationReport;
}

// ---------- CRM & SHARED SALES FLOOR ----------

export type CrmDealStage =
  | 'New Lead'
  | 'Contacted'
  | 'Responded'
  | 'Qualified'
  | 'Appointment Booked'
  | 'Call Completed'
  | 'Proposal Presented'
  | 'Negotiation'
  | 'Won'
  | 'Lost'
  | 'Follow-up Required';

export type LeadPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface CrmLeadNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface CrmLead {
  id: string;
  prospectId?: string;
  name: string;
  company?: string;
  role?: string;
  source: string;
  industry: string;
  country: MarketCountry;
  currency: CurrencyCode;
  email: string;
  phone: string;
  status: 'Active' | 'Warm' | 'Cold' | 'Closed' | 'Unresponsive';
  stage: CrmDealStage;
  priority: LeadPriority;
  estimatedValue: number;
  nextFollowUpDate?: string;
  appointmentStatus: 'None' | 'Pending' | 'Booked' | 'Completed' | 'No-show';
  dealOutcome: 'Open' | 'Won' | 'Lost' | 'Postponed';
  personality: string;
  objectionHistory: string[];
  notes: CrmLeadNote[];
  sessionIds: string[];
  lastInteractionSummary?: string;
  lastInteractionAt?: string;
  assignedCompanyId?: string;
  isDemoSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityRecord {
  id: string;
  type:
    | 'roleplay'
    | 'call'
    | 'crm_update'
    | 'follow_up'
    | 'bootcamp'
    | 'manager_review'
    | 'interview'
    | 'company_report'
    | 'career';
  title: string;
  summary: string;
  route?: NavRoute;
  crmLeadId?: string;
  sessionId?: string;
  score?: number;
  createdAt: string;
}

// ---------- FULL CALL BREAKDOWN ----------

export interface CallBreakdownStage {
  stage: string;
  userSaid: string;
  prospectSaid: string;
  whatWorked: string;
  whatDidNotWork: string;
  missedOpportunities: string[];
  betterQuestions: string[];
  betterResponses: string[];
  coachingRecommendation: string;
  score: number;
  timestampRef?: string;
}

export interface CallBreakdownEvent {
  type:
    | 'Interruption'
    | 'Unanswered question'
    | 'Repeated question'
    | 'Long silence'
    | 'Excessive talking'
    | 'Weak transition'
    | 'Premature pitching'
    | 'Missed buying signal'
    | 'Unresolved objection';
  timestampRef?: string;
  evidence: string;
  suggestion: string;
}

export interface CallBreakdownReport {
  sessionId: string;
  generatedAt: string;
  overallScore: number;
  summary: string;
  honestNotice: string;
  stages: CallBreakdownStage[];
  events: CallBreakdownEvent[];
}

// ---------- SALES COMPANY SIMULATOR ----------

export type CompanyRank =
  | 'Junior Setter'
  | 'Appointment Setter'
  | 'Senior Setter'
  | 'High Ticket Closer'
  | 'Sales Team Leader';

export interface CompanyShiftReport {
  id: string;
  dateKey: string;
  companyId: string;
  leadsReviewed: number;
  conversationsStarted: number;
  appointmentsBooked: number;
  notes: string;
  submittedAt: string;
}

export interface SalesCompanyState {
  activeCompanyId: string;
  rank: CompanyRank;
  shiftReports: CompanyShiftReport[];
  managerMessages: CoachMessage[];
  joinedAt: string;
}

// ---------- 30-DAY BOOTCAMP ----------

export interface BootcampDayProgress {
  dayNumber: number;
  lessonRead: boolean;
  exerciseDone: boolean;
  roleplayDone: boolean;
  assessmentDone: boolean;
  exerciseAnswer: string;
  assessmentFeedback?: string;
  score?: number;
  completedAt?: string;
  updatedAt: string;
}

// ---------- DAILY SALES TARGETS ----------

export interface DailyTargetConfig {
  conversations: number;
  qualifiedProspects: number;
  followUps: number;
  appointments: number;
  completedRoleplays: number;
  objectionsHandled: number;
}

// ---------- COMMISSION CALCULATOR ----------

export type CommissionStructure =
  | 'percentage'
  | 'flat'
  | 'tiered'
  | 'appointment'
  | 'closed_deal';

export interface CommissionScenario {
  id: string;
  name: string;
  currency: CurrencyCode;
  structure: CommissionStructure;
  baseSalaryMonthly: number;
  commissionRatePct: number;
  flatPerDeal: number;
  tierThresholdDeals: number;
  tierBonusPct: number;
  dealValue: number;
  monthlyDeals: number;
  paymentFrequency: 'Monthly' | 'Bi-weekly' | 'Weekly' | 'Per Deal';
  refundClawbackPct: number;
  notes: string;
  createdAt: string;
}

// ---------- RESUME & PORTFOLIO ----------

export type ResumeRolePreset =
  | 'DM Setter'
  | 'Appointment Setter'
  | 'Sales Development Representative'
  | 'High Ticket Closer'
  | 'Junior Sales Representative';

export interface ResumeWorkEntry {
  id: string;
  role: string;
  company: string;
  period: string;
  highlights: string;
}

export interface ResumeDocument {
  id: string;
  rolePreset: ResumeRolePreset;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  summary: string;
  education: string;
  workExperience: ResumeWorkEntry[];
  training: string;
  skills: string;
  certifications: string;
  languages: string;
  jobPreferences: string;
  includeSimulatedPortfolio: boolean;
  updatedAt: string;
}

// ---------- EXISTING ACADEMY / COACH / SETTINGS ----------

export interface DailyAcademyModule {
  id: string;
  category:
    | 'DM Setter practice'
    | 'Discovery question practice'
    | 'Objection handling'
    | 'Voice practice'
    | 'Closing practice'
    | 'English fluency'
    | 'Daily challenge'
    | 'Performance review';
  title: string;
  description: string;
  targetRoute: NavRoute;
  durationMinutes: number;
  focusSkill: string;
  completed: boolean;
}

export interface DailyAcademyPlan {
  dateKey: string;
  generatedAt: string;
  focusSummary: string;
  dailyGoalMinutes: number;
  dailyGoalSessions: number;
  modules: DailyAcademyModule[];
  weeklySummary?: string;
  monthlySummary?: string;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'coach';
  text: string;
  timestamp: string;
  attachedSessionId?: string;
}

export type WhisperCoachMode = 'off' | 'beginner' | 'intermediate' | 'expert';

export interface AppSettings {
  showLiveEmotionPanel: boolean;
  realisticTypingSpeed: boolean;
  enableVoiceReadout: boolean;
  defaultDifficulty: DifficultyLevel;
  defaultOfferPrice: number;
  defaultIndustry: string;
  defaultMarket: MarketCountry;
  defaultAccent: AccentPreference;
  displayName: string;
  theme?: 'dark' | 'light';
  whisperCoachMode?: WhisperCoachMode;
}

// ---------- ELITE ENTERPRISE MODULES ----------

export interface ConversationIntelMetrics {
  userWordCount: number;
  prospectWordCount: number;
  talkToListenUserPct: number;
  questionsAsked: number;
  openEndedQuestions: number;
  closedEndedQuestions: number;
  fillerWordCount: number;
  fillerWordsFound: { word: string; count: number }[];
  avgUserWordsPerTurn: number;
  userTurnCount: number;
  prospectTurnCount: number;
  avgWordsPerMinute?: number;
  longestPauseSeconds?: number;
  audioDataAvailable: boolean;
}

export interface ConversationIntelReport {
  sessionId: string;
  generatedAt: string;
  overallScore: number;
  metrics: ConversationIntelMetrics;
  dimensionScores: {
    responseClarity: number;
    discoveryQuality: number;
    objectionHandling: number;
    emotionalRapport: number;
    closingEffectiveness: number;
    tonalityNote: string;
  };
  timeline: { label: string; speaker: string; excerpt: string; note: string }[];
  mistakes: string[];
  missedOpportunities: string[];
  betterResponses: { original: string; improved: string; reason: string }[];
  improvementPlan: string[];
  honestNotice: string;
}

export interface ReplayRecord {
  id: string;
  originalSessionId: string;
  originalScore: number;
  replayScore: number;
  scoreDelta: number;
  prospectName: string;
  industry: string;
  personality: string;
  mistakesFixed: string[];
  remainingMistakes: string[];
  summary: string;
  messages: ChatMessage[];
  createdAt: string;
}

export interface ChampionshipRecord {
  id: string;
  challengeId: string;
  challengeTitle: string;
  category: 'Daily' | 'Weekly' | 'Setter' | 'Closer' | 'Objection' | 'Cold Call' | 'Full Call';
  userScore: number;
  aiCompetitorScores: { name: string; style: string; score: number }[];
  rank: number;
  verdict: string;
  createdAt: string;
}

export interface SkillDnaDimension {
  key: string;
  label: string;
  score: number | null;
  evidenceCount: number;
  recommendedRoute: NavRoute;
}

export interface DealRoomStakeholder {
  id: string;
  role: 'CEO' | 'CFO' | 'Sales Manager' | 'Procurement Manager' | 'Department Head' | 'End User';
  name: string;
  priority: string;
  personality: string;
  budgetView: string;
  authority: string;
  objection: string;
  communicationStyle: string;
  sentiment: number;
}

export interface DealRoomRecord {
  id: string;
  scenarioId: string;
  title: string;
  companyName: string;
  dealValue: number;
  currency: CurrencyCode;
  stage: 'Discovery' | 'Alignment' | 'Procurement' | 'Approval' | 'Won' | 'Stalled' | 'Lost';
  stakeholders: DealRoomStakeholder[];
  messages: (ChatMessage & { stakeholderRole?: string })[];
  score?: number;
  summary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CertificationRecord {
  id: string;
  certId: string;
  title: string;
  knowledgeScore: number;
  roleplayScore: number;
  objectionScore: number;
  discoveryScore: number;
  finalScore: number;
  passed: boolean;
  issuedAt?: string;
  holderName: string;
  updatedAt: string;
}

export interface JobApplicationRecord {
  id: string;
  company: string;
  role: string;
  country: 'India' | 'United Kingdom' | 'United States' | 'United Arab Emirates' | 'Australia';
  status: 'Saved' | 'Applied' | 'Interview' | 'Offer' | 'Rejected';
  compensationNote: string;
  notes: string;
  updatedAt: string;
}

export type MultiChannelType =
  | 'Instagram DM'
  | 'LinkedIn DM'
  | 'WhatsApp'
  | 'Email'
  | 'Cold Call'
  | 'Discovery Call'
  | 'Follow-up'
  | 'Video Meeting';

export interface MultiChannelMessage extends ChatMessage {
  channel: MultiChannelType;
}

export interface MultiChannelThread {
  id: string;
  prospectName: string;
  company: string;
  industry: string;
  personality: string;
  offerValue: number;
  currency: CurrencyCode;
  activeChannel: MultiChannelType;
  stage: string;
  trustScore: number;
  messages: MultiChannelMessage[];
  crmLeadId?: string;
  updatedAt: string;
}

export interface BattleArenaResult {
  id: string;
  scenarioTitle: string;
  userScore: number;
  competitorName: string;
  competitorStrategy: string;
  competitorScore: number;
  winner: 'User' | 'AI Competitor' | 'Draw';
  whatCompetitorDidBetter: string[];
  whatUserDidBetter: string[];
  strategyBreakdown: string;
  createdAt: string;
}

export interface EthicsAssessmentRecord {
  id: string;
  scenarioTitle: string;
  honestyScore: number;
  transparencyScore: number;
  empathyScore: number;
  complianceScore: number;
  totalScore: number;
  verdict: 'Ethical Pass' | 'Needs improvement' | 'Not ready';
  feedback: string;
  createdAt: string;
}

export interface ProgressStats {
  totalSessions: number;
  totalConversations: number;
  totalMessagesSent: number;
  successfulAppointments: number;
  simulatedSales: number;
  totalRevenueClosed: number;
  averageScore: number;
  dmAverageScore: number;
  closerAverageScore: number;
  liveCallAverageScore: number;
  coldCallAverageScore: number;
  noMercyAverageScore: number;
  competitorAverageScore: number;
  tonalityAverageScore: number;
  auditionAverageScore: number;
  negotiationAverageScore: number;
  followUpAverageScore: number;
  englishAverageScore: number;
  discoveryLabAverageScore: number;
  dealRescueAverageScore: number;
  salaryNegAverageScore: number;
  interviewAverageScore: number;
  dmSessionCount: number;
  closerSessionCount: number;
  liveCallSessionCount: number;
  coldCallSessionCount: number;
  noMercySessionCount: number;
  competitorSessionCount: number;
  tonalitySessionCount: number;
  auditionSessionCount: number;
  negotiationSessionCount: number;
  followUpSessionCount: number;
  englishSessionCount: number;
  discoveryLabSessionCount: number;
  dealRescueSessionCount: number;
  salaryNegSessionCount: number;
  interviewSessionCount: number;
  objectionHandlingScore: number;
  discoverySkillsScore: number;
  closingSkillsScore: number;
  auditionReadiness: 'Not assessed' | 'Pass' | 'Needs improvement' | 'Not ready';
  careerReadinessScore: number;
  weeklyAverageScore: number;
  weeklySessionCount: number;
  monthlyAverageScore: number;
  monthlySessionCount: number;
  previousAverageScore: number;
  dailyStreak: number;
  strongestSkills: { name: string; averageScore: number; mode: string }[];
  weakestSkills: { name: string; averageScore: number; mode: string }[];
  scoreTrend: { label: string; score: number; mode: TrainingMode; date: string }[];
}

export interface LiveVoiceOption {
  id: string;
  display_name: string;
  description?: string;
  gender?: string;
  language_code?: string;
  accent?: string;
}

export interface VoicePresetsByAccent {
  british: { male: string[]; female: string[] };
  american: { male: string[]; female: string[] };
  australian: { male: string[]; female: string[] };
  canadian: { male: string[]; female: string[] };
}

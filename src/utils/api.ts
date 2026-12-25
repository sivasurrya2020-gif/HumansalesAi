import {
  AccentCode,
  ChatMessage,
  CoachMessage,
  DailyAcademyPlan,
  EvaluationReport,
  LiveVoiceOption,
  MarketCountry,
  NoMercyDifficulty,
  ProgressStats,
  ProspectProfile,
  RoleplayLiveState,
  SavedSession,
  SessionConfig,
  SessionOutcome,
  TonalityMetrics,
  VoicePresetsByAccent,
} from '../types';
import {
  AdaptiveRoleplayScenario,
  PersuasionEvaluationResult,
  PersuasionExercise,
  Phase2Scorecard,
  QuestionBuilderPrompt,
  QuestionEvaluationResult,
  RoleplayReplyResult,
  RoleplayTurn,
} from '../types/phase2Mastery';
import {
  ConversationReplyResult,
  ConversationScenarioDef,
  EnglishLevel,
  EnglishTrack,
  SentenceCorrectionResult,
  SpeechCoachReview,
  SpeechTurn,
} from '../types/phase3English';
import {
  ProspectMemoryState,
  StudioCallReview,
  StudioDifficulty,
  StudioEmotion,
  StudioProspectProfile,
  StudioScenarioDef,
  StudioTranscriptTurn,
  StudioTurnResponse,
} from '../types/phase4Studio';
import {
  AppointmentEvaluation,
  AppointmentProspectReaction,
  AppointmentScenarioDef,
  AppointmentSequenceStage,
  AppointmentTurn,
  CalendlyAvailableSlot,
  CalendlyEventType,
  CalendlyScheduledEvent,
  CalendlyStatus,
  InterviewDifficulty,
  InterviewEvaluationReport,
  InterviewRoleTrack,
  InterviewRoundType,
  InterviewTurn,
} from '../types/phase5';
import { auth } from './firebase';

async function getAuthHeader(): Promise<Record<string, string>> {
  try {
    const token = await auth.currentUser?.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const authHeader = await getAuthHeader();
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status}). Please try again.`);
  }
  return data as T;
}

export async function fetchLiveVoices(): Promise<{
  voices: LiveVoiceOption[];
  source: 'api' | 'fallback';
  presets: VoicePresetsByAccent;
}> {
  const res = await fetch('/api/live/voices');
  if (!res.ok) {
    throw new Error('Could not load available Gemini Live voices.');
  }
  return res.json();
}

export async function fetchLiveStatus(): Promise<{
  ok: boolean;
  apiKeyConfigured: boolean;
  liveModel: string;
  apiVersion: string;
  textModel: string;
  voicesSource: string;
}> {
  const res = await fetch('/api/live/status');
  if (!res.ok) {
    throw new Error('Could not check live voice service status.');
  }
  return res.json();
}

export async function generateProspect(
  config: SessionConfig,
  resolvedPersonality: string,
  avatarHint: string,
  avatarUrl: string,
  resolvedAccent?: AccentCode
): Promise<ProspectProfile> {
  if (config.restoredProspect) {
    return {
      ...config.restoredProspect,
      avatarUrl: config.restoredProspect.avatarUrl || avatarUrl,
    };
  }
  const data = await postJson<{ prospect: Omit<ProspectProfile, 'avatarUrl'> }>('/api/prospect/generate', {
    mode: config.mode,
    industry: config.industry,
    market: config.market,
    currency: config.currency,
    offerPrice: config.offerPrice,
    personality: resolvedPersonality,
    difficulty: config.difficulty,
    scenario: config.scenario,
    objective: config.objective,
    objectionType: config.objectionType,
    drillFocus: config.drillFocus || 'full_call',
    noMercyDifficulty: config.noMercyDifficulty,
    noMercyScenario: config.noMercyScenario,
    coldCallScenario: config.coldCallScenario,
    competitorName: config.competitorName,
    competitorOffer: config.competitorOffer,
    accent: resolvedAccent ?? (config.accent === 'random' ? 'british' : config.accent),
    voicePersonality: config.voicePersonality,
    avatarHint,
  });
  return {
    ...data.prospect,
    id: `pr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    country: config.market,
    industry: config.industry,
    avatarUrl,
  };
}

export interface RespondPayload {
  messages: string[];
  leftOnRead: boolean;
  emotion: RoleplayLiveState['emotion'];
  privateThought: string;
  trustScore: number;
  interestScore: number;
  stage: string;
  newlyRevealedFacts: string[];
  outcome: SessionOutcome;
  typingDelayMs: number;
  readReceiptDelayMs: number;
}

export async function sendRoleplayTurn(params: {
  config: SessionConfig;
  personality: string;
  prospect: ProspectProfile;
  currentState: RoleplayLiveState;
  history: ChatMessage[];
  userMessage: string;
  isFollowUpAfterRead: boolean;
}): Promise<RespondPayload> {
  return postJson<RespondPayload>('/api/roleplay/respond', {
    mode: params.config.mode,
    industry: params.config.industry,
    market: params.config.market,
    currency: params.config.currency,
    offerPrice: params.config.offerPrice,
    personality: params.personality,
    difficulty: params.config.difficulty,
    scenario: params.config.scenario,
    objective: params.config.objective,
    objectionType: params.config.objectionType,
    drillFocus: params.config.drillFocus,
    noMercyDifficulty: params.config.noMercyDifficulty,
    competitorName: params.config.competitorName,
    competitorOffer: params.config.competitorOffer,
    accent: params.config.accent === 'random' ? 'british' : params.config.accent,
    prospect: params.prospect,
    currentState: params.currentState,
    history: params.history
      .filter((m) => !m.isSystemNote)
      .map((m) => ({ sender: m.sender, text: m.text })),
    userMessage: params.userMessage,
    isFollowUpAfterRead: params.isFollowUpAfterRead,
    priorConversationSummary: params.config.priorConversationSummary || [],
  });
}

export async function evaluateRoleplay(params: {
  config: SessionConfig;
  personality: string;
  prospect: ProspectProfile;
  messages: ChatMessage[];
  finalState: RoleplayLiveState;
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/roleplay/evaluate', {
    mode: params.config.mode,
    industry: params.config.industry,
    market: params.config.market,
    currency: params.config.currency,
    offerPrice: params.config.offerPrice,
    personality: params.personality,
    difficulty: params.config.difficulty,
    scenario: params.config.scenario,
    objective: params.config.objective,
    objectionType: params.config.objectionType,
    prospect: params.prospect,
    messages: params.messages,
    finalState: params.finalState,
  });
  return data.report;
}

export async function evaluateLiveCall(params: {
  config: SessionConfig;
  personality: string;
  prospect: ProspectProfile;
  messages: ChatMessage[];
  durationSeconds: number;
  speakingMetrics: {
    userTurns: number;
    prospectTurns?: number;
    avgWordsPerMinute?: number;
    longestPauseSeconds?: number;
  };
  accent: AccentCode;
  voicePersonality: string;
  callNotes: string;
}): Promise<EvaluationReport> {
  const endpoint =
    params.config.mode === 'no_mercy'
      ? '/api/no-mercy/evaluate'
      : params.config.mode === 'cold_calling'
      ? '/api/cold-call/evaluate'
      : '/api/live/evaluate';

  const data = await postJson<{ report: EvaluationReport }>(endpoint, {
    industry: params.config.industry,
    market: params.config.market,
    currency: params.config.currency,
    offerPrice: params.config.offerPrice,
    personality: params.personality,
    difficulty: params.config.noMercyDifficulty || params.config.difficulty,
    noMercyScenario: params.config.noMercyScenario,
    coldCallScenario: params.config.coldCallScenario,
    competitorName: params.config.competitorName,
    scenario: params.config.scenario,
    objective: params.config.objective,
    objectionType: params.config.objectionType,
    drillFocus: params.config.drillFocus || 'full_call',
    accent: params.accent,
    voicePersonality: params.voicePersonality,
    prospect: params.prospect,
    messages: params.messages,
    durationSeconds: params.durationSeconds,
    speakingMetrics: params.speakingMetrics,
    callNotes: params.callNotes,
  });
  return data.report;
}

export async function evaluateTonality(params: {
  exerciseTitle: string;
  exerciseGoal: string;
  exercisePrompt: string;
  targetWpm: [number, number];
  metrics: TonalityMetrics;
  accent: AccentCode;
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/tonality/evaluate', params);
  return data.report;
}

export async function sendAuditionTurn(params: {
  scenarioLabel: string;
  company: string;
  market: MarketCountry;
  industry: string;
  offerPrice: number;
  currency: string;
  stage: number;
  history: ChatMessage[];
  userMessage: string;
}): Promise<{ reply: string; speakerRole: 'Hiring Manager' | 'Prospect'; nextStage: number; stageComplete: boolean; readyForEvaluation: boolean }> {
  return postJson('/api/audition/respond', {
    ...params,
    history: params.history.filter((m) => !m.isSystemNote).map((m) => ({ sender: m.sender, text: m.text })),
  });
}

export async function evaluateAudition(params: {
  scenarioLabel: string;
  company: string;
  market: MarketCountry;
  industry: string;
  offerPrice: number;
  currency: string;
  history: ChatMessage[];
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/audition/evaluate', {
    ...params,
    messages: params.history,
  });
  return data.report;
}

export async function sendFollowUpTurn(params: {
  scenario: string;
  messageType: string;
  industry: string;
  market: MarketCountry;
  offerPrice: number;
  currency: string;
  userMessage: string;
}): Promise<{ prospectReply: string; replyStatus: 'replied' | 'left_on_read' | 'polite_pass' | 'reengaged'; evaluation: EvaluationReport }> {
  return postJson('/api/follow-up/evaluate', params);
}

export async function sendNegotiationTurn(params: {
  scenario: string;
  industry: string;
  market: MarketCountry;
  offerPrice: number;
  currency: string;
  prospectBudget: number;
  maxDiscountPct: number;
  paymentPlansAllowed: boolean;
  decisionAuthority: string;
  difficulty: NoMercyDifficulty | string;
  history: ChatMessage[];
  userMessage: string;
}): Promise<{ reply: string; buyerStance: string; currentOfferedPrice?: number; trustScore: number; outcome: 'ongoing' | 'closed_won' | 'lost' }> {
  return postJson('/api/negotiation/respond', {
    ...params,
    history: params.history.filter((m) => !m.isSystemNote).map((m) => ({ sender: m.sender, text: m.text })),
  });
}

export async function evaluateNegotiation(params: {
  scenario: string;
  industry: string;
  market: MarketCountry;
  offerPrice: number;
  currency: string;
  prospectBudget: number;
  maxDiscountPct: number;
  paymentPlansAllowed: boolean;
  decisionAuthority: string;
  difficulty: string;
  history: ChatMessage[];
  outcome: string;
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/negotiation/evaluate', {
    ...params,
    messages: params.history,
  });
  return data.report;
}

export async function evaluateEnglishPractice(params: {
  accent: 'british' | 'american';
  areaLabel: string;
  prompt: string;
  transcript: string;
  conversation?: { sender: string; text: string }[];
}): Promise<{
  report: EvaluationReport;
  corrections: { original: string; corrected: string; explanation: string }[];
  naturalAlternatives: string[];
}> {
  return postJson('/api/english/evaluate', params);
}

export async function generateDailyAcademyPlan(params: {
  dateKey: string;
  stats: Partial<ProgressStats>;
  recentTitles: string[];
  previousModuleTitles: string[];
}): Promise<DailyAcademyPlan> {
  const data = await postJson<{ plan: DailyAcademyPlan }>('/api/academy/generate', params);
  return data.plan;
}

export async function askSalesCoach(params: {
  message: string;
  history: CoachMessage[];
  progressSummary: Partial<ProgressStats>;
  attachedSession?: SavedSession | null;
}): Promise<string> {
  const data = await postJson<{ reply: string }>('/api/coach/chat', {
    message: params.message,
    history: params.history.map((m) => ({ role: m.role, text: m.text })),
    progressSummary: params.progressSummary,
    attachedSession: params.attachedSession ?? null,
  });
  return data.reply;
}

export async function analyzeCallBreakdown(session: SavedSession): Promise<import('../types').CallBreakdownReport> {
  const data = await postJson<{ breakdown: import('../types').CallBreakdownReport }>('/api/call-breakdown/analyze', {
    sessionId: session.id,
    industry: session.industry,
    market: session.market,
    currency: session.currency,
    offerPrice: session.offerPrice,
    personality: session.personality,
    difficulty: session.difficulty,
    durationSeconds: session.durationSeconds,
    prospectName: session.prospect.fullName,
    messages: session.messages,
  });
  return data.breakdown;
}

export async function askSalesManager(params: {
  companyName: string;
  rank: string;
  mode: 'briefing' | 'review' | 'weekly_1on1' | 'chat';
  message: string;
  history: CoachMessage[];
  stats: Partial<ProgressStats>;
  recentMistakes: string[];
}): Promise<string> {
  const data = await postJson<{ reply: string }>('/api/sales-manager/review', {
    ...params,
    history: params.history.map((m) => ({ role: m.role, text: m.text })),
  });
  return data.reply;
}

export async function evaluateBootcampExercise(params: {
  day: number;
  title: string;
  objective: string;
  exercisePrompt: string;
  userAnswer: string;
}): Promise<{ score: number; passed: boolean; feedback: string; improvedExample: string }> {
  return postJson('/api/bootcamp/evaluate', params);
}

export async function sendDiscoveryTurn(params: {
  scenario: import('../data/ultimateConstants').DiscoveryScenarioSpec;
  currentState: {
    trust: number;
    interest: number;
    comfort: number;
    skepticism: number;
    urgency: number;
    engagement: number;
    purchaseReadiness: number;
  };
  history: ChatMessage[];
  userMessage: string;
}): Promise<{
  reply: string;
  emotion: RoleplayLiveState['emotion'];
  trust: number;
  interest: number;
  comfort: number;
  skepticism: number;
  urgency: number;
  engagement: number;
  purchaseReadiness: number;
  stateReason: string;
  revealedFacts: string[];
}> {
  return postJson('/api/discovery/respond', {
    ...params,
    history: params.history.filter((m) => !m.isSystemNote).map((m) => ({ sender: m.sender, text: m.text })),
  });
}

export async function evaluateDiscoveryLab(params: {
  scenario: import('../data/ultimateConstants').DiscoveryScenarioSpec;
  messages: ChatMessage[];
  finalState: {
    trust: number;
    interest: number;
    comfort: number;
    skepticism: number;
    urgency: number;
    engagement: number;
    purchaseReadiness: number;
  };
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/discovery/evaluate', params);
  return data.report;
}

export async function sendDealRescueTurn(params: {
  scenario: import('../data/ultimateConstants').DealRescueScenario;
  history: ChatMessage[];
  userMessage: string;
}): Promise<{
  reply: string;
  emotion: RoleplayLiveState['emotion'];
  trust: number;
  outcome: 'ongoing' | 'deal_recovered' | 'follow_up' | 'decision_postponed' | 'lost';
}> {
  return postJson('/api/deal-rescue/respond', {
    ...params,
    history: params.history.filter((m) => !m.isSystemNote).map((m) => ({ sender: m.sender, text: m.text })),
  });
}

export async function evaluateDealRescue(params: {
  scenario: import('../data/ultimateConstants').DealRescueScenario;
  messages: ChatMessage[];
  outcome: string;
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/deal-rescue/evaluate', params);
  return data.report;
}

export async function sendSalaryTurn(params: {
  interviewerRole: string;
  scenario: string;
  market: MarketCountry;
  currency: string;
  history: ChatMessage[];
  userMessage: string;
}): Promise<{ reply: string; outcome: 'ongoing' | 'completed' }> {
  return postJson('/api/salary/respond', {
    ...params,
    history: params.history.filter((m) => !m.isSystemNote).map((m) => ({ sender: m.sender, text: m.text })),
  });
}

export async function evaluateSalaryNegotiation(params: {
  interviewerRole: string;
  scenario: string;
  market: MarketCountry;
  currency: string;
  messages: ChatMessage[];
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/salary/evaluate', params);
  return data.report;
}

export async function sendInterviewTurn(params: {
  role: string;
  market: MarketCountry;
  stageIndex: number;
  history: ChatMessage[];
  userMessage: string;
}): Promise<{ reply: string; nextStageIndex: number; readyForEvaluation: boolean }> {
  return postJson('/api/interview/respond', {
    ...params,
    history: params.history.filter((m) => !m.isSystemNote).map((m) => ({ sender: m.sender, text: m.text })),
  });
}

export async function evaluateInterview(params: {
  role: string;
  market: MarketCountry;
  messages: ChatMessage[];
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/interview/evaluate', params);
  return data.report;
}

export async function polishResumeSummary(params: {
  rolePreset: string;
  currentSummary: string;
  skills: string;
  experienceSummary: string;
  trainingNotes: string;
}): Promise<{ polishedSummary: string; tips: string[] }> {
  return postJson('/api/resume/polish', params);
}

// ---------- Enterprise Module APIs ----------

export async function analyzeConversationIntel(params: {
  sessionId: string;
  industry: string;
  personality: string;
  difficulty: string;
  messages: ChatMessage[];
  metrics: import('../types').ConversationIntelMetrics;
}): Promise<import('../types').ConversationIntelReport> {
  const data = await postJson<{ report: import('../types').ConversationIntelReport }>('/api/intel/analyze', params);
  return data.report;
}

export async function compareReplayAttempt(params: {
  originalScore: number;
  originalMistakes: string[];
  originalMessages: ChatMessage[];
  replayMessages: ChatMessage[];
  prospectName: string;
  personality: string;
  industry: string;
}): Promise<{ replayScore: number; mistakesFixed: string[]; remainingMistakes: string[]; summary: string }> {
  return postJson('/api/replay/compare', params);
}

export async function fetchWhisperHint(params: {
  mode: import('../types').WhisperCoachMode;
  industry: string;
  prospectName: string;
  personality: string;
  recentTranscript: { sender: string; text: string }[];
}): Promise<{ hint: string; focus: string }> {
  return postJson('/api/whisper/hint', params);
}

export async function sendDealRoomTurn(params: {
  title: string;
  companyName: string;
  dealValue: number;
  currency: string;
  stage: string;
  activeStakeholder: import('../types').DealRoomStakeholder;
  stakeholders: import('../types').DealRoomStakeholder[];
  history: (ChatMessage & { stakeholderRole?: string })[];
  userMessage: string;
}): Promise<{
  reply: string;
  speakerRole: string;
  sentimentDelta: number;
  nextStage: import('../types').DealRoomRecord['stage'];
  internalNote: string;
}> {
  return postJson('/api/deal-room/respond', params);
}

export async function evaluateDealRoom(params: {
  title: string;
  dealValue: number;
  currency: string;
  stage: string;
  stakeholders: import('../types').DealRoomStakeholder[];
  messages: (ChatMessage & { stakeholderRole?: string })[];
}): Promise<{ score: number; summary: string; strengths: string[]; gaps: string[] }> {
  return postJson('/api/deal-room/evaluate', params);
}

export async function sendProductDemoTurn(params: {
  scenario: Record<string, unknown>;
  history: ChatMessage[];
  userMessage: string;
}): Promise<{ reply: string; buyerSignal: string }> {
  return postJson('/api/demo/respond', params);
}

export async function evaluateProductDemo(params: {
  scenario: Record<string, unknown>;
  messages: ChatMessage[];
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/demo/evaluate', params);
  return data.report;
}

export async function sendBuyerPsychologyTurn(params: {
  buyerType: Record<string, unknown>;
  currentEmotion: string;
  trustScore: number;
  industry: string;
  history: ChatMessage[];
  userMessage: string;
}): Promise<{ reply: string; emotion: RoleplayLiveState['emotion']; trustScore: number; psychologyNote: string }> {
  return postJson('/api/psychology/respond', params);
}

export async function evaluateBuyerPsychology(params: {
  buyerType: Record<string, unknown>;
  finalTrust: number;
  messages: ChatMessage[];
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/psychology/evaluate', params);
  return data.report;
}

export async function evaluateAccentPractice(params: {
  accentLabel: string;
  promptPhrase: string;
  userText: string;
}): Promise<{
  clarityScore: number;
  naturalRewrite: string;
  simpleFeedback: string;
  vocabularyTip: string;
  fillerWarning: string;
}> {
  return postJson('/api/accent/evaluate', params);
}

export async function sendMultiChannelTurn(params: {
  prospectName: string;
  company: string;
  industry: string;
  personality: string;
  channel: string;
  stage: string;
  trustScore: number;
  history: import('../types').MultiChannelMessage[];
  userMessage: string;
}): Promise<{ reply: string; nextStage: string; trustScore: number }> {
  return postJson('/api/multichannel/respond', params);
}

export async function evaluateBattleArena(params: {
  scenarioTitle: string;
  scenarioPrompt: string;
  userResponse: string;
  competitor: { name: string; strategy: string; description: string };
}): Promise<{
  competitorReply: string;
  userScore: number;
  competitorScore: number;
  winner: 'User' | 'AI Competitor' | 'Draw';
  whatCompetitorDidBetter: string[];
  whatUserDidBetter: string[];
  strategyBreakdown: string;
}> {
  return postJson('/api/battle/evaluate', params);
}

export async function sendRetentionTurn(params: {
  scenario: Record<string, unknown>;
  history: ChatMessage[];
  userMessage: string;
}): Promise<{ reply: string; satisfaction: number; outcome: 'ongoing' | 'retained' | 'upsold' | 'cancelled' }> {
  return postJson('/api/retention/respond', params);
}

export async function evaluateRetention(params: {
  scenario: Record<string, unknown>;
  outcome: string;
  messages: ChatMessage[];
}): Promise<EvaluationReport> {
  const data = await postJson<{ report: EvaluationReport }>('/api/retention/evaluate', params);
  return data.report;
}

export async function evaluateEthicsScenario(params: {
  scenario: Record<string, unknown>;
  userResponse: string;
}): Promise<{
  honestyScore: number;
  transparencyScore: number;
  empathyScore: number;
  complianceScore: number;
  totalScore: number;
  verdict: 'Ethical Pass' | 'Needs improvement' | 'Not ready';
  feedback: string;
  modelResponse: string;
}> {
  return postJson('/api/ethics/evaluate', params);
}

export async function evaluatePhase2Question(params: {
  prompt: QuestionBuilderPrompt;
  userQuestion: string;
}): Promise<QuestionEvaluationResult> {
  return postJson('/api/phase2/evaluate-question', params);
}

export async function evaluatePhase2Persuasion(params: {
  exercise: PersuasionExercise;
  userResponse: string;
}): Promise<PersuasionEvaluationResult> {
  return postJson('/api/phase2/evaluate-persuasion', params);
}

export async function sendPhase2RoleplayTurn(params: {
  scenario: AdaptiveRoleplayScenario;
  history: RoleplayTurn[];
  userMessage: string;
  currentTrust: number;
  currentTension: number;
}): Promise<RoleplayReplyResult> {
  return postJson('/api/phase2/roleplay/respond', params);
}

export async function scorePhase2Roleplay(params: {
  scenario: AdaptiveRoleplayScenario;
  messages: RoleplayTurn[];
}): Promise<Phase2Scorecard> {
  return postJson('/api/phase2/score', params);
}

export async function sendPhase3ConversationTurn(params: {
  track: EnglishTrack;
  level: EnglishLevel;
  scenario: ConversationScenarioDef;
  history: SpeechTurn[];
  userMessage: string;
  liveCoachEnabled: boolean;
}): Promise<ConversationReplyResult> {
  return postJson('/api/phase3/converse', params);
}

export async function requestPhase3SpeechReview(params: {
  track: EnglishTrack;
  level: EnglishLevel;
  contextTitle: string;
  transcript: string;
  wpm: number | null;
  fillerTotal: number;
  fillerSummary: string;
}): Promise<SpeechCoachReview> {
  return postJson('/api/phase3/review', params);
}

export async function correctPhase3Sentence(params: {
  track: EnglishTrack;
  sentence: string;
}): Promise<SentenceCorrectionResult> {
  return postJson('/api/phase3/correct', params);
}

export async function sendPhase4ProspectTurn(params: {
  prospect: StudioProspectProfile;
  scenario: StudioScenarioDef;
  difficulty: StudioDifficulty;
  accent: 'british' | 'american';
  allowContradiction: boolean;
  currentEmotion: StudioEmotion;
  trustScore: number;
  memory: ProspectMemoryState;
  history: StudioTranscriptTurn[];
  userMessage: string;
}): Promise<StudioTurnResponse> {
  return postJson('/api/phase4/prospect-turn', params);
}

export async function generatePhase4CallReview(params: {
  prospect: StudioProspectProfile;
  scenario: StudioScenarioDef;
  difficulty: StudioDifficulty;
  transcriptTurns: StudioTranscriptTurn[];
  notes: string;
}): Promise<StudioCallReview> {
  return postJson('/api/phase4/call-review', params);
}

export async function fetchPhase4LiveCoach(params: {
  prospectName: string;
  personality: string;
  scenarioTitle: string;
  currentEmotion: StudioEmotion;
  trustScore: number;
  transcriptTurns: { sender: 'user' | 'prospect'; text: string }[];
}): Promise<{
  emotion: StudioEmotion;
  trustScore: number;
  emotionNote: string;
  coachTip: string;
  memoryUpdate?: {
    previousStatements?: string[];
    goals?: string[];
    concerns?: string[];
    objections?: string[];
    timelines?: string[];
  };
}> {
  return postJson('/api/phase4/live-coach', params);
}

// ── Phase 5 APIs: Appointment Setting, Calendly v2, Live Interview ──

async function getJson<T>(url: string): Promise<T> {
  const authHeader = await getAuthHeader();
  const res = await fetch(url, { headers: authHeader });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status}). Please try again.`);
  }
  return data as T;
}

export async function sendPhase5AppointmentTurn(params: {
  scenario: AppointmentScenarioDef;
  history: AppointmentTurn[];
  userMessage: string;
  currentStage: AppointmentSequenceStage;
  selectedTimezone: string;
}): Promise<{
  reply: string;
  stage: AppointmentSequenceStage;
  reactionType: AppointmentProspectReaction;
  coachNote: string;
  confirmedIsoSuggestion?: string;
}> {
  return postJson('/api/phase5/appointment-turn', params);
}

export async function evaluatePhase5Appointment(params: {
  scenario: AppointmentScenarioDef;
  turns: AppointmentTurn[];
  bookingSummary: string;
}): Promise<AppointmentEvaluation> {
  return postJson('/api/phase5/appointment-evaluate', params);
}

export async function fetchCalendlyStatus(): Promise<
  CalendlyStatus & {
    recentWebhooks?: { receivedAt: string; event: string; eventUri?: string; status?: string }[];
  }
> {
  return getJson('/api/calendly/status');
}

export async function fetchCalendlyEventTypes(): Promise<{ eventTypes: CalendlyEventType[] }> {
  return getJson('/api/calendly/event-types');
}

export async function fetchCalendlyAvailability(params: {
  eventTypeUri: string;
  startTime: string;
  endTime: string;
}): Promise<{ slots: CalendlyAvailableSlot[] }> {
  const qs = new URLSearchParams(params);
  return getJson(`/api/calendly/availability?${qs.toString()}`);
}

export async function fetchCalendlyEvents(): Promise<{ events: CalendlyScheduledEvent[] }> {
  return getJson('/api/calendly/events');
}

export async function createCalendlySchedulingLink(params: {
  eventTypeUri: string;
  inviteeAgreed: boolean;
}): Promise<{ bookingUrl: string; owner: string }> {
  return postJson('/api/calendly/scheduling-links', params);
}

export async function cancelCalendlyEvent(
  uuid: string,
  reason: string
): Promise<{ ok: boolean; status: string }> {
  return postJson(`/api/calendly/events/${encodeURIComponent(uuid)}/cancel`, { reason });
}

export async function sendPhase5InterviewTurn(params: {
  roleTrack: InterviewRoleTrack;
  roundType: InterviewRoundType;
  difficulty: InterviewDifficulty;
  accent: 'british' | 'american';
  history: InterviewTurn[];
  userMessage: string;
  focusTopic?: string;
}): Promise<{ reply: string; coachNote: string; readyForReview: boolean }> {
  return postJson('/api/phase5/interview-turn', params);
}

export async function evaluatePhase5Interview(params: {
  roleTrack: InterviewRoleTrack;
  roundType: InterviewRoundType;
  difficulty: InterviewDifficulty;
  accent: 'british' | 'american';
  turns: InterviewTurn[];
}): Promise<InterviewEvaluationReport> {
  return postJson('/api/phase5/interview-evaluate', params);
}


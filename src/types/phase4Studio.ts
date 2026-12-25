export type StudioPersonality =
  | 'Friendly'
  | 'Analytical'
  | 'Skeptical'
  | 'Busy professional'
  | 'Quiet'
  | 'Talkative'
  | 'Confident'
  | 'Indecisive'
  | 'Price-conscious'
  | 'Experienced buyer';

export type StudioEmotion =
  | 'Interest'
  | 'Curiosity'
  | 'Confusion'
  | 'Hesitation'
  | 'Frustration'
  | 'Excitement'
  | 'Distrust'
  | 'Uncertainty'
  | 'Confidence'
  | 'Disengagement';

export type StudioDifficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type AvatarActivityState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface StudioAvatarStyle {
  skinHex: string;
  hairHex: string;
  blazerHex: string;
  shirtHex: string;
  accentHex: string;
  hairStyle: 'short_parted' | 'swept_back' | 'bob' | 'classic_crop';
  eyeHex: string;
}

export interface StudioProspectProfile {
  id: string;
  name: string;
  role: string;
  industry: string;
  personality: StudioPersonality;
  background: string;
  goals: string[];
  problems: string[];
  previousExperiences: string;
  budgetContext: string;
  decisionProcess: string;
  communicationPreferences: string;
  objections: string[];
  motivation: string;
  currentConcerns: string[];
  accent: 'british' | 'american';
  avatarStyle: StudioAvatarStyle;
}

export interface StudioScenarioDef {
  id: string;
  title: string;
  category: string;
  context: string;
  objective: string;
  openingStyle: string;
  starterPrompt: string;
}

export interface ProspectMemoryState {
  previousStatements: string[];
  goals: string[];
  concerns: string[];
  questions: string[];
  objections: string[];
  promises: string[];
  timelines: string[];
  unresolvedIssues: string[];
}

export function createEmptyMemory(): ProspectMemoryState {
  return {
    previousStatements: [],
    goals: [],
    concerns: [],
    questions: [],
    objections: [],
    promises: [],
    timelines: [],
    unresolvedIssues: [],
  };
}

export interface StudioTranscriptTurn {
  id: string;
  sender: 'user' | 'prospect';
  text: string;
  timestampSec: number;
  emotion?: StudioEmotion;
}

export interface StudioTurnResponse {
  reply: string;
  emotion: StudioEmotion;
  trustScore: number;
  emotionNote: string;
  coachTip: string;
  memoryUpdate: Partial<ProspectMemoryState>;
  outcome: 'ongoing' | 'ended_positive' | 'ended_paused' | 'ended_by_prospect';
}

export interface StudioCallReview {
  summary: string;
  overallScore: number;
  strongestMoments: { timestamp: string; quote: string; note: string }[];
  missedDiscoveryQuestions: string[];
  weakResponses: { timestamp: string; quote: string; issue: string }[];
  listeningPerformance: string;
  objectionHandling: string;
  communicationFeedback: string;
  emotionalIntelligence: string;
  recommendedImprovements: string[];
  suggestedAlternatives: { original: string; better: string; why: string }[];
}

export interface StudioSavedSession {
  id: string;
  scenarioTitle: string;
  prospectName: string;
  personality: StudioPersonality;
  difficulty: StudioDifficulty;
  durationSec: number;
  overallScore: number;
  finalEmotion: StudioEmotion;
  createdAt: string;
  review: StudioCallReview;
}

export interface Phase4StudioProgress {
  sessions: StudioSavedSession[];
  lastUpdatedAt: string;
}

export function createEmptyPhase4Progress(): Phase4StudioProgress {
  return {
    sessions: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}

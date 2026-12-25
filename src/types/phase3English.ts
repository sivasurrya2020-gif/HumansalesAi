export type EnglishTrack = 'british' | 'american';

export type EnglishLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface TrackModule {
  id: string;
  order: number;
  title: string;
  summary: string;
  focusPoints: string[];
  examples: {
    phrase: string;
    note: string;
  }[];
  practiceTip: string;
}

export interface LevelCurriculum {
  level: EnglishLevel;
  title: string;
  cefr: string;
  summary: string;
  topics: string[];
  grammarFocus: string;
  speakingGoal: string;
  sampleLine: string;
}

export interface DailyDrillDef {
  id: string;
  kind:
    | 'daily_speaking'
    | 'listening'
    | 'pronunciation'
    | 'vocabulary'
    | 'grammar'
    | 'shadowing'
    | 'correction'
    | 'spontaneous'
    | 'weekly_assessment';
  title: string;
  estimatedMinutes: number;
  instruction: string;
  britishPrompt: string;
  americanPrompt: string;
  keyTargets: string[];
}

export interface ConversationScenarioDef {
  id: string;
  title: string;
  contextType:
    | 'Casual'
    | 'Professional'
    | 'Business Call'
    | 'Client Meeting'
    | 'Sales Discovery'
    | 'Appointment Setting'
    | 'Interview'
    | 'Negotiation';
  recommendedLevel: EnglishLevel;
  setting: string;
  goal: string;
  britishOpening: string;
  americanOpening: string;
  britishPartner: { name: string; role: string };
  americanPartner: { name: string; role: string };
}

export interface AccentComparisonItem {
  id: string;
  context: string;
  britishSentence: string;
  americanSentence: string;
  pronunciationDiff: string;
  vocabularyDiff: string;
  stressPattern: string;
}

export interface SpeechTurn {
  id: string;
  sender: 'user' | 'partner';
  text: string;
  timestamp: string;
  liveCoachTip?: string;
}

export interface ConversationReplyResult {
  reply: string;
  liveCoachTip?: string;
  suggestedNaturalPhrase?: string;
}

export interface SpeechCoachReview {
  overallScore: number;
  grammarScore: number;
  vocabularyScore: number;
  clarityScore: number;
  fluencyScore: number;
  naturalnessScore: number;
  listeningScore?: number;
  pronunciationGuidance: string;
  grammarFeedback: { original: string; improved: string; reason: string }[];
  vocabularySuggestions: { used: string; upgrade: string; why: string }[];
  fillerSummary: string;
  paceFeedback: string;
  strengths: string[];
  nextFocus: string;
  disclaimer: string;
}

export interface SentenceCorrectionResult {
  correctedSentence: string;
  naturalTrackVersion: string;
  grammarNotes: string[];
  vocabularyTip: string;
  explanation: string;
}

export interface Phase3SessionRecord {
  id: string;
  track: EnglishTrack;
  level: EnglishLevel;
  kind: 'conversation' | 'daily_drill' | 'weekly_assessment';
  title: string;
  overallScore: number;
  grammarScore: number;
  vocabularyScore: number;
  fluencyScore: number;
  clarityScore: number;
  listeningScore?: number;
  confidenceRating?: number; // 1-5 self-rated by user, never fabricated
  fillerCount: number;
  wpm: number | null;
  completedAt: string;
}

export interface Phase3EnglishProgress {
  selectedTrack: EnglishTrack;
  selectedLevel: EnglishLevel;
  completedBritishModules: string[];
  completedAmericanModules: string[];
  completedLevels: number[];
  completedDailyDrills: { drillId: string; track: EnglishTrack; completedAt: string }[];
  practicedComparisons: string[];
  vocabularyLearned: string[];
  sessionRecords: Phase3SessionRecord[];
  lastUpdatedAt: string;
}

export function createEmptyPhase3Progress(): Phase3EnglishProgress {
  return {
    selectedTrack: 'british',
    selectedLevel: 3,
    completedBritishModules: [],
    completedAmericanModules: [],
    completedLevels: [],
    completedDailyDrills: [],
    practicedComparisons: [],
    vocabularyLearned: [],
    sessionRecords: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}

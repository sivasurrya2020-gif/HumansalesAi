export type MasteryTier = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type QuestionCategoryId =
  | 'situation'
  | 'problem'
  | 'impact'
  | 'need_payoff'
  | 'clarification'
  | 'probing'
  | 'priority'
  | 'decision_making'
  | 'qualification'
  | 'next_step';

export interface DiscoveryPrincipleLesson {
  id: string;
  title: string;
  summary: string;
  points: string[];
  weakExample: string;
  strongExample: string;
  whyItWorks: string;
}

export interface EmotionalQuestionItem {
  question: string;
  whenToUse: string;
  whyItFeelsSafe: string;
}

export interface QuestionCategoryDef {
  id: QuestionCategoryId;
  label: string;
  purpose: string;
  weakExample: string;
  strongExamples: string[];
  tip: string;
}

export interface DiscoveryFrameworkDef {
  id: string;
  name: string;
  summary: string;
  bestFor: string;
  stages: {
    label: string;
    focus: string;
    exampleQuestion: string;
  }[];
  sampleExchange: { speaker: 'Rep' | 'Buyer'; text: string }[];
}

export interface QuestionBuilderPrompt {
  id: string;
  title: string;
  context: string;
  prospectStatement: string;
  recommendedCategory: QuestionCategoryId;
  focusHint: string;
}

export interface QuestionEvaluationResult {
  scores: {
    relevance: number;
    naturalness: number;
    clarity: number;
    openEndedQuality: number;
    emotionalIntelligence: number;
    listening: number;
    followUpQuality: number;
    pressureLevel: number; // 0 = zero pressure (ideal), 100 = heavy pressure
  };
  overallScore: number;
  strengths: string[];
  issues: string[];
  betterVersion: string;
  whyBetter: string;
}

export interface QuestionBuilderAttempt {
  promptId: string;
  userQuestion: string;
  overallScore: number;
  evaluatedAt: string;
}

export interface NegotiationLesson {
  id: string;
  order: number;
  tier: MasteryTier;
  title: string;
  summary: string;
  keyConcepts: string[];
  realExample: string;
  doThis: string[];
  avoidThis: string[];
}

export interface AdaptiveRoleplayScenario {
  id: string;
  kind: 'negotiation' | 'objection';
  objectionLabel?: string;
  title: string;
  tier: MasteryTier;
  industry: string;
  buyerName: string;
  buyerRole: string;
  motivationLabel: string;
  hiddenMotivation: string;
  context: string;
  listedPrice?: string;
  openingLine: string;
  goal: string;
  adaptRules: string;
  starterHints: string[];
}

export interface RoleplayTurn {
  id: string;
  sender: 'user' | 'buyer';
  text: string;
  timestamp: string;
}

export interface RoleplayReplyResult {
  reply: string;
  stance: string;
  trustScore: number;
  tensionScore: number;
  motivationCue: string;
  outcome: 'ongoing' | 'resolved' | 'stalled' | 'lost';
}

export interface PersuasionLesson {
  id: string;
  order: number;
  title: string;
  summary: string;
  ethicalPrinciple: string;
  howToApply: string[];
  redLineWarning: string;
  dialogueExample: { speaker: 'Rep' | 'Buyer'; text: string }[];
}

export interface PersuasionExercise {
  id: string;
  title: string;
  principleFocus: string;
  scenario: string;
  buyerStatement: string;
  ethicalGoal: string;
  avoidTrap: string;
}

export interface PersuasionEvaluationResult {
  overallScore: number;
  clarityScore: number;
  valueScore: number;
  ethicsScore: number;
  empathyScore: number;
  evidenceScore: number;
  ethicalFlags: string[];
  verdict: 'Ethical Pass' | 'Needs Refinement' | 'Manipulation Risk';
  feedback: string;
  strongerVersion: string;
  whyStronger: string;
}

export interface PersuasionAttempt {
  exerciseId: string;
  overallScore: number;
  verdict: PersuasionEvaluationResult['verdict'];
  evaluatedAt: string;
}

export interface Phase2ScoreDimensions {
  discovery: number;
  listening: number;
  questionQuality: number;
  emotionalIntelligence: number;
  negotiation: number;
  valueCommunication: number;
  ethicalPersuasion: number;
  professionalism: number;
}

export interface Phase2ConversationQuote {
  speaker: 'Rep' | 'Buyer';
  quote: string;
  note: string;
  impact: 'strength' | 'improve';
}

export interface Phase2Scorecard {
  overallScore: number;
  dimensions: Phase2ScoreDimensions;
  executiveSummary: string;
  ethicalFlags: string[];
  strengths: string[];
  improvements: string[];
  conversationExamples: Phase2ConversationQuote[];
  rewrites: {
    original: string;
    better: string;
    reason: string;
  }[];
  revealedMotivation: string;
}

export interface Phase2RoleplayRecord {
  id: string;
  scenarioId: string;
  kind: 'negotiation' | 'objection';
  title: string;
  overallScore: number;
  dimensions: Phase2ScoreDimensions;
  completedAt: string;
}

export interface Phase2MasteryProgress {
  completedDiscoveryLessons: string[];
  completedNegotiationLessons: string[];
  completedPersuasionLessons: string[];
  questionAttempts: QuestionBuilderAttempt[];
  persuasionAttempts: PersuasionAttempt[];
  roleplayRecords: Phase2RoleplayRecord[];
  lastUpdatedAt: string;
}

export function createEmptyPhase2Progress(): Phase2MasteryProgress {
  return {
    completedDiscoveryLessons: [],
    completedNegotiationLessons: [],
    completedPersuasionLessons: [],
    questionAttempts: [],
    persuasionAttempts: [],
    roleplayRecords: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}

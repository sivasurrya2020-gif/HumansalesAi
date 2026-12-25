export type AcademyTier = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export interface LessonDialogueTurn {
  speaker: 'Rep' | 'Buyer';
  text: string;
  note?: string;
}

export interface LessonQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonResource {
  title: string;
  author: string;
  note: string;
}

export interface PsychologyLesson {
  id: string;
  order: number;
  tier: AcademyTier;
  title: string;
  summary: string;
  estimatedMinutes: number;
  skillFocus: string;
  detailedExplanation: string[];
  simpleExplanation: string;
  businessExample: string;
  conversationExample: LessonDialogueTurn[];
  practicalExercise: {
    title: string;
    prompt: string;
    guidance: string;
  };
  roleplayBrief: {
    buyerTypeId: string;
    scenario: string;
    objective: string;
    openingLine: string;
  };
  quiz: LessonQuizQuestion[];
  assessmentCriteria: string[];
  commonMistakes: string[];
  resources: LessonResource[];
}

export interface BehaviourModule {
  id: string;
  title: string;
  summary: string;
  corePrinciple: string;
  observableSignals: string[];
  trySaying: string[];
  avoidSaying: string[];
  practicePrompt: string;
}

export interface BehaviourScenarioOption {
  id: string;
  label: string;
  repLine: string;
  quality: 'strong' | 'mixed' | 'friction';
  buyerReaction: string;
  possibleInterpretation: string;
  alternativeExplanation: string;
  coachingNote: string;
  score: number;
}

export interface BehaviourScenario {
  id: string;
  title: string;
  personality: string;
  context: string;
  skillFocus: string;
  buyerOpening: string;
  neutralObservation: string;
  options: BehaviourScenarioOption[];
}

export type PatternCategory =
  | 'Repeated objections'
  | 'Unanswered questions'
  | 'Changes in engagement'
  | 'Unclear buying motivations'
  | 'Contradictory statements'
  | 'Budget concerns'
  | 'Timeline concerns'
  | 'Trust concerns'
  | 'Repeated delays'
  | 'Unresolved problems'
  | 'Missed discovery opportunities';

export interface PatternFinding {
  id: string;
  category: PatternCategory;
  evidence: {
    turn: number;
    speaker: 'Rep' | 'Buyer';
    quote: string;
  }[];
  possibleInterpretation: string;
  alternativeExplanation: string;
  recommendedQuestion: string;
  signalStrength: 'Observed' | 'Recurring';
}

export interface LessonProgressRecord {
  lessonId: string;
  completed: boolean;
  completedAt?: string;
  quizScore?: number;
  quizAttempts: number;
  quizHistory: { score: number; attemptedAt: string }[];
  exerciseResponse?: string;
  exerciseSavedAt?: string;
  assessmentChecks: number[];
  roleplayLaunchedCount: number;
  lastAccessedAt: string;
}

export interface BehaviourPracticeRecord {
  scenarioId: string;
  optionId: string;
  score: number;
  completedAt: string;
}

export interface PsychologyAcademyProgress {
  lessons: Record<string, LessonProgressRecord>;
  behaviourPractices: BehaviourPracticeRecord[];
  patternAnalysesRun: number;
  lastUpdatedAt: string;
}

export function createEmptyAcademyProgress(): PsychologyAcademyProgress {
  return {
    lessons: {},
    behaviourPractices: [],
    patternAnalysesRun: 0,
    lastUpdatedAt: new Date().toISOString(),
  };
}

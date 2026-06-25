export type ChallengeDomain =
  | "everyday"
  | "social"
  | "design"
  | "expression"
  | "explanation"
  | "connection"
  | "metacognition";

export type ChallengePattern =
  | "make"
  | "fit"
  | "reframe"
  | "combine"
  | "choose"
  | "explain"
  | "connect"
  | "hold";

export type AdaptationAction = "keep" | "change" | "combine" | "new";
export type ChallengeStage =
  | "intro"
  | "ideate"
  | "choose"
  | "twist-cover"
  | "adapt"
  | "reflect"
  | "complete";
export type IdeaIndex = 0 | 1 | 2;
export type ChoiceSource = "user" | "ai";
export type AiImpactValue = 1 | 2 | 3 | 4;

export interface IdLabel {
  id: string;
  label: string;
  helper?: string;
}

export interface Challenge {
  id: string;
  sequence: number;
  seasonId: string;
  status: "draft" | "pilot" | "launch" | "retired";
  onboarding: boolean;
  title: string;
  hook: string;
  domain: ChallengeDomain;
  pattern: ChallengePattern;
  difficulty: 1 | 2 | 3;
  estimatedSeconds: number;
  constraints: string[];
  prompt: {
    setup: string;
    question: string;
  };
  ideaCount: 3;
  maxCharactersPerIdea: number;
  ideaPlaceholder: string;
  ideaGuidance: string;
  nudges: { id: string; text: string }[];
  choicePrompt: string;
  reasonOptions: IdLabel[];
  twist: { eyebrow: string; text: string };
  adaptationPrompt: string;
  adaptationOptions: IdLabel[];
  finalPrompt: string;
  reflection: {
    prompt: string;
    options: IdLabel[];
  };
  completion: {
    headline: string;
    line: string;
  };
  editorial?: unknown;
}

export interface ChallengeLibrary {
  schemaVersion: string;
  product: "THREE";
  season: {
    id: string;
    title: string;
    description: string;
    challengeCount: number;
    recommendedCadence: string;
  };
  challenges: Challenge[];
}

export interface ChallengeResponse {
  id: string;
  challengeId: string;
  mode: "canonical" | "practice";
  localDateKey: string;
  startedAt: string;
  completedAt?: string;
  stage: ChallengeStage;
  ideas: [string, string, string];
  nudgesViewed: string[];
  selectedIdeaIndex?: IdeaIndex;
  selectedIdeaSource?: ChoiceSource;
  selectedIdeaText?: string;
  choiceReasonId?: string;
  twistRevealedAt?: string;
  adaptationAction?: AdaptationAction;
  changeSourceIndex?: IdeaIndex;
  combinationSourceIndexes?: IdeaIndex[];
  finalPath?: string;
  reflectionId?: string;
  elapsedMs?: number;
  adaptationDrafts?: Partial<Record<AdaptationAction, string>>;
}

export interface ProgressState {
  nextSequence: number;
  currentStreak: number;
  bestStreak: number;
  streakSaves: number;
  totalCanonicalCompletions: number;
  scenarioResetKeys: string[];
  lastCanonicalDateKey?: string;
}

export interface AppSettings {
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  reminderPermissionAsked: boolean;
  purposeIntroDismissed: boolean;
  aiIdeaImpact?: AiImpactValue;
  aiDecisionImpact?: AiImpactValue;
  analyticsEnabled: boolean;
  developerMode: boolean;
}

export interface AppEnvelope {
  schemaVersion: 1;
  installId: string;
  createdAt: string;
  settings: AppSettings;
  progress: ProgressState;
  responses: ChallengeResponse[];
  activeDraftId?: string;
}

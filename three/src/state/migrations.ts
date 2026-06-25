import { areThreeIdeasValid } from "@/utils/text";
import { isValidAdaptation } from "@/domain/adaptation";
import type {
  AdaptationAction,
  AiImpactValue,
  AppEnvelope,
  ChallengeResponse,
  ChallengeStage
} from "@/domain/types";
import { createInitialEnvelope, defaultProgress, defaultSettings, STORAGE_SCHEMA_VERSION } from "./initialState";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function boundedInteger(value: unknown, fallback: number, min: number, max = Number.MAX_SAFE_INTEGER): number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function aiImpactValue(value: unknown): AiImpactValue | undefined {
  return value === 1 || value === 2 || value === 3 || value === 4 ? value : undefined;
}

function migrateSettings(value: unknown): AppEnvelope["settings"] {
  const source = isObject(value) ? value : {};
  const settings: AppEnvelope["settings"] = {
    hapticsEnabled: bool(source.hapticsEnabled, defaultSettings.hapticsEnabled),
    reducedMotion: bool(source.reducedMotion, defaultSettings.reducedMotion),
    reminderEnabled: bool(source.reminderEnabled, defaultSettings.reminderEnabled),
    reminderHour: boundedInteger(source.reminderHour, defaultSettings.reminderHour, 0, 23),
    reminderMinute: boundedInteger(source.reminderMinute, defaultSettings.reminderMinute, 0, 59),
    reminderPermissionAsked: bool(source.reminderPermissionAsked, defaultSettings.reminderPermissionAsked),
    purposeIntroDismissed: bool(source.purposeIntroDismissed, defaultSettings.purposeIntroDismissed),
    analyticsEnabled: bool(source.analyticsEnabled, defaultSettings.analyticsEnabled),
    developerMode: bool(source.developerMode, defaultSettings.developerMode)
  };
  const aiIdeaImpact = aiImpactValue(source.aiIdeaImpact);
  const aiDecisionImpact = aiImpactValue(source.aiDecisionImpact);
  if (aiIdeaImpact !== undefined) settings.aiIdeaImpact = aiIdeaImpact;
  if (aiDecisionImpact !== undefined) settings.aiDecisionImpact = aiDecisionImpact;
  return settings;
}

function migrateProgress(value: unknown): AppEnvelope["progress"] {
  const source = isObject(value) ? value : {};
  const progress: AppEnvelope["progress"] = {
    nextSequence: boundedInteger(source.nextSequence, defaultProgress.nextSequence, 1),
    currentStreak: boundedInteger(source.currentStreak, defaultProgress.currentStreak, 0),
    bestStreak: boundedInteger(source.bestStreak, defaultProgress.bestStreak, 0),
    streakSaves: boundedInteger(source.streakSaves, defaultProgress.streakSaves, 0),
    totalCanonicalCompletions: boundedInteger(
      source.totalCanonicalCompletions,
      defaultProgress.totalCanonicalCompletions,
      0
    ),
    scenarioResetKeys: stringArray(source.scenarioResetKeys)
  };
  if (typeof source.lastCanonicalDateKey === "string") {
    progress.lastCanonicalDateKey = source.lastCanonicalDateKey;
  }
  return progress;
}

function coerceIdeas(value: unknown): [string, string, string] {
  if (!Array.isArray(value)) return ["", "", ""];
  return [
    typeof value[0] === "string" ? value[0] : "",
    typeof value[1] === "string" ? value[1] : "",
    typeof value[2] === "string" ? value[2] : ""
  ];
}

function nearestValidStage(response: ChallengeResponse): ChallengeStage {
  if (response.stage === "intro" || response.stage === "ideate") return response.stage;
  if (!areThreeIdeasValid(response.ideas)) return "ideate";
  if (response.stage === "choose") return "choose";
  if (response.selectedIdeaIndex === undefined || !response.choiceReasonId) return "choose";
  if (response.stage === "twist-cover") return "twist-cover";
  if (!response.twistRevealedAt) return "twist-cover";
  if (response.stage === "adapt") return "adapt";
  if (!isValidAdaptation(response)) return "adapt";
  if (response.stage === "reflect") return "reflect";
  if (!response.completedAt) return "reflect";
  return "complete";
}

function migrateResponse(value: unknown): ChallengeResponse | undefined {
  if (!isObject(value)) return undefined;
  if (typeof value.id !== "string" || typeof value.challengeId !== "string") return undefined;

  const stage = typeof value.stage === "string" ? value.stage : "intro";
  const allowedStages = new Set(["intro", "ideate", "choose", "twist-cover", "adapt", "reflect", "complete"]);
  const response: ChallengeResponse = {
    id: value.id,
    challengeId: value.challengeId,
    mode: value.mode === "practice" ? "practice" : "canonical",
    localDateKey: typeof value.localDateKey === "string" ? value.localDateKey : "",
    startedAt: typeof value.startedAt === "string" ? value.startedAt : new Date().toISOString(),
    stage: allowedStages.has(stage) ? (stage as ChallengeResponse["stage"]) : "intro",
    ideas: coerceIdeas(value.ideas),
    nudgesViewed: stringArray(value.nudgesViewed)
  };

  if (typeof value.completedAt === "string") response.completedAt = value.completedAt;
  if ([0, 1, 2].includes(value.selectedIdeaIndex as number)) {
    response.selectedIdeaIndex = value.selectedIdeaIndex as 0 | 1 | 2;
  }
  if (value.selectedIdeaSource === "ai" || value.selectedIdeaSource === "user") {
    response.selectedIdeaSource = value.selectedIdeaSource;
  }
  if (typeof value.selectedIdeaText === "string") response.selectedIdeaText = value.selectedIdeaText;
  if (typeof value.choiceReasonId === "string") response.choiceReasonId = value.choiceReasonId;
  if (typeof value.twistRevealedAt === "string") response.twistRevealedAt = value.twistRevealedAt;
  if (["keep", "change", "combine", "new"].includes(value.adaptationAction as string)) {
    response.adaptationAction = value.adaptationAction as AdaptationAction;
  }
  if ([0, 1, 2].includes(value.changeSourceIndex as number)) {
    response.changeSourceIndex = value.changeSourceIndex as 0 | 1 | 2;
  }
  if (Array.isArray(value.combinationSourceIndexes)) {
    const selection = [...new Set(value.combinationSourceIndexes)]
      .filter((item): item is 0 | 1 | 2 => item === 0 || item === 1 || item === 2)
      .sort((a, b) => a - b)
      .slice(0, 2) as (0 | 1 | 2)[];
    if (selection.length > 0) {
      response.combinationSourceIndexes = selection;
    }
  }
  if (typeof value.finalPath === "string") response.finalPath = value.finalPath;
  if (typeof value.reflectionId === "string") response.reflectionId = value.reflectionId;
  if (typeof value.elapsedMs === "number") response.elapsedMs = value.elapsedMs;
  if (isObject(value.adaptationDrafts)) {
    response.adaptationDrafts = Object.fromEntries(
      Object.entries(value.adaptationDrafts).filter(([, item]) => typeof item === "string")
    ) as Partial<Record<AdaptationAction, string>>;
  }

  response.stage = nearestValidStage(response);
  return response;
}

export function migrateEnvelope(value: unknown): AppEnvelope {
  if (!isObject(value)) return createInitialEnvelope();

  const responses = Array.isArray(value.responses)
    ? value.responses.map(migrateResponse).filter((response): response is ChallengeResponse => Boolean(response))
    : [];

  const activeDraftId = typeof value.activeDraftId === "string" ? value.activeDraftId : undefined;
  const activeExists = activeDraftId
    ? responses.some((response) => response.id === activeDraftId && response.stage !== "complete")
    : false;

  const envelope: AppEnvelope = {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    installId: typeof value.installId === "string" ? value.installId : createInitialEnvelope().installId,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : new Date().toISOString(),
    settings: migrateSettings(value.settings),
    progress: migrateProgress(value.progress),
    responses
  };

  if (activeDraftId && activeExists) {
    envelope.activeDraftId = activeDraftId;
  }

  return envelope;
}

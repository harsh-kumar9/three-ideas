import { isValidAdaptation, sortedUniqueIdeaSelection } from "@/domain/adaptation";
import { getSelectedPathText, selectedPathIsUserIdea } from "@/domain/choices";
import { getScenarioResetKey } from "@/domain/scenarioReset";
import { completeCanonicalDate } from "@/domain/streak";
import type {
  AdaptationAction,
  AppEnvelope,
  AppSettings,
  ChoiceSource,
  ChallengeResponse,
  IdeaIndex
} from "@/domain/types";
import { createInitialEnvelope } from "@/state/initialState";
import { areThreeIdeasValid, sanitizeSingleLine, trimStoredText } from "@/utils/text";
import { createId } from "@/utils/ids";

export type AppAction =
  | { type: "LOAD_ENVELOPE"; envelope: AppEnvelope }
  | {
      type: "START_CHALLENGE";
      challengeId: string;
      mode: "canonical" | "practice";
      dateKey: string;
      now: string;
    }
  | { type: "ADVANCE_TO_IDEATE"; responseId: string }
  | { type: "SET_IDEA"; responseId: string; index: IdeaIndex; value: string; maxLength: number }
  | { type: "USE_NUDGE"; responseId: string; nudgeId: string }
  | { type: "CONTINUE_IDEAS"; responseId: string }
  | { type: "SELECT_IDEA"; responseId: string; index: IdeaIndex; source?: ChoiceSource; value?: string }
  | { type: "SELECT_REASON"; responseId: string; reasonId: string }
  | { type: "LOCK_CHOICE"; responseId: string }
  | { type: "REVEAL_TWIST"; responseId: string; now: string }
  | { type: "SELECT_ADAPTATION"; responseId: string; action: AdaptationAction }
  | { type: "SET_CHANGE_SOURCE"; responseId: string; index: IdeaIndex }
  | { type: "SET_COMBINATION_SOURCES"; responseId: string; indexes: IdeaIndex[] }
  | { type: "SET_FINAL_PATH"; responseId: string; value: string; maxLength: number }
  | { type: "CONTINUE_ADAPT"; responseId: string }
  | {
      type: "SELECT_REFLECTION";
      responseId: string;
      reflectionId: string;
      dateKey: string;
      now: string;
      challengeSequence: number;
    }
  | {
      type: "SKIP_REFLECTION";
      responseId: string;
      dateKey: string;
      now: string;
      challengeSequence: number;
    }
  | { type: "DONE_RESPONSE"; responseId: string }
  | { type: "UPDATE_SETTINGS"; settings: Partial<AppSettings> }
  | { type: "RESET_ALL_DATA"; now: string }
  | { type: "RESET_DRAFT_ONCE"; responseId: string; now: string }
  | { type: "DELETE_DRAFT"; responseId: string };

function updateResponse(
  envelope: AppEnvelope,
  responseId: string,
  updater: (response: ChallengeResponse) => ChallengeResponse
): AppEnvelope {
  return {
    ...envelope,
    responses: envelope.responses.map((response) => (response.id === responseId ? updater(response) : response))
  };
}

function getActionDraft(response: ChallengeResponse, action: AdaptationAction): string | undefined {
  return response.adaptationDrafts?.[action];
}

function withActionDraft(response: ChallengeResponse, action: AdaptationAction, value: string): ChallengeResponse {
  return {
    ...response,
    adaptationDrafts: {
      ...response.adaptationDrafts,
      [action]: value
    }
  };
}

function defaultFinalPathForAction(response: ChallengeResponse, action: AdaptationAction): string {
  const existing = getActionDraft(response, action);
  if (existing !== undefined) return existing;

  if (action === "keep" && response.selectedIdeaIndex !== undefined) {
    return getSelectedPathText(response);
  }

  if (action === "change" && response.changeSourceIndex !== undefined) {
    return response.ideas[response.changeSourceIndex];
  }

  return "";
}

function createFreshResponse(
  challengeId: string,
  mode: "canonical" | "practice",
  dateKey: string,
  now: string
): ChallengeResponse {
  return {
    id: createId(mode === "practice" ? "practice" : "response"),
    challengeId,
    mode,
    localDateKey: dateKey,
    startedAt: now,
    stage: "intro",
    ideas: ["", "", ""],
    nudgesViewed: []
  };
}

function completeResponse(
  envelope: AppEnvelope,
  responseId: string,
  dateKey: string,
  now: string,
  challengeSequence: number,
  reflectionId?: string
): AppEnvelope {
  return updateResponse(envelope, responseId, (response) => {
    if (response.stage === "complete" || !isValidAdaptation(response)) return response;

    const completed: ChallengeResponse = {
      ...response,
      stage: "complete",
      localDateKey: dateKey,
      completedAt: now,
      finalPath: trimStoredText(response.finalPath ?? ""),
      elapsedMs: Math.max(0, new Date(now).getTime() - new Date(response.startedAt).getTime())
    };

    if (reflectionId) {
      completed.reflectionId = reflectionId;
    }

    return completed;
  });
}

function updateProgressAfterCompletion(
  envelope: AppEnvelope,
  responseId: string,
  dateKey: string,
  challengeSequence: number
): AppEnvelope {
  const response = envelope.responses.find((item) => item.id === responseId);
  if (!response || response.mode !== "canonical" || response.stage !== "complete") return envelope;

  const duplicateCanonicalDate = envelope.responses.some(
    (item) =>
      item.id !== responseId &&
      item.mode === "canonical" &&
      item.stage === "complete" &&
      item.localDateKey === dateKey
  );
  if (duplicateCanonicalDate) {
    return updateResponse(envelope, responseId, (item) => ({ ...item, mode: "practice" }));
  }

  const { progress } = completeCanonicalDate(envelope.progress, dateKey);
  return {
    ...envelope,
    progress: {
      ...progress,
      nextSequence: Math.max(progress.nextSequence, progress.totalCanonicalCompletions + 1)
    }
  };
}

export function appReducer(envelope: AppEnvelope, action: AppAction): AppEnvelope {
  switch (action.type) {
    case "LOAD_ENVELOPE":
      return action.envelope;

    case "START_CHALLENGE": {
      const completedCanonicalDate =
        action.mode === "canonical" &&
        envelope.responses.some(
          (response) =>
            response.challengeId === action.challengeId &&
            response.mode === "canonical" &&
            response.stage === "complete" &&
            response.localDateKey === action.dateKey
        );
      if (completedCanonicalDate) {
        return envelope;
      }

      const active = envelope.responses.find(
        (response) =>
          response.challengeId === action.challengeId &&
          response.mode === action.mode &&
          response.stage !== "complete"
      );
      if (active) {
        return { ...envelope, activeDraftId: active.id };
      }

      const response = createFreshResponse(action.challengeId, action.mode, action.dateKey, action.now);

      return {
        ...envelope,
        activeDraftId: response.id,
        responses: [...envelope.responses, response]
      };
    }

    case "ADVANCE_TO_IDEATE":
      return updateResponse(envelope, action.responseId, (response) =>
        response.stage === "intro" ? { ...response, stage: "ideate" } : response
      );

    case "SET_IDEA":
      return updateResponse(envelope, action.responseId, (response) => {
        if (!["ideate", "choose"].includes(response.stage)) return response;
        const ideas: [string, string, string] = [...response.ideas];
        ideas[action.index] = sanitizeSingleLine(action.value, action.maxLength);
        return { ...response, ideas };
      });

    case "USE_NUDGE":
      return updateResponse(envelope, action.responseId, (response) => ({
        ...response,
        nudgesViewed: response.nudgesViewed.includes(action.nudgeId)
          ? response.nudgesViewed
          : [...response.nudgesViewed, action.nudgeId]
      }));

    case "CONTINUE_IDEAS":
      return updateResponse(envelope, action.responseId, (response) => {
        if (response.stage !== "ideate" || !areThreeIdeasValid(response.ideas)) return response;
        return {
          ...response,
          stage: "choose",
          ideas: response.ideas.map(trimStoredText) as [string, string, string]
        };
      });

    case "SELECT_IDEA":
      return updateResponse(envelope, action.responseId, (response) => {
        if (response.stage !== "choose") return response;
        const source = action.source ?? "user";
        if (response.selectedIdeaIndex === action.index && (response.selectedIdeaSource ?? "user") === source) {
          const next = { ...response };
          delete next.selectedIdeaIndex;
          delete next.selectedIdeaSource;
          delete next.selectedIdeaText;
          delete next.choiceReasonId;
          return next;
        }
        return {
          ...response,
          selectedIdeaIndex: action.index,
          selectedIdeaSource: source,
          selectedIdeaText: action.value ?? response.ideas[action.index]
        };
      });

    case "SELECT_REASON":
      return updateResponse(envelope, action.responseId, (response) =>
        response.stage === "choose" ? { ...response, choiceReasonId: action.reasonId } : response
      );

    case "LOCK_CHOICE":
      return updateResponse(envelope, action.responseId, (response) => {
        if (response.stage !== "choose" || response.selectedIdeaIndex === undefined || !response.choiceReasonId) {
          return response;
        }
        return { ...response, stage: "twist-cover" };
      });

    case "REVEAL_TWIST":
      return updateResponse(envelope, action.responseId, (response) =>
        response.stage === "twist-cover"
          ? { ...response, stage: "adapt", twistRevealedAt: action.now }
          : response
      );

    case "SELECT_ADAPTATION":
      return updateResponse(envelope, action.responseId, (response) => {
        if (response.stage !== "adapt") return response;
        const finalPath = defaultFinalPathForAction(response, action.action);
        return withActionDraft(
          {
            ...response,
            adaptationAction: action.action,
            finalPath
          },
          action.action,
          finalPath
        );
      });

    case "SET_CHANGE_SOURCE":
      return updateResponse(envelope, action.responseId, (response) => {
        if (
          response.stage !== "adapt" ||
          (selectedPathIsUserIdea(response) && response.selectedIdeaIndex === action.index)
        ) {
          return response;
        }
        const next: ChallengeResponse = {
          ...response,
          adaptationAction: "change",
          changeSourceIndex: action.index
        };
        const draft = getActionDraft(next, "change");
        const finalPath = draft && draft.length > 0 ? draft : next.ideas[action.index];
        return withActionDraft({ ...next, finalPath }, "change", finalPath);
      });

    case "SET_COMBINATION_SOURCES":
      return updateResponse(envelope, action.responseId, (response) => {
        if (response.stage !== "adapt") return response;
        const selection = sortedUniqueIdeaSelection(action.indexes);
        if (selection.length === 0) {
          const next = {
            ...response,
            adaptationAction: "combine" as const,
            finalPath: getActionDraft(response, "combine") ?? ""
          };
          delete next.combinationSourceIndexes;
          return next;
        }
        return {
          ...response,
          adaptationAction: "combine",
          combinationSourceIndexes: selection,
          finalPath: getActionDraft(response, "combine") ?? ""
        };
      });

    case "SET_FINAL_PATH":
      return updateResponse(envelope, action.responseId, (response) => {
        if (response.stage !== "adapt" || !response.adaptationAction) return response;
        const finalPath = sanitizeSingleLine(action.value, action.maxLength);
        return withActionDraft({ ...response, finalPath }, response.adaptationAction, finalPath);
      });

    case "CONTINUE_ADAPT":
      return updateResponse(envelope, action.responseId, (response) =>
        response.stage === "adapt" && isValidAdaptation(response)
          ? { ...response, stage: "reflect", finalPath: trimStoredText(response.finalPath ?? "") }
          : response
      );

    case "SELECT_REFLECTION": {
      const completed = completeResponse(
        envelope,
        action.responseId,
        action.dateKey,
        action.now,
        action.challengeSequence,
        action.reflectionId
      );
      return updateProgressAfterCompletion(completed, action.responseId, action.dateKey, action.challengeSequence);
    }

    case "SKIP_REFLECTION": {
      const completed = completeResponse(
        envelope,
        action.responseId,
        action.dateKey,
        action.now,
        action.challengeSequence
      );
      return updateProgressAfterCompletion(completed, action.responseId, action.dateKey, action.challengeSequence);
    }

    case "DONE_RESPONSE": {
      if (envelope.activeDraftId !== action.responseId) return envelope;
      const next = { ...envelope };
      delete next.activeDraftId;
      return next;
    }

    case "UPDATE_SETTINGS":
      return { ...envelope, settings: { ...envelope.settings, ...action.settings } };

    case "RESET_ALL_DATA":
      return createInitialEnvelope(new Date(action.now));

    case "RESET_DRAFT_ONCE": {
      const response = envelope.responses.find((item) => item.id === action.responseId && item.stage !== "complete");
      if (!response) return envelope;

      const resetKey = getScenarioResetKey(response);
      if (envelope.progress.scenarioResetKeys.includes(resetKey)) return envelope;

      const fresh = createFreshResponse(response.challengeId, response.mode, response.localDateKey, action.now);
      return {
        ...envelope,
        activeDraftId: fresh.id,
        progress: {
          ...envelope.progress,
          scenarioResetKeys: [...envelope.progress.scenarioResetKeys, resetKey]
        },
        responses: envelope.responses.map((item) => (item.id === action.responseId ? fresh : item))
      };
    }

    case "DELETE_DRAFT": {
      const next = {
        ...envelope,
        responses: envelope.responses.filter((response) => response.id !== action.responseId)
      };
      if (next.activeDraftId === action.responseId) {
        delete next.activeDraftId;
      }
      return next;
    }

    default:
      return envelope;
  }
}

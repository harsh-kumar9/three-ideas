import type { ChallengeResponse } from "./types";

export function getScenarioResetKey(response: Pick<ChallengeResponse, "mode" | "localDateKey" | "challengeId">): string {
  return `${response.mode}:${response.localDateKey}:${response.challengeId}`;
}

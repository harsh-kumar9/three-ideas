import type { Challenge, ChallengeResponse, ProgressState } from "./types";
import { orderChallengesForInstall } from "./challengeOrder";

export type DailyAvailability =
  | { kind: "available"; challenge: Challenge }
  | { kind: "today-complete"; response: ChallengeResponse; nextDateLabel: "tomorrow" }
  | { kind: "season-complete" }
  | { kind: "content-missing"; sequence: number };

export function canonicalCompletedResponses(responses: ChallengeResponse[]): ChallengeResponse[] {
  return responses.filter((response) => response.mode === "canonical" && response.stage === "complete");
}

export function getDailyAvailability(
  challenges: Challenge[],
  progress: ProgressState,
  responses: ChallengeResponse[],
  todayKey: string,
  installId?: string
): DailyAvailability {
  const completedToday = canonicalCompletedResponses(responses)
    .filter((response) => response.localDateKey === todayKey)
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))[0];

  if (completedToday) {
    return { kind: "today-complete", response: completedToday, nextDateLabel: "tomorrow" };
  }

  const completed = canonicalCompletedResponses(responses);
  const targetSequence = completed.length === 0 ? 1 : progress.nextSequence;
  const orderedChallenges = orderChallengesForInstall(challenges, installId);
  const challenge = orderedChallenges[targetSequence - 1];

  if (!challenge && targetSequence > orderedChallenges.length) {
    return { kind: "season-complete" };
  }

  if (!challenge) {
    return { kind: "content-missing", sequence: targetSequence };
  }

  return { kind: "available", challenge };
}

import type { AdaptationAction, ChallengeResponse } from "./types";

export interface InsightCounts {
  challengesCompleted: number;
  initialPathsWritten: number;
  holds: number;
  changes: number;
  combinations: number;
  newPaths: number;
  nudgesUsed: number;
  mostFrequentReasonId?: string;
}

export function getInsightCounts(responses: ChallengeResponse[]): InsightCounts {
  const canonical = responses.filter((response) => response.mode === "canonical" && response.stage === "complete");
  const actionCounts: Record<AdaptationAction, number> = {
    keep: 0,
    change: 0,
    combine: 0,
    new: 0
  };
  const reasonCounts = new Map<string, number>();
  let nudgesUsed = 0;

  for (const response of canonical) {
    if (response.adaptationAction) {
      actionCounts[response.adaptationAction] += 1;
    }
    if (response.choiceReasonId) {
      reasonCounts.set(response.choiceReasonId, (reasonCounts.get(response.choiceReasonId) ?? 0) + 1);
    }
    nudgesUsed += response.nudgesViewed.length;
  }

  const mostFrequentReasonId = [...reasonCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

  return {
    challengesCompleted: canonical.length,
    initialPathsWritten: canonical.length * 3,
    holds: actionCounts.keep,
    changes: actionCounts.change,
    combinations: actionCounts.combine,
    newPaths: actionCounts.new,
    nudgesUsed,
    ...(mostFrequentReasonId ? { mostFrequentReasonId } : {})
  };
}

import type { ChallengeResponse } from "./types";

export function getSelectedPathText(response: ChallengeResponse): string {
  if (response.selectedIdeaText) return response.selectedIdeaText;
  return response.selectedIdeaIndex !== undefined ? response.ideas[response.selectedIdeaIndex] : "";
}

export function selectedPathIsUserIdea(response: ChallengeResponse): boolean {
  return response.selectedIdeaSource !== "ai";
}

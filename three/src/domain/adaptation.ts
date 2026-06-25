import { trimStoredText } from "@/utils/text";
import type { ChallengeResponse, IdeaIndex } from "./types";
import { selectedPathIsUserIdea } from "./choices";

export function isValidAdaptation(response: ChallengeResponse): boolean {
  const finalPath = trimStoredText(response.finalPath ?? "");
  if (!response.adaptationAction || finalPath.length === 0) return false;

  if (response.adaptationAction === "keep") {
    return response.selectedIdeaIndex !== undefined;
  }

  if (response.adaptationAction === "change") {
    return (
      response.changeSourceIndex !== undefined &&
      (!selectedPathIsUserIdea(response) || response.changeSourceIndex !== response.selectedIdeaIndex)
    );
  }

  if (response.adaptationAction === "combine") {
    const sources = response.combinationSourceIndexes;
    return Boolean(sources && sources.length === 2 && sources[0] !== sources[1]);
  }

  return response.adaptationAction === "new";
}

export function sortedIdeaPair(indexes: IdeaIndex[]): [IdeaIndex, IdeaIndex] | undefined {
  const unique = [...new Set(indexes)].sort((a, b) => a - b) as IdeaIndex[];
  if (unique.length !== 2) return undefined;
  return [unique[0] as IdeaIndex, unique[1] as IdeaIndex];
}

export function sortedUniqueIdeaSelection(indexes: IdeaIndex[]): IdeaIndex[] {
  return [...new Set(indexes)].sort((a, b) => a - b).slice(0, 2) as IdeaIndex[];
}

import type { Challenge } from "./types";

export interface ChallengeStoryBrief {
  situation: string;
  decision: string;
  boundaries: string;
}

export function getChallengeStoryBrief(challenge: Challenge): ChallengeStoryBrief {
  return {
    situation: challenge.prompt.setup,
    decision: challenge.prompt.question,
    boundaries: `Keep the round grounded in ${formatList(challenge.constraints)}.`
  };
}

function formatList(items: string[]): string {
  if (items.length === 0) return "the scenario boundaries";
  const [first, second] = items;
  const last = items[items.length - 1];
  if (items.length === 1) return first ?? "the scenario boundaries";
  if (items.length === 2) return `${first ?? "one boundary"} and ${second ?? "another boundary"}`;
  return `${items.slice(0, -1).join(", ")}, and ${last ?? "one final boundary"}`;
}

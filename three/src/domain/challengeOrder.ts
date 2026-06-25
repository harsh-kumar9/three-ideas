import type { Challenge } from "./types";

export function orderChallengesForInstall(challenges: Challenge[], installId?: string): Challenge[] {
  const sorted = [...challenges].sort((a, b) => a.sequence - b.sequence);
  if (!installId) return sorted;

  const onboarding = sorted.filter((challenge) => challenge.onboarding);
  const rest = sorted.filter((challenge) => !challenge.onboarding);
  return [...onboarding, ...seededShuffle(rest, installId)];
}

function seededShuffle<T>(items: T[], seedText: string): T[] {
  const shuffled = [...items];
  let seed = hashSeed(seedText);

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    seed = nextSeed(seed);
    const swapIndex = seed % (index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex] as T, shuffled[index] as T];
  }

  return shuffled;
}

function hashSeed(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function nextSeed(seed: number): number {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0;
}

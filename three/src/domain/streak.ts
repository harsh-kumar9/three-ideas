import { diffDateKeys } from "@/utils/dates";
import type { ProgressState } from "./types";

const MAX_STREAK_SAVES = 2;

export interface StreakResult {
  progress: ProgressState;
  consumedSave: boolean;
  earnedSave: boolean;
}

export function completeCanonicalDate(previous: ProgressState, completionDateKey: string): StreakResult {
  if (previous.lastCanonicalDateKey === completionDateKey) {
    return { progress: previous, consumedSave: false, earnedSave: false };
  }

  let consumedSave = false;
  let streakSaves = previous.streakSaves;
  let currentStreak = 1;

  if (previous.lastCanonicalDateKey) {
    const gap = diffDateKeys(previous.lastCanonicalDateKey, completionDateKey);
    if (gap === 1) {
      currentStreak = previous.currentStreak + 1;
    } else if (gap === 2 && streakSaves > 0) {
      currentStreak = previous.currentStreak + 1;
      streakSaves -= 1;
      consumedSave = true;
    }
  }

  const totalCanonicalCompletions = previous.totalCanonicalCompletions + 1;
  const earnedSave = totalCanonicalCompletions % 7 === 0 && streakSaves < MAX_STREAK_SAVES;
  if (earnedSave) {
    streakSaves += 1;
  }

  const progress: ProgressState = {
    ...previous,
    currentStreak,
    bestStreak: Math.max(previous.bestStreak, currentStreak),
    streakSaves,
    totalCanonicalCompletions,
    lastCanonicalDateKey: completionDateKey
  };

  return { progress, consumedSave, earnedSave };
}

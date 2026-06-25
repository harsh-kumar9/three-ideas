import { createId } from "@/utils/ids";
import type { AppEnvelope, AppSettings, ProgressState } from "@/domain/types";

export const STORAGE_SCHEMA_VERSION = 1;

export const defaultSettings: AppSettings = {
  hapticsEnabled: true,
  reducedMotion: false,
  reminderEnabled: false,
  reminderHour: 19,
  reminderMinute: 0,
  reminderPermissionAsked: false,
  purposeIntroDismissed: false,
  analyticsEnabled: true,
  developerMode: false
};

export const defaultProgress: ProgressState = {
  nextSequence: 1,
  currentStreak: 0,
  bestStreak: 0,
  streakSaves: 0,
  totalCanonicalCompletions: 0,
  scenarioResetKeys: []
};

export function createInitialEnvelope(now = new Date()): AppEnvelope {
  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    installId: createId("install"),
    createdAt: now.toISOString(),
    settings: defaultSettings,
    progress: defaultProgress,
    responses: []
  };
}

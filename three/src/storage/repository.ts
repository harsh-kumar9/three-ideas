import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AppEnvelope } from "@/domain/types";
import { createInitialEnvelope } from "@/state/initialState";
import { migrateEnvelope } from "@/state/migrations";

const ENVELOPE_KEY = "@three/app-envelope";
const CORRUPT_ENVELOPE_KEY = "@three/app-envelope-corrupt";

export async function loadEnvelope(): Promise<AppEnvelope> {
  const raw = await AsyncStorage.getItem(ENVELOPE_KEY);
  if (!raw) return createInitialEnvelope();

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    await AsyncStorage.setItem(CORRUPT_ENVELOPE_KEY, raw);
    await AsyncStorage.removeItem(ENVELOPE_KEY);
    return createInitialEnvelope();
  }

  const envelope = migrateEnvelope(parsed);
  if (shouldPersistMigratedEnvelope(parsed, envelope)) {
    await persistMigratedEnvelope(envelope);
  }
  return envelope;
}

export async function saveEnvelope(envelope: AppEnvelope): Promise<void> {
  await AsyncStorage.setItem(ENVELOPE_KEY, JSON.stringify(envelope));
}

export async function clearEnvelope(): Promise<void> {
  await AsyncStorage.removeItem(ENVELOPE_KEY);
}

export function buildExportDocument(envelope: AppEnvelope): string {
  return JSON.stringify(
    {
      exportVersion: 1,
      generatedAt: new Date().toISOString(),
      settings: {
        hapticsEnabled: envelope.settings.hapticsEnabled,
        reducedMotion: envelope.settings.reducedMotion,
        reminderEnabled: envelope.settings.reminderEnabled,
        reminderHour: envelope.settings.reminderHour,
        reminderMinute: envelope.settings.reminderMinute,
        purposeIntroDismissed: envelope.settings.purposeIntroDismissed,
        ...(envelope.settings.aiIdeaImpact ? { aiIdeaImpact: envelope.settings.aiIdeaImpact } : {}),
        ...(envelope.settings.aiDecisionImpact ? { aiDecisionImpact: envelope.settings.aiDecisionImpact } : {}),
        analyticsEnabled: envelope.settings.analyticsEnabled
      },
      progress: envelope.progress,
      responses: envelope.responses
    },
    null,
    2
  );
}

async function persistMigratedEnvelope(envelope: AppEnvelope): Promise<void> {
  try {
    await saveEnvelope(envelope);
  } catch {
    // A repaired in-memory envelope is still safer than blocking app launch.
  }
}

function shouldPersistMigratedEnvelope(source: unknown, envelope: AppEnvelope): boolean {
  return JSON.stringify(source) !== JSON.stringify(envelope);
}

import type { AppEnvelope } from "@/domain/types";
import type { AnalyticsEventProperties } from "./events";

export type AnalyticsAppState = "active" | "inactive" | "background" | "unknown" | "extension";

export const APP_OPEN_MIN_INTERVAL_MS = 30 * 60 * 1000;

export function buildLifecycleProperties(
  envelope: AppEnvelope,
  appState: AnalyticsAppState
): AnalyticsEventProperties {
  const activeDraft = envelope.responses.find(
    (response) => response.id === envelope.activeDraftId && response.stage !== "complete"
  );

  return {
    appState,
    hasActiveDraft: Boolean(activeDraft),
    ...(activeDraft
      ? {
          challengeId: activeDraft.challengeId,
          activeDraftStage: activeDraft.stage,
          activeDraftMode: activeDraft.mode
        }
      : {}),
    responseCount: envelope.responses.length
  };
}

export function shouldTrackAppOpen(
  lastTrackedAtMs: number | undefined,
  nowMs: number,
  minIntervalMs = APP_OPEN_MIN_INTERVAL_MS
): boolean {
  if (!Number.isFinite(nowMs)) return false;
  if (lastTrackedAtMs === undefined) return true;
  if (!Number.isFinite(lastTrackedAtMs)) return true;
  return nowMs - lastTrackedAtMs >= minIntervalMs || isLaterUtcDate(nowMs, lastTrackedAtMs);
}

function isLaterUtcDate(timestampMs: number, baselineMs: number): boolean {
  return new Date(timestampMs).toISOString().slice(0, 10) > new Date(baselineMs).toISOString().slice(0, 10);
}

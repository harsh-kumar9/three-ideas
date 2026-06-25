import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";
import type { AppEnvelope } from "@/domain/types";
import type { AnalyticsEventName, AnalyticsEventProperties } from "./events";
import { sanitizeAnalyticsProperties } from "./sanitize";

const QUEUE_KEY = "@three/analytics-queue";
const MAX_QUEUE_SIZE = 100;
const ANALYTICS_CAPTURE_TIMEOUT_MS = 3500;
const ANALYTICS_DISABLED = process.env.EXPO_PUBLIC_ANALYTICS_DISABLED === "1";
const POSTHOG_API_KEY = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
const POSTHOG_HOST = (process.env.EXPO_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com").replace(/\/$/, "");

interface QueuedAnalyticsEvent {
  event: AnalyticsEventName;
  distinct_id: string;
  timestamp: string;
  properties: Record<string, string | number | boolean>;
}

function analyticsConfigured(): boolean {
  return Boolean(POSTHOG_API_KEY) && !ANALYTICS_DISABLED;
}

export function canSendAnalytics(envelope: AppEnvelope): boolean {
  return envelope.settings.analyticsEnabled && analyticsConfigured();
}

export async function trackAnalytics(
  envelope: AppEnvelope,
  event: AnalyticsEventName,
  properties: AnalyticsEventProperties = {}
): Promise<void> {
  if (!canSendAnalytics(envelope)) return;

  const queuedEvent: QueuedAnalyticsEvent = {
    event,
    distinct_id: envelope.installId,
    timestamp: new Date().toISOString(),
    properties: sanitizeAnalyticsProperties({
      appVersion: Constants.expoConfig?.version ?? "unknown",
      platform: Platform.OS,
      schemaVersion: envelope.schemaVersion,
      totalCanonicalCompletions: envelope.progress.totalCanonicalCompletions,
      currentStreak: envelope.progress.currentStreak,
      ...properties
    })
  };

  try {
    const queue = await readQueue();
    queue.push(queuedEvent);
    const trimmed = queue.slice(-MAX_QUEUE_SIZE);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(trimmed));
    await flushAnalytics(envelope);
  } catch {
    // Analytics must never interrupt the local app experience.
  }
}

export async function flushAnalytics(envelope: AppEnvelope): Promise<void> {
  if (!canSendAnalytics(envelope)) return;

  const queue = await readQueue();
  if (queue.length === 0) return;

  const remaining: QueuedAnalyticsEvent[] = [];
  for (const item of queue) {
    try {
      const response = await fetchWithTimeout(`${POSTHOG_HOST}/capture/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: POSTHOG_API_KEY,
          event: item.event,
          distinct_id: item.distinct_id,
          timestamp: item.timestamp,
          properties: item.properties
        })
      });
      if (!response.ok) remaining.push(item);
    } catch {
      remaining.push(item);
    }
  }

  try {
    if (remaining.length > 0) {
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining.slice(-MAX_QUEUE_SIZE)));
    } else {
      await AsyncStorage.removeItem(QUEUE_KEY);
    }
  } catch {
    // Keep the app usable even if local analytics queue storage is unavailable.
  }
}

export async function clearAnalyticsQueue(): Promise<void> {
  await AsyncStorage.removeItem(QUEUE_KEY);
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = typeof AbortController === "undefined" ? undefined : new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => {
      controller?.abort();
      reject(new Error("Analytics capture timed out."));
    }, ANALYTICS_CAPTURE_TIMEOUT_MS);
  });

  try {
    const request = fetch(url, {
      ...init,
      ...(controller ? { signal: controller.signal } : {})
    });
    return await Promise.race([request, timeoutPromise]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

async function readQueue(): Promise<QueuedAnalyticsEvent[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isQueuedEvent);
  } catch {
    return [];
  }
}

function isQueuedEvent(value: unknown): value is QueuedAnalyticsEvent {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<QueuedAnalyticsEvent>;
  return (
    typeof item.event === "string" &&
    typeof item.distinct_id === "string" &&
    typeof item.timestamp === "string" &&
    typeof item.properties === "object" &&
    item.properties !== null
  );
}

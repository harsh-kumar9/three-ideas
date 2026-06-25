import { afterEach, describe, expect, it, vi } from "vitest";
import { sanitizeAnalyticsProperties } from "@/analytics/sanitize";
import { createInitialEnvelope } from "@/state/initialState";
import type { AppEnvelope } from "@/domain/types";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe("analytics sanitization", () => {
  it("keeps product telemetry but drops answer-like fields", () => {
    const sanitized = sanitizeAnalyticsProperties({
      challengeId: "s01-01-rain-check",
      challengeSequence: 1,
      adaptationAction: "keep",
      reasonId: "fit",
      ideaText: "This should never leave the device",
      finalPath: "Neither should this",
      rawText: "Nope"
    });

    expect(sanitized).toMatchObject({
      challengeId: "s01-01-rain-check",
      challengeSequence: 1,
      adaptationAction: "keep",
      reasonId: "fit"
    });
    expect(sanitized).not.toHaveProperty("ideaText");
    expect(sanitized).not.toHaveProperty("finalPath");
    expect(sanitized).not.toHaveProperty("rawText");
  });

  it("truncates string properties before queueing", () => {
    const longScreenName = "x".repeat(180);
    const sanitized = sanitizeAnalyticsProperties({
      screen: longScreenName as "today"
    });

    expect(sanitized.screen).toHaveLength(120);
  });

  it("does not touch local queue or network when analytics are unconfigured", async () => {
    const storage = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn()
    };
    const fetch = vi.fn();

    vi.doMock("@react-native-async-storage/async-storage", () => ({ default: storage }));
    vi.doMock("expo-constants", () => ({ default: { expoConfig: { version: "0.1.0" } } }));
    vi.doMock("react-native", () => ({ Platform: { OS: "ios" } }));
    vi.stubGlobal("fetch", fetch);

    const { trackAnalytics, flushAnalytics } = await import("@/analytics/client");
    await trackAnalytics(createInitialEnvelope(), "app_open");
    await flushAnalytics(createInitialEnvelope());

    expect(storage.getItem).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not touch local queue or network when analytics are disabled by build env", async () => {
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_API_KEY", "phc_test");
    vi.stubEnv("EXPO_PUBLIC_ANALYTICS_DISABLED", "1");

    const storage = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn()
    };
    const fetch = vi.fn();

    vi.doMock("@react-native-async-storage/async-storage", () => ({ default: storage }));
    vi.doMock("expo-constants", () => ({ default: { expoConfig: { version: "0.1.0" } } }));
    vi.doMock("react-native", () => ({ Platform: { OS: "ios" } }));
    vi.stubGlobal("fetch", fetch);

    const { trackAnalytics } = await import("@/analytics/client");
    await trackAnalytics(createInitialEnvelope(), "app_open");

    expect(storage.getItem).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not touch local queue or network when the user disables analytics", async () => {
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_API_KEY", "phc_test");

    const storage = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn()
    };
    const fetch = vi.fn();
    const envelope = {
      ...createInitialEnvelope(),
      settings: { ...createInitialEnvelope().settings, analyticsEnabled: false }
    };

    vi.doMock("@react-native-async-storage/async-storage", () => ({ default: storage }));
    vi.doMock("expo-constants", () => ({ default: { expoConfig: { version: "0.1.0" } } }));
    vi.doMock("react-native", () => ({ Platform: { OS: "ios" } }));
    vi.stubGlobal("fetch", fetch);

    const { trackAnalytics } = await import("@/analytics/client");
    await trackAnalytics(envelope, "app_open");

    expect(storage.getItem).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps only the newest 100 analytics events while queueing", async () => {
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_API_KEY", "phc_test");
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_HOST", "https://example.test");

    const queued = Array.from({ length: 105 }, (_, index) => queuedEvent(index));
    const storage = {
      getItem: vi.fn()
        .mockResolvedValueOnce(JSON.stringify(queued))
        .mockResolvedValueOnce(null),
      setItem: vi.fn().mockResolvedValue(undefined),
      removeItem: vi.fn().mockResolvedValue(undefined)
    };

    vi.doMock("@react-native-async-storage/async-storage", () => ({ default: storage }));
    vi.doMock("expo-constants", () => ({ default: { expoConfig: { version: "0.1.0" } } }));
    vi.doMock("react-native", () => ({ Platform: { OS: "ios" } }));

    const { trackAnalytics } = await import("@/analytics/client");
    await trackAnalytics(createInitialEnvelope(), "app_open");

    const stored = JSON.parse(storage.setItem.mock.calls[0]?.[1] as string);
    expect(stored).toHaveLength(100);
    expect(stored[0].properties.index).toBe(6);
    expect(stored[98].properties.index).toBe(104);
    expect(stored[99].event).toBe("app_open");
  });

  it("does not throw when the local analytics queue cannot be written", async () => {
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_API_KEY", "phc_test");
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_HOST", "https://example.test");

    const storage = {
      getItem: vi.fn().mockResolvedValue(null),
      setItem: vi.fn().mockRejectedValue(new Error("storage unavailable")),
      removeItem: vi.fn().mockResolvedValue(undefined)
    };

    vi.doMock("@react-native-async-storage/async-storage", () => ({ default: storage }));
    vi.doMock("expo-constants", () => ({ default: { expoConfig: { version: "0.1.0" } } }));
    vi.doMock("react-native", () => ({ Platform: { OS: "ios" } }));

    const { trackAnalytics } = await import("@/analytics/client");

    await expect(trackAnalytics(createInitialEnvelope(), "app_open")).resolves.toBeUndefined();
    expect(storage.setItem).toHaveBeenCalledOnce();
  });

  it("removes queued analytics after a successful flush", async () => {
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_API_KEY", "phc_test");
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_HOST", "https://example.test");

    const queued = [
      {
        event: "app_open",
        distinct_id: "install-test",
        timestamp: "2026-06-23T12:00:00.000Z",
        properties: { platform: "ios" }
      }
    ];
    const storage = {
      getItem: vi.fn().mockResolvedValue(JSON.stringify(queued)),
      setItem: vi.fn().mockResolvedValue(undefined),
      removeItem: vi.fn().mockResolvedValue(undefined)
    };
    const fetch = vi.fn().mockResolvedValue({ ok: true });

    vi.doMock("@react-native-async-storage/async-storage", () => ({ default: storage }));
    vi.doMock("expo-constants", () => ({ default: { expoConfig: { version: "0.1.0" } } }));
    vi.doMock("react-native", () => ({ Platform: { OS: "ios" } }));
    vi.stubGlobal("fetch", fetch);

    const { flushAnalytics } = await import("@/analytics/client");
    await flushAnalytics(createInitialEnvelope());

    expect(fetch).toHaveBeenCalledWith(
      "https://example.test/capture/",
      expect.objectContaining({ method: "POST" })
    );
    expect(storage.removeItem).toHaveBeenCalledWith("@three/analytics-queue");
  });

  it("keeps queued analytics when a flush fails", async () => {
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_API_KEY", "phc_test");
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_HOST", "https://example.test");

    const queued = [
      {
        event: "challenge_completed",
        distinct_id: "install-test",
        timestamp: "2026-06-23T12:00:00.000Z",
        properties: { challengeId: "s01-01-rain-check", durationMs: 120000 }
      }
    ];
    const storage = {
      getItem: vi.fn().mockResolvedValue(JSON.stringify(queued)),
      setItem: vi.fn().mockResolvedValue(undefined),
      removeItem: vi.fn().mockResolvedValue(undefined)
    };
    const fetch = vi.fn().mockResolvedValue({ ok: false });

    vi.doMock("@react-native-async-storage/async-storage", () => ({ default: storage }));
    vi.doMock("expo-constants", () => ({ default: { expoConfig: { version: "0.1.0" } } }));
    vi.doMock("react-native", () => ({ Platform: { OS: "ios" } }));
    vi.stubGlobal("fetch", fetch);

    const { flushAnalytics } = await import("@/analytics/client");
    await flushAnalytics(createInitialEnvelope());

    expect(storage.setItem).toHaveBeenCalledWith("@three/analytics-queue", JSON.stringify(queued));
    expect(storage.removeItem).not.toHaveBeenCalled();
  });

  it("keeps only the newest 100 analytics events after failed flushes", async () => {
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_API_KEY", "phc_test");
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_HOST", "https://example.test");

    const queued = Array.from({ length: 105 }, (_, index) => queuedEvent(index));
    const storage = {
      getItem: vi.fn().mockResolvedValue(JSON.stringify(queued)),
      setItem: vi.fn().mockResolvedValue(undefined),
      removeItem: vi.fn().mockResolvedValue(undefined)
    };
    const fetch = vi.fn().mockResolvedValue({ ok: false });

    vi.doMock("@react-native-async-storage/async-storage", () => ({ default: storage }));
    vi.doMock("expo-constants", () => ({ default: { expoConfig: { version: "0.1.0" } } }));
    vi.doMock("react-native", () => ({ Platform: { OS: "ios" } }));
    vi.stubGlobal("fetch", fetch);

    const { flushAnalytics } = await import("@/analytics/client");
    await flushAnalytics(createInitialEnvelope());

    const stored = JSON.parse(storage.setItem.mock.calls[0]?.[1] as string);
    expect(stored).toHaveLength(100);
    expect(stored[0].properties.index).toBe(5);
    expect(stored[99].properties.index).toBe(104);
    expect(storage.removeItem).not.toHaveBeenCalled();
  });

  it("keeps queued analytics when capture hangs past the timeout", async () => {
    vi.useFakeTimers();
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_API_KEY", "phc_test");
    vi.stubEnv("EXPO_PUBLIC_POSTHOG_HOST", "https://example.test");

    const queued = [
      {
        event: "app_backgrounded",
        distinct_id: "install-test",
        timestamp: "2026-06-23T12:00:00.000Z",
        properties: { appState: "background", activeDraftStage: "ideate" }
      }
    ];
    const storage = {
      getItem: vi.fn().mockResolvedValue(JSON.stringify(queued)),
      setItem: vi.fn().mockResolvedValue(undefined),
      removeItem: vi.fn().mockResolvedValue(undefined)
    };
    const fetch = vi.fn().mockImplementation(() => new Promise(() => undefined));

    vi.doMock("@react-native-async-storage/async-storage", () => ({ default: storage }));
    vi.doMock("expo-constants", () => ({ default: { expoConfig: { version: "0.1.0" } } }));
    vi.doMock("react-native", () => ({ Platform: { OS: "ios" } }));
    vi.stubGlobal("fetch", fetch);

    const { flushAnalytics } = await import("@/analytics/client");
    const flush = flushAnalytics(createInitialEnvelope());
    await vi.advanceTimersByTimeAsync(3500);
    await flush;

    expect(storage.setItem).toHaveBeenCalledWith("@three/analytics-queue", JSON.stringify(queued));
    expect(storage.removeItem).not.toHaveBeenCalled();
  });

  it("builds lifecycle properties without written answer text", async () => {
    const envelope: AppEnvelope = {
      ...createInitialEnvelope(new Date("2026-06-23T12:00:00.000Z")),
      activeDraftId: "response-test",
      responses: [
        {
          id: "response-test",
          challengeId: "s01-01-rain-check",
          mode: "canonical",
          localDateKey: "2026-06-23",
          startedAt: "2026-06-23T12:00:00.000Z",
          stage: "adapt",
          ideas: ["Private idea one", "Private idea two", "Private idea three"],
          nudgesViewed: ["nudge-one"],
          selectedIdeaIndex: 0,
          choiceReasonId: "fit",
          adaptationAction: "keep",
          finalPath: "Private final path"
        }
      ]
    };

    const { buildLifecycleProperties } = await import("@/analytics/lifecycle");
    const properties = buildLifecycleProperties(envelope, "background");

    expect(properties).toEqual({
      appState: "background",
      hasActiveDraft: true,
      challengeId: "s01-01-rain-check",
      activeDraftStage: "adapt",
      activeDraftMode: "canonical",
      responseCount: 1
    });
    expect(JSON.stringify(properties)).not.toContain("Private idea");
    expect(JSON.stringify(properties)).not.toContain("Private final path");
  });

  it("tracks foreground app opens only when the return signal is meaningful", async () => {
    const { shouldTrackAppOpen } = await import("@/analytics/lifecycle");
    const firstOpen = Date.parse("2026-06-24T12:00:00.000Z");

    expect(shouldTrackAppOpen(undefined, firstOpen)).toBe(true);
    expect(shouldTrackAppOpen(firstOpen, Date.parse("2026-06-24T12:05:00.000Z"))).toBe(false);
    expect(shouldTrackAppOpen(firstOpen, Date.parse("2026-06-24T12:31:00.000Z"))).toBe(true);
    expect(shouldTrackAppOpen(firstOpen, Date.parse("2026-06-25T00:01:00.000Z"))).toBe(true);
    expect(shouldTrackAppOpen(firstOpen, Number.NaN)).toBe(false);
  });

  it("builds a beta feedback prompt without local response content", async () => {
    const { buildFeedbackPrompt } = await import("@/feedback/prompt");
    const prompt = buildFeedbackPrompt();

    expect(prompt).toContain("THREE beta feedback");
    expect(prompt).toContain("Would you do one tomorrow?");
    expect(prompt).not.toContain("Private idea");
    expect(prompt).not.toContain("Private final path");
  });
});

function queuedEvent(index: number) {
  return {
    event: "screen_view",
    distinct_id: "install-test",
    timestamp: `2026-06-23T12:${String(index % 60).padStart(2, "0")}:00.000Z`,
    properties: { screen: "today", index }
  };
}

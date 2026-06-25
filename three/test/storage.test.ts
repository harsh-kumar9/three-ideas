import { afterEach, describe, expect, it, vi } from "vitest";
import { createInitialEnvelope } from "@/state/initialState";

const storage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn()
};

vi.mock("@react-native-async-storage/async-storage", () => ({ default: storage }));

afterEach(() => {
  vi.clearAllMocks();
});

describe("storage repository", () => {
  it("backs up corrupt local data and starts fresh", async () => {
    storage.getItem.mockResolvedValueOnce("{bad json");
    storage.setItem.mockResolvedValueOnce(undefined);
    storage.removeItem.mockResolvedValueOnce(undefined);

    const { loadEnvelope } = await import("@/storage/repository");
    const envelope = await loadEnvelope();

    expect(envelope.responses).toEqual([]);
    expect(storage.setItem).toHaveBeenCalledWith("@three/app-envelope-corrupt", "{bad json");
    expect(storage.removeItem).toHaveBeenCalledWith("@three/app-envelope");
  });

  it("clears the persisted envelope when local data is deleted", async () => {
    storage.removeItem.mockResolvedValueOnce(undefined);

    const { clearEnvelope } = await import("@/storage/repository");
    await clearEnvelope();

    expect(storage.removeItem).toHaveBeenCalledWith("@three/app-envelope");
  });

  it("does not rewrite an already-current persisted envelope during load", async () => {
    const currentEnvelope = createInitialEnvelope(new Date("2026-06-23T12:00:00.000Z"));
    storage.getItem.mockResolvedValueOnce(JSON.stringify(currentEnvelope));

    const { loadEnvelope } = await import("@/storage/repository");
    const envelope = await loadEnvelope();

    expect(envelope).toEqual(currentEnvelope);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("migrates malformed settings and progress to safe defaults", async () => {
    storage.getItem.mockResolvedValueOnce(
      JSON.stringify({
        schemaVersion: 0,
        installId: "install-existing",
        createdAt: "2026-06-22T12:00:00.000Z",
        settings: {
          hapticsEnabled: "yes",
          reducedMotion: true,
          reminderEnabled: false,
          reminderHour: 25,
          reminderMinute: -5,
          reminderPermissionAsked: true,
          purposeIntroDismissed: "done",
          aiIdeaImpact: 3,
          aiDecisionImpact: 5,
          analyticsEnabled: "no",
          developerMode: true
        },
        progress: {
          nextSequence: 0,
          currentStreak: "seven",
          bestStreak: 8,
          streakSaves: -1,
          totalCanonicalCompletions: 3,
          scenarioResetKeys: ["canonical:2026-06-23:s01-01-rain-check", 42],
          lastCanonicalDateKey: "2026-06-22"
        },
        responses: []
      })
    );

    const { loadEnvelope } = await import("@/storage/repository");
    const envelope = await loadEnvelope();

    expect(envelope.installId).toBe("install-existing");
    expect(envelope.settings).toMatchObject({
      hapticsEnabled: true,
      reducedMotion: true,
      reminderEnabled: false,
      reminderHour: 19,
      reminderMinute: 0,
      reminderPermissionAsked: true,
      purposeIntroDismissed: false,
      aiIdeaImpact: 3,
      analyticsEnabled: true,
      developerMode: true
    });
    expect(envelope.progress).toEqual({
      nextSequence: 1,
      currentStreak: 0,
      bestStreak: 8,
      streakSaves: 0,
      totalCanonicalCompletions: 3,
      scenarioResetKeys: ["canonical:2026-06-23:s01-01-rain-check"],
      lastCanonicalDateKey: "2026-06-22"
    });
    const persisted = JSON.parse(storage.setItem.mock.calls.at(-1)?.[1] as string);
    expect(storage.setItem.mock.calls.at(-1)?.[0]).toBe("@three/app-envelope");
    expect(persisted.schemaVersion).toBe(envelope.schemaVersion);
    expect(persisted.settings.reminderHour).toBe(19);
    expect(persisted.settings.purposeIntroDismissed).toBe(false);
    expect(persisted.settings.analyticsEnabled).toBe(true);
  });

  it("still opens with a migrated envelope when migration persistence fails", async () => {
    storage.getItem.mockResolvedValueOnce(
      JSON.stringify({
        installId: "install-existing",
        createdAt: "2026-06-22T12:00:00.000Z",
        settings: { reminderHour: 99 },
        progress: {},
        responses: []
      })
    );
    storage.setItem.mockRejectedValueOnce(new Error("storage full"));

    const { loadEnvelope } = await import("@/storage/repository");
    const envelope = await loadEnvelope();

    expect(envelope.installId).toBe("install-existing");
    expect(envelope.settings.reminderHour).toBe(19);
    expect(storage.removeItem).not.toHaveBeenCalled();
  });

  it("migrates invalid in-progress responses to the nearest safe stage", async () => {
    storage.getItem.mockResolvedValueOnce(
      JSON.stringify({
        installId: "install-existing",
        createdAt: "2026-06-22T12:00:00.000Z",
        activeDraftId: "response-active",
        settings: {},
        progress: {},
        responses: [
          {
            id: "response-active",
            challengeId: "s01-01-rain-check",
            mode: "canonical",
            localDateKey: "2026-06-23",
            startedAt: "2026-06-23T12:00:00.000Z",
            stage: "reflect",
            ideas: ["Only one idea", "", ""],
            nudgesViewed: ["n1", 42],
            selectedIdeaIndex: 8,
            choiceReasonId: "fit",
            adaptationAction: "keep",
            finalPath: "Only one idea"
          }
        ]
      })
    );

    const { loadEnvelope } = await import("@/storage/repository");
    const envelope = await loadEnvelope();

    expect(envelope.activeDraftId).toBe("response-active");
    expect(envelope.responses[0]).toMatchObject({
      id: "response-active",
      stage: "ideate",
      ideas: ["Only one idea", "", ""],
      nudgesViewed: ["n1"]
    });
    expect(envelope.responses[0]).not.toHaveProperty("selectedIdeaIndex");
  });

  it("does not restore a completed response as the active draft", async () => {
    storage.getItem.mockResolvedValueOnce(
      JSON.stringify({
        activeDraftId: "response-complete",
        responses: [
          {
            id: "response-complete",
            challengeId: "s01-01-rain-check",
            mode: "canonical",
            localDateKey: "2026-06-23",
            startedAt: "2026-06-23T12:00:00.000Z",
            completedAt: "2026-06-23T12:03:00.000Z",
            stage: "complete",
            ideas: ["One", "Two", "Three"],
            nudgesViewed: [],
            selectedIdeaIndex: 0,
            choiceReasonId: "fit",
            twistRevealedAt: "2026-06-23T12:01:00.000Z",
            adaptationAction: "keep",
            finalPath: "One"
          }
        ]
      })
    );

    const { loadEnvelope } = await import("@/storage/repository");
    const envelope = await loadEnvelope();

    expect(envelope.responses[0]?.stage).toBe("complete");
    expect(envelope.activeDraftId).toBeUndefined();
  });

  it("exports local answers only through the explicit export document", async () => {
    const envelope = {
      ...createInitialEnvelope(new Date("2026-06-23T12:00:00.000Z")),
      responses: [
        {
          id: "response-test",
          challengeId: "s01-01-rain-check",
          mode: "canonical" as const,
          localDateKey: "2026-06-23",
          startedAt: "2026-06-23T12:00:00.000Z",
          completedAt: "2026-06-23T12:02:00.000Z",
          stage: "complete" as const,
          ideas: ["Private idea one", "Private idea two", "Private idea three"] as [string, string, string],
          nudgesViewed: [],
          selectedIdeaIndex: 0 as const,
          choiceReasonId: "fit",
          adaptationAction: "keep" as const,
          finalPath: "Private final path"
        }
      ]
    };

    const { buildExportDocument } = await import("@/storage/repository");
    const parsed = JSON.parse(buildExportDocument(envelope));

    expect(parsed.exportVersion).toBe(1);
    expect(parsed.responses[0].ideas).toEqual(["Private idea one", "Private idea two", "Private idea three"]);
    expect(parsed.responses[0].finalPath).toBe("Private final path");
    expect(parsed.settings.analyticsEnabled).toBe(true);
    expect(parsed.settings.purposeIntroDismissed).toBe(false);
  });
});

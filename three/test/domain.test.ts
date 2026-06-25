import { describe, expect, it } from "vitest";
import { getChallenges } from "@/content/loader";
import { getAiSparks } from "@/content/aiSparks";
import { getSelectedPathText } from "@/domain/choices";
import { orderChallengesForInstall } from "@/domain/challengeOrder";
import { getDailyAvailability } from "@/domain/daily";
import { getInsightCounts } from "@/domain/insights";
import { completeCanonicalDate } from "@/domain/streak";
import type { AppEnvelope, ChallengeResponse, ProgressState } from "@/domain/types";
import { createInitialEnvelope } from "@/state/initialState";
import { appReducer } from "@/state/reducer";
import { diffDateKeys, getLocalDateKey } from "@/utils/dates";
import { areThreeIdeasValid, hasExactDuplicates, normalizeExactDuplicate } from "@/utils/text";

describe("date keys", () => {
  it("formats local calendar keys", () => {
    expect(getLocalDateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("diffs date keys across month, year, and DST boundaries", () => {
    expect(diffDateKeys("2026-01-31", "2026-02-01")).toBe(1);
    expect(diffDateKeys("2026-12-31", "2027-01-01")).toBe(1);
    expect(diffDateKeys("2026-03-08", "2026-03-09")).toBe(1);
  });
});

describe("exact duplicate normalization", () => {
  it("blocks exact duplicates after trim and case folding only", () => {
    expect(normalizeExactDuplicate("  Cafe Walk  ")).toBe("cafe walk");
    expect(hasExactDuplicates(["Cafe walk", " cafe WALK ", "Covered market"])).toBe(true);
    expect(areThreeIdeasValid(["Cafe walk", "Coffee walk", "Covered market"])).toBe(true);
  });
});

describe("daily availability", () => {
  const challenges = getChallenges();

  it("opens challenge 1 for a new user", () => {
    const envelope = createInitialEnvelope(new Date("2026-06-23T12:00:00Z"));
    const availability = getDailyAvailability(challenges, envelope.progress, envelope.responses, "2026-06-23");
    expect(availability.kind).toBe("available");
    if (availability.kind === "available") {
      expect(availability.challenge.sequence).toBe(1);
      expect(availability.challenge.title).toBe("Rain Check");
    }
  });

  it("does not skip sequence after missed days", () => {
    const progress: ProgressState = {
      nextSequence: 2,
      currentStreak: 1,
      bestStreak: 1,
      streakSaves: 0,
      totalCanonicalCompletions: 1,
      scenarioResetKeys: [],
      lastCanonicalDateKey: "2026-06-20"
    };
    const responses = [completedResponse("s01-01-rain-check", "2026-06-20")];
    const availability = getDailyAvailability(challenges, progress, responses, "2026-06-23");
    expect(availability.kind).toBe("available");
    if (availability.kind === "available") expect(availability.challenge.sequence).toBe(2);
  });

  it("keeps onboarding first and then shuffles challenge order per install", () => {
    const alpha = orderChallengesForInstall(challenges, "install-alpha");
    const beta = orderChallengesForInstall(challenges, "install-beta");

    expect(alpha[0]?.id).toBe("s01-01-rain-check");
    expect(beta[0]?.id).toBe("s01-01-rain-check");
    expect(alpha.slice(1, 6).map((challenge) => challenge.id)).not.toEqual(
      beta.slice(1, 6).map((challenge) => challenge.id)
    );

    const progress: ProgressState = {
      nextSequence: 2,
      currentStreak: 1,
      bestStreak: 1,
      streakSaves: 0,
      totalCanonicalCompletions: 1,
      scenarioResetKeys: [],
      lastCanonicalDateKey: "2026-06-23"
    };
    const availability = getDailyAvailability(
      challenges,
      progress,
      [completedResponse("s01-01-rain-check", "2026-06-23")],
      "2026-06-24",
      "install-alpha"
    );

    expect(availability).toMatchObject({ kind: "available", challenge: { id: alpha[1]?.id } });
  });

  it("prevents a second canonical challenge on the same local day", () => {
    const envelope = createInitialEnvelope();
    const progress = { ...envelope.progress, nextSequence: 2 };
    const availability = getDailyAvailability(
      challenges,
      progress,
      [completedResponse("s01-01-rain-check", "2026-06-23")],
      "2026-06-23"
    );
    expect(availability.kind).toBe("today-complete");
  });
});

describe("streak saves", () => {
  it("increments on consecutive days and earns a save after seven completions", () => {
    const previous: ProgressState = {
      nextSequence: 7,
      currentStreak: 6,
      bestStreak: 6,
      streakSaves: 0,
      totalCanonicalCompletions: 6,
      scenarioResetKeys: [],
      lastCanonicalDateKey: "2026-06-22"
    };
    const result = completeCanonicalDate(previous, "2026-06-23");
    expect(result.progress.currentStreak).toBe(7);
    expect(result.progress.streakSaves).toBe(1);
    expect(result.earnedSave).toBe(true);
  });

  it("consumes one save for exactly one missed day", () => {
    const previous: ProgressState = {
      nextSequence: 8,
      currentStreak: 7,
      bestStreak: 7,
      streakSaves: 1,
      totalCanonicalCompletions: 7,
      scenarioResetKeys: [],
      lastCanonicalDateKey: "2026-06-21"
    };
    const result = completeCanonicalDate(previous, "2026-06-23");
    expect(result.progress.currentStreak).toBe(8);
    expect(result.progress.streakSaves).toBe(0);
    expect(result.consumedSave).toBe(true);
  });

  it("resets after two missed days even with saves", () => {
    const previous: ProgressState = {
      nextSequence: 10,
      currentStreak: 9,
      bestStreak: 9,
      streakSaves: 2,
      totalCanonicalCompletions: 9,
      scenarioResetKeys: [],
      lastCanonicalDateKey: "2026-06-20"
    };
    const result = completeCanonicalDate(previous, "2026-06-23");
    expect(result.progress.currentStreak).toBe(1);
    expect(result.progress.streakSaves).toBe(2);
  });
});

describe("insights", () => {
  it("counts observable play patterns only", () => {
    const response = completedResponse("s01-01-rain-check", "2026-06-23");
    const counts = getInsightCounts([{ ...response, adaptationAction: "combine", nudgesViewed: ["n1", "n2"] }]);
    expect(counts.challengesCompleted).toBe(1);
    expect(counts.initialPathsWritten).toBe(3);
    expect(counts.combinations).toBe(1);
    expect(counts.nudgesUsed).toBe(2);
  });
});

describe("reducer state machine", () => {
  it("does not create a second canonical draft after today's challenge is complete", () => {
    const challenge = getChallenges()[0]!;
    const completed = completedResponse(challenge.id, "2026-06-23");
    const state = {
      ...createInitialEnvelope(new Date("2026-06-23T12:00:00Z")),
      responses: [completed],
      progress: {
        nextSequence: 2,
        currentStreak: 1,
        bestStreak: 1,
        streakSaves: 0,
        totalCanonicalCompletions: 1,
        scenarioResetKeys: [],
        lastCanonicalDateKey: "2026-06-23"
      }
    };

    const result = appReducer(state, {
      type: "START_CHALLENGE",
      challengeId: challenge.id,
      mode: "canonical",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:05:00.000Z"
    });

    expect(result.responses).toHaveLength(1);
    expect(result.activeDraftId).toBeUndefined();
  });

  it("completes Rain Check and advances canonical progression", () => {
    const challenge = getChallenges()[0];
    expect(challenge?.title).toBe("Rain Check");
    let state = createInitialEnvelope(new Date("2026-06-23T12:00:00Z"));

    state = appReducer(state, {
      type: "START_CHALLENGE",
      challengeId: challenge!.id,
      mode: "canonical",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:00:00.000Z"
    });
    const id = state.activeDraftId!;
    state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId: id });
    state = appReducer(state, { type: "SET_IDEA", responseId: id, index: 0, value: "Covered market walk", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId: id, index: 1, value: "Library map game", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId: id, index: 2, value: "Make a snack tasting", maxLength: 80 });
    state = appReducer(state, { type: "CONTINUE_IDEAS", responseId: id });
    state = appReducer(state, { type: "SELECT_IDEA", responseId: id, index: 0 });
    state = appReducer(state, { type: "SELECT_REASON", responseId: id, reasonId: "fit" });
    state = appReducer(state, { type: "LOCK_CHOICE", responseId: id });
    expect(state.responses[0]?.stage).toBe("twist-cover");
    state = appReducer(state, { type: "REVEAL_TWIST", responseId: id, now: "2026-06-23T12:01:00.000Z" });
    state = appReducer(state, { type: "SELECT_ADAPTATION", responseId: id, action: "keep" });
    state = appReducer(state, { type: "SET_FINAL_PATH", responseId: id, value: "Covered market walk with two easy stops", maxLength: 120 });
    state = appReducer(state, { type: "CONTINUE_ADAPT", responseId: id });
    state = appReducer(state, {
      type: "SELECT_REFLECTION",
      responseId: id,
      reflectionId: "person",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:02:00.000Z",
      challengeSequence: challenge!.sequence
    });

    expect(state.responses[0]?.stage).toBe("complete");
    expect(state.progress.nextSequence).toBe(2);
    expect(state.progress.currentStreak).toBe(1);
    expect(state.progress.totalCanonicalCompletions).toBe(1);
  });

  it("resumes an interrupted draft without duplicating local answers", () => {
    const challenge = getChallenges()[0]!;
    let state = createInitialEnvelope(new Date("2026-06-23T12:00:00Z"));

    state = appReducer(state, {
      type: "START_CHALLENGE",
      challengeId: challenge.id,
      mode: "canonical",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:00:00.000Z"
    });
    const responseId = state.activeDraftId!;
    state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 0, value: "Covered market walk", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 1, value: "Library map game", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 2, value: "Make a snack tasting", maxLength: 80 });
    state = appReducer(state, { type: "CONTINUE_IDEAS", responseId });
    state = appReducer(state, { type: "SELECT_IDEA", responseId, index: 1 });
    state = appReducer(state, { type: "SELECT_REASON", responseId, reasonId: "fun" });
    state = appReducer(state, { type: "LOCK_CHOICE", responseId });
    state = appReducer(state, { type: "REVEAL_TWIST", responseId, now: "2026-06-23T12:01:00.000Z" });
    state = appReducer(state, { type: "SELECT_ADAPTATION", responseId, action: "change" });
    state = appReducer(state, { type: "SET_CHANGE_SOURCE", responseId, index: 0 });
    state = appReducer(state, { type: "DONE_RESPONSE", responseId });

    expect(state.activeDraftId).toBeUndefined();
    expect(state.responses).toHaveLength(1);

    const resumed = appReducer(state, {
      type: "START_CHALLENGE",
      challengeId: challenge.id,
      mode: "canonical",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:04:00.000Z"
    });

    expect(resumed.activeDraftId).toBe(responseId);
    expect(resumed.responses).toHaveLength(1);
    expect(resumed.responses[0]).toMatchObject({
      id: responseId,
      stage: "adapt",
      ideas: ["Covered market walk", "Library map game", "Make a snack tasting"],
      selectedIdeaIndex: 1,
      choiceReasonId: "fun",
      adaptationAction: "change",
      changeSourceIndex: 0,
      finalPath: "Covered market walk"
    });
  });

  it("can choose an AI spark without sending or rewriting local idea text", () => {
    const challenge = getChallenges()[0]!;
    const spark = getAiSparks(challenge)[1];
    let state = createInitialEnvelope(new Date("2026-06-23T12:00:00Z"));

    state = appReducer(state, {
      type: "START_CHALLENGE",
      challengeId: challenge.id,
      mode: "canonical",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:00:00.000Z"
    });
    const responseId = state.activeDraftId!;
    state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 0, value: "Covered market walk", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 1, value: "Library map game", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 2, value: "Snack tasting", maxLength: 80 });
    state = appReducer(state, { type: "CONTINUE_IDEAS", responseId });
    state = appReducer(state, { type: "SELECT_IDEA", responseId, index: 1, source: "ai", value: spark });
    state = appReducer(state, { type: "SELECT_REASON", responseId, reasonId: "fun" });
    state = appReducer(state, { type: "LOCK_CHOICE", responseId });
    state = appReducer(state, { type: "REVEAL_TWIST", responseId, now: "2026-06-23T12:01:00.000Z" });
    state = appReducer(state, { type: "SELECT_ADAPTATION", responseId, action: "keep" });

    expect(state.responses[0]).toMatchObject({
      selectedIdeaIndex: 1,
      selectedIdeaSource: "ai",
      selectedIdeaText: spark,
      finalPath: spark
    });
    expect(getSelectedPathText(state.responses[0]!)).toBe(spark);
    expect(state.responses[0]?.ideas).toEqual(["Covered market walk", "Library map game", "Snack tasting"]);
  });

  it("deletes an unfinished draft without changing canonical progress", () => {
    const challenge = getChallenges()[0]!;
    let state = createInitialEnvelope(new Date("2026-06-23T12:00:00Z"));

    state = appReducer(state, {
      type: "START_CHALLENGE",
      challengeId: challenge.id,
      mode: "canonical",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:00:00.000Z"
    });
    const responseId = state.activeDraftId!;
    state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 0, value: "Covered market walk", maxLength: 80 });

    const progressBeforeDelete = state.progress;
    state = appReducer(state, { type: "DELETE_DRAFT", responseId });

    expect(state.activeDraftId).toBeUndefined();
    expect(state.responses).toEqual([]);
    expect(state.progress).toEqual(progressBeforeDelete);

    const restarted = appReducer(state, {
      type: "START_CHALLENGE",
      challengeId: challenge.id,
      mode: "canonical",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:05:00.000Z"
    });

    expect(restarted.responses).toHaveLength(1);
    expect(restarted.responses[0]?.stage).toBe("intro");
    expect(restarted.progress.totalCanonicalCompletions).toBe(0);
  });

  it("resets an unfinished scenario once without allowing repeated restarts", () => {
    const challenge = getChallenges()[0]!;
    let state = createInitialEnvelope(new Date("2026-06-23T12:00:00Z"));

    state = appReducer(state, {
      type: "START_CHALLENGE",
      challengeId: challenge.id,
      mode: "canonical",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:00:00.000Z"
    });
    const firstResponseId = state.activeDraftId!;
    state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId: firstResponseId });
    state = appReducer(state, { type: "SET_IDEA", responseId: firstResponseId, index: 0, value: "Covered market walk", maxLength: 80 });

    const reset = appReducer(state, {
      type: "RESET_DRAFT_ONCE",
      responseId: firstResponseId,
      now: "2026-06-23T12:04:00.000Z"
    });
    const resetResponseId = reset.activeDraftId!;

    expect(resetResponseId).not.toBe(firstResponseId);
    expect(reset.responses).toHaveLength(1);
    expect(reset.responses[0]).toMatchObject({
      id: resetResponseId,
      challengeId: challenge.id,
      mode: "canonical",
      localDateKey: "2026-06-23",
      startedAt: "2026-06-23T12:04:00.000Z",
      stage: "intro",
      ideas: ["", "", ""],
      nudgesViewed: []
    });
    expect(reset.progress.scenarioResetKeys).toEqual([`canonical:2026-06-23:${challenge.id}`]);

    const secondReset = appReducer(reset, {
      type: "RESET_DRAFT_ONCE",
      responseId: resetResponseId,
      now: "2026-06-23T12:05:00.000Z"
    });

    expect(secondReset).toBe(reset);
  });

  it("keeps practice completions out of canonical progression", () => {
    const challenge = getChallenges()[0]!;
    let state = createInitialEnvelope(new Date("2026-06-23T12:00:00Z"));

    state = completePracticeChallenge(state, challenge.id, challenge.sequence, "2026-06-23");

    expect(state.responses).toHaveLength(1);
    expect(state.responses[0]?.mode).toBe("practice");
    expect(state.responses[0]?.stage).toBe("complete");
    expect(state.progress.nextSequence).toBe(1);
    expect(state.progress.currentStreak).toBe(0);
    expect(state.progress.totalCanonicalCompletions).toBe(0);
    expect(state.progress.lastCanonicalDateKey).toBeUndefined();
  });

  it("demotes an accidental second same-day canonical completion to practice", () => {
    const challenge = getChallenges()[0]!;
    const duplicateChallenge = getChallenges()[1]!;
    const duplicate: ChallengeResponse = {
      id: "response-duplicate",
      challengeId: duplicateChallenge.id,
      mode: "canonical",
      localDateKey: "2026-06-23",
      startedAt: "2026-06-23T12:03:00.000Z",
      stage: "reflect",
      ideas: ["Walk", "Library", "Snack"],
      nudgesViewed: [],
      selectedIdeaIndex: 0,
      choiceReasonId: "fit",
      twistRevealedAt: "2026-06-23T12:04:00.000Z",
      adaptationAction: "keep",
      finalPath: "Walk"
    };
    const state: AppEnvelope = {
      ...createInitialEnvelope(new Date("2026-06-23T12:00:00Z")),
      responses: [completedResponse(challenge.id, "2026-06-23"), duplicate],
      progress: {
        nextSequence: 2,
        currentStreak: 1,
        bestStreak: 1,
        streakSaves: 0,
        totalCanonicalCompletions: 1,
        scenarioResetKeys: [],
        lastCanonicalDateKey: "2026-06-23"
      }
    };

    const result = appReducer(state, {
      type: "SKIP_REFLECTION",
      responseId: duplicate.id,
      dateKey: "2026-06-23",
      now: "2026-06-23T12:05:00.000Z",
      challengeSequence: duplicateChallenge.sequence
    });

    expect(result.responses[1]).toMatchObject({ stage: "complete", mode: "practice" });
    expect(result.progress).toEqual(state.progress);
  });

  it("survives the full 42-day canonical lifecycle across adaptation styles", () => {
    const challenges = getChallenges();
    const moves = ["keep", "change", "combine", "new"] as const;
    let state = createInitialEnvelope(new Date("2026-07-01T12:00:00Z"));

    challenges.forEach((challenge, index) => {
      const dateKey = getLocalDateKey(new Date(2026, 6, index + 1, 12));
      state = completeChallenge(state, challenge.id, challenge.sequence, dateKey, moves[index % moves.length]!);
      expect(state.responses[index]?.stage).toBe("complete");
      expect(state.progress.totalCanonicalCompletions).toBe(index + 1);
      expect(state.progress.nextSequence).toBe(Math.min(index + 2, challenges.length + 1));
    });

    const nextDateKey = getLocalDateKey(new Date(2026, 7, 12, 12));
    const availability = getDailyAvailability(challenges, state.progress, state.responses, nextDateKey);
    expect(availability.kind).toBe("season-complete");
    expect(state.responses).toHaveLength(42);
    expect(state.responses.every((response) => response.mode === "canonical" && response.stage === "complete")).toBe(true);
    expect(state.progress.currentStreak).toBe(42);
    expect(state.progress.bestStreak).toBe(42);
  });
});

function completeChallenge(
  state: ReturnType<typeof createInitialEnvelope>,
  challengeId: string,
  challengeSequence: number,
  dateKey: string,
  adaptationAction: "keep" | "change" | "combine" | "new"
) {
  state = appReducer(state, {
    type: "START_CHALLENGE",
    challengeId,
    mode: "canonical",
    dateKey,
    now: `${dateKey}T12:00:00.000Z`
  });
  const responseId = state.activeDraftId!;
  state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId });
  state = appReducer(state, { type: "SET_IDEA", responseId, index: 0, value: `Plan ${challengeSequence}A`, maxLength: 80 });
  state = appReducer(state, { type: "SET_IDEA", responseId, index: 1, value: `Plan ${challengeSequence}B`, maxLength: 80 });
  state = appReducer(state, { type: "SET_IDEA", responseId, index: 2, value: `Plan ${challengeSequence}C`, maxLength: 80 });
  state = appReducer(state, { type: "CONTINUE_IDEAS", responseId });
  state = appReducer(state, { type: "SELECT_IDEA", responseId, index: 1 });
  state = appReducer(state, { type: "SELECT_REASON", responseId, reasonId: "fit" });
  state = appReducer(state, { type: "LOCK_CHOICE", responseId });
  state = appReducer(state, { type: "REVEAL_TWIST", responseId, now: `${dateKey}T12:01:00.000Z` });
  state = appReducer(state, { type: "SELECT_ADAPTATION", responseId, action: adaptationAction });

  if (adaptationAction === "change") {
    state = appReducer(state, { type: "SET_CHANGE_SOURCE", responseId, index: 0 });
  } else if (adaptationAction === "combine") {
    state = appReducer(state, { type: "SET_COMBINATION_SOURCES", responseId, indexes: [0, 2] });
    state = appReducer(state, {
      type: "SET_FINAL_PATH",
      responseId,
      value: `Combined plan ${challengeSequence}`,
      maxLength: 120
    });
  } else if (adaptationAction === "new") {
    state = appReducer(state, {
      type: "SET_FINAL_PATH",
      responseId,
      value: `New plan ${challengeSequence}`,
      maxLength: 120
    });
  }

  state = appReducer(state, { type: "CONTINUE_ADAPT", responseId });
  state = appReducer(state, {
    type: "SKIP_REFLECTION",
    responseId,
    dateKey,
    now: `${dateKey}T12:02:00.000Z`,
    challengeSequence
  });
  return state;
}

function completePracticeChallenge(
  state: ReturnType<typeof createInitialEnvelope>,
  challengeId: string,
  challengeSequence: number,
  dateKey: string
) {
  state = appReducer(state, {
    type: "START_CHALLENGE",
    challengeId,
    mode: "practice",
    dateKey,
    now: `${dateKey}T12:00:00.000Z`
  });
  const responseId = state.activeDraftId!;
  state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId });
  state = appReducer(state, { type: "SET_IDEA", responseId, index: 0, value: `Practice ${challengeSequence}A`, maxLength: 80 });
  state = appReducer(state, { type: "SET_IDEA", responseId, index: 1, value: `Practice ${challengeSequence}B`, maxLength: 80 });
  state = appReducer(state, { type: "SET_IDEA", responseId, index: 2, value: `Practice ${challengeSequence}C`, maxLength: 80 });
  state = appReducer(state, { type: "CONTINUE_IDEAS", responseId });
  state = appReducer(state, { type: "SELECT_IDEA", responseId, index: 0 });
  state = appReducer(state, { type: "SELECT_REASON", responseId, reasonId: "fit" });
  state = appReducer(state, { type: "LOCK_CHOICE", responseId });
  state = appReducer(state, { type: "REVEAL_TWIST", responseId, now: `${dateKey}T12:01:00.000Z` });
  state = appReducer(state, { type: "SELECT_ADAPTATION", responseId, action: "keep" });
  state = appReducer(state, { type: "CONTINUE_ADAPT", responseId });
  state = appReducer(state, {
    type: "SKIP_REFLECTION",
    responseId,
    dateKey,
    now: `${dateKey}T12:02:00.000Z`,
    challengeSequence
  });
  return state;
}

function completedResponse(challengeId: string, dateKey: string): ChallengeResponse {
  return {
    id: `response-${challengeId}-${dateKey}`,
    challengeId,
    mode: "canonical",
    localDateKey: dateKey,
    startedAt: `${dateKey}T12:00:00.000Z`,
    completedAt: `${dateKey}T12:02:00.000Z`,
    stage: "complete",
    ideas: ["One", "Two", "Three"],
    nudgesViewed: ["n1"],
    selectedIdeaIndex: 0,
    choiceReasonId: "fit",
    twistRevealedAt: `${dateKey}T12:01:00.000Z`,
    adaptationAction: "keep",
    finalPath: "One",
    elapsedMs: 120000
  };
}

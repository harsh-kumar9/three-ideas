import { describe, expect, it } from "vitest";
import { getChallenges } from "@/content/loader";
import { getDailyAvailability } from "@/domain/daily";
import type { AppEnvelope } from "@/domain/types";
import { createInitialEnvelope } from "@/state/initialState";
import { appReducer } from "@/state/reducer";
import { selectActiveDraft, selectCompletedResponses, selectInsights, selectToday } from "@/state/selectors";

describe("product journey stress tests", () => {
  it("carries a first session from Today to a saved idea without accepting weak duplicate input", () => {
    const [challenge] = getChallenges();
    expect(challenge?.title).toBe("Rain Check");
    let state = createInitialEnvelope(new Date("2026-06-23T12:00:00.000Z"));

    const initialToday = selectToday(state, "2026-06-23");
    expect(initialToday).toMatchObject({ kind: "available", challenge: { id: challenge!.id } });

    state = appReducer(state, {
      type: "START_CHALLENGE",
      challengeId: challenge!.id,
      mode: "canonical",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:00:00.000Z"
    });
    const responseId = state.activeDraftId!;
    state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId });

    state = appReducer(state, { type: "SET_IDEA", responseId, index: 0, value: "Covered market walk", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 1, value: " covered market walk ", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 2, value: "Library map game", maxLength: 80 });
    state = appReducer(state, { type: "CONTINUE_IDEAS", responseId });
    expect(selectActiveDraft(state)?.stage).toBe("ideate");

    state = appReducer(state, { type: "USE_NUDGE", responseId, nudgeId: challenge!.nudges[0]!.id });
    state = appReducer(state, { type: "USE_NUDGE", responseId, nudgeId: challenge!.nudges[0]!.id });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 1, value: "Library map game", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 2, value: "Snack tasting", maxLength: 80 });
    state = appReducer(state, { type: "CONTINUE_IDEAS", responseId });
    expect(selectActiveDraft(state)).toMatchObject({
      stage: "choose",
      ideas: ["Covered market walk", "Library map game", "Snack tasting"],
      nudgesViewed: [challenge!.nudges[0]!.id]
    });

    state = appReducer(state, { type: "SELECT_IDEA", responseId, index: 1 });
    state = appReducer(state, { type: "LOCK_CHOICE", responseId });
    expect(selectActiveDraft(state)?.stage).toBe("choose");

    state = appReducer(state, { type: "SELECT_REASON", responseId, reasonId: challenge!.reasonOptions[0]!.id });
    state = appReducer(state, { type: "LOCK_CHOICE", responseId });
    expect(selectActiveDraft(state)?.stage).toBe("twist-cover");

    state = appReducer(state, { type: "REVEAL_TWIST", responseId, now: "2026-06-23T12:01:00.000Z" });
    state = appReducer(state, { type: "SELECT_ADAPTATION", responseId, action: "combine" });
    state = appReducer(state, { type: "CONTINUE_ADAPT", responseId });
    expect(selectActiveDraft(state)?.stage).toBe("adapt");

    state = appReducer(state, { type: "SET_COMBINATION_SOURCES", responseId, indexes: [0] });
    expect(selectActiveDraft(state)).toMatchObject({
      stage: "adapt",
      adaptationAction: "combine",
      combinationSourceIndexes: [0]
    });
    state = appReducer(state, { type: "CONTINUE_ADAPT", responseId });
    expect(selectActiveDraft(state)?.stage).toBe("adapt");

    state = appReducer(state, { type: "SET_COMBINATION_SOURCES", responseId, indexes: [0, 2] });
    expect(selectActiveDraft(state)).toMatchObject({
      stage: "adapt",
      adaptationAction: "combine",
      combinationSourceIndexes: [0, 2]
    });
    state = appReducer(state, { type: "CONTINUE_ADAPT", responseId });
    expect(selectActiveDraft(state)?.stage).toBe("adapt");

    state = appReducer(state, {
      type: "SET_FINAL_PATH",
      responseId,
      value: "Library map game, then a short snack tasting",
      maxLength: 120
    });
    state = appReducer(state, { type: "CONTINUE_ADAPT", responseId });
    expect(selectActiveDraft(state)?.stage).toBe("reflect");

    state = appReducer(state, {
      type: "SELECT_REFLECTION",
      responseId,
      reflectionId: challenge!.reflection.options[0]!.id,
      dateKey: "2026-06-23",
      now: "2026-06-23T12:03:00.000Z",
      challengeSequence: challenge!.sequence
    });

    const completed = selectCompletedResponses(state);
    expect(completed).toHaveLength(1);
    expect(completed[0]).toMatchObject({
      stage: "complete",
      mode: "canonical",
      adaptationAction: "combine",
      finalPath: "Library map game, then a short snack tasting",
      elapsedMs: 180000
    });
    expect(state.progress).toMatchObject({
      nextSequence: 2,
      currentStreak: 1,
      bestStreak: 1,
      totalCanonicalCompletions: 1
    });
    expect(selectToday(state, "2026-06-23").kind).toBe("today-complete");
    expect(selectInsights(state)).toMatchObject({
      challengesCompleted: 1,
      initialPathsWritten: 3,
      combinations: 1,
      nudgesUsed: 1
    });
  });

  it("resumes an interrupted draft as the same local object instead of starting over", () => {
    const [challenge] = getChallenges();
    let state = createInitialEnvelope(new Date("2026-06-23T12:00:00.000Z"));

    state = startChallenge(state, challenge!.id, "canonical", "2026-06-23");
    const responseId = state.activeDraftId!;
    state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 0, value: "Covered market walk", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 1, value: "Library map game", maxLength: 80 });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 2, value: "Snack tasting", maxLength: 80 });
    state = appReducer(state, { type: "CONTINUE_IDEAS", responseId });
    state = appReducer(state, { type: "SELECT_IDEA", responseId, index: 2 });
    state = appReducer(state, { type: "SELECT_REASON", responseId, reasonId: challenge!.reasonOptions[1]!.id });
    state = appReducer(state, { type: "LOCK_CHOICE", responseId });
    state = appReducer(state, { type: "DONE_RESPONSE", responseId });

    expect(state.activeDraftId).toBeUndefined();

    const resumed = appReducer(state, {
      type: "START_CHALLENGE",
      challengeId: challenge!.id,
      mode: "canonical",
      dateKey: "2026-06-23",
      now: "2026-06-23T12:10:00.000Z"
    });

    expect(resumed.activeDraftId).toBe(responseId);
    expect(resumed.responses).toHaveLength(1);
    expect(selectActiveDraft(resumed)).toMatchObject({
      id: responseId,
      stage: "twist-cover",
      selectedIdeaIndex: 2,
      choiceReasonId: challenge!.reasonOptions[1]!.id,
      ideas: ["Covered market walk", "Library map game", "Snack tasting"]
    });
  });

  it("lets a completed day be replayed as practice without moving the daily streak", () => {
    const [challenge] = getChallenges();
    let state = createInitialEnvelope(new Date("2026-06-23T12:00:00.000Z"));

    state = completeMinimalJourney(state, challenge!.id, challenge!.sequence, "canonical", "2026-06-23");
    expect(state.progress.totalCanonicalCompletions).toBe(1);
    expect(selectToday(state, "2026-06-23").kind).toBe("today-complete");

    state = completeMinimalJourney(state, challenge!.id, challenge!.sequence, "practice", "2026-06-23");

    expect(state.responses).toHaveLength(2);
    expect(state.responses.map((response) => response.mode)).toEqual(["canonical", "practice"]);
    expect(state.progress).toMatchObject({
      nextSequence: 2,
      currentStreak: 1,
      totalCanonicalCompletions: 1,
      lastCanonicalDateKey: "2026-06-23"
    });
    expect(selectCompletedResponses(state)).toHaveLength(1);
  });

  it("deletes drafts and resets local data without leaving stale active state behind", () => {
    const [challenge] = getChallenges();
    let state = createInitialEnvelope(new Date("2026-06-23T12:00:00.000Z"));

    state = startChallenge(state, challenge!.id, "canonical", "2026-06-23");
    const responseId = state.activeDraftId!;
    state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId });
    state = appReducer(state, { type: "SET_IDEA", responseId, index: 0, value: "Covered market walk", maxLength: 80 });
    state = appReducer(state, { type: "DELETE_DRAFT", responseId });

    expect(state.activeDraftId).toBeUndefined();
    expect(state.responses).toEqual([]);
    expect(selectToday(state, "2026-06-23")).toMatchObject({ kind: "available" });

    state = completeMinimalJourney(state, challenge!.id, challenge!.sequence, "canonical", "2026-06-23");
    const reset = appReducer(state, { type: "RESET_ALL_DATA", now: "2026-06-23T12:20:00.000Z" });

    expect(reset.responses).toEqual([]);
    expect(reset.activeDraftId).toBeUndefined();
    expect(reset.progress.totalCanonicalCompletions).toBe(0);
    expect(reset.settings.analyticsEnabled).toBe(true);
    expect(reset.settings.purposeIntroDismissed).toBe(false);
    expect(getDailyAvailability(getChallenges(), reset.progress, reset.responses, "2026-06-23")).toMatchObject({
      kind: "available",
      challenge: { sequence: 1 }
    });
  });
});

function startChallenge(
  state: AppEnvelope,
  challengeId: string,
  mode: "canonical" | "practice",
  dateKey: string
): AppEnvelope {
  return appReducer(state, {
    type: "START_CHALLENGE",
    challengeId,
    mode,
    dateKey,
    now: `${dateKey}T12:00:00.000Z`
  });
}

function completeMinimalJourney(
  state: AppEnvelope,
  challengeId: string,
  challengeSequence: number,
  mode: "canonical" | "practice",
  dateKey: string
): AppEnvelope {
  state = startChallenge(state, challengeId, mode, dateKey);
  const responseId = state.activeDraftId!;
  state = appReducer(state, { type: "ADVANCE_TO_IDEATE", responseId });
  state = appReducer(state, { type: "SET_IDEA", responseId, index: 0, value: "Covered market walk", maxLength: 80 });
  state = appReducer(state, { type: "SET_IDEA", responseId, index: 1, value: "Library map game", maxLength: 80 });
  state = appReducer(state, { type: "SET_IDEA", responseId, index: 2, value: "Snack tasting", maxLength: 80 });
  state = appReducer(state, { type: "CONTINUE_IDEAS", responseId });
  state = appReducer(state, { type: "SELECT_IDEA", responseId, index: 0 });
  state = appReducer(state, { type: "SELECT_REASON", responseId, reasonId: "fit" });
  state = appReducer(state, { type: "LOCK_CHOICE", responseId });
  state = appReducer(state, { type: "REVEAL_TWIST", responseId, now: `${dateKey}T12:01:00.000Z` });
  state = appReducer(state, { type: "SELECT_ADAPTATION", responseId, action: "keep" });
  state = appReducer(state, { type: "CONTINUE_ADAPT", responseId });
  return appReducer(state, {
    type: "SKIP_REFLECTION",
    responseId,
    dateKey,
    now: `${dateKey}T12:02:00.000Z`,
    challengeSequence
  });
}

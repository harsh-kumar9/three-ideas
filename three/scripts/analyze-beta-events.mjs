#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const thresholdDefinitions = [
  {
    id: "first_session_completion",
    label: "First-session completion",
    comparison: "above",
    limit: 0.7
  },
  {
    id: "drop_before_choose",
    label: "Started but did not reach choose",
    comparison: "below_or_equal",
    limit: 0.25
  },
  {
    id: "background_during_ideate",
    label: "Background during ideate before choose",
    comparison: "below_or_equal",
    limit: 0.3
  },
  {
    id: "median_first_completion_minutes",
    label: "Median first completion time",
    comparison: "below_or_equal",
    limit: 5
  },
  {
    id: "nudge_before_choose",
    label: "Nudge before choose",
    comparison: "below_or_equal",
    limit: 0.2
  }
];

const forbiddenPropertyNames = new Set([
  "answer",
  "answers",
  "contact",
  "contacts",
  "email",
  "export",
  "exportedData",
  "finalPath",
  "finalPathText",
  "idea",
  "ideas",
  "ideaText",
  "name",
  "prompt",
  "promptText",
  "rawText",
  "text",
  "writtenAnswer"
]);

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const jsonOutput = args.includes("--json");
const inputPath = args.find((arg) => !arg.startsWith("--"));

if (!inputPath) {
  console.error("Usage: pnpm analyze:beta-events -- <events.json|events.ndjson> [--json] [--strict]");
  process.exit(1);
}

try {
  const events = readEvents(inputPath);
  const report = analyzeEvents(events, inputPath);

  if (jsonOutput) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatReport(report));
  }

  if (!report.privacy.ok) process.exit(1);
  if (strict && report.thresholds.some((threshold) => !threshold.ok)) process.exit(1);
} catch (error) {
  console.error(`BETA EVENT ANALYSIS ERROR: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

export function readEvents(inputFilePath) {
  const raw = fs.readFileSync(inputFilePath, "utf8").trim();
  if (!raw) return [];

  if (raw.startsWith("[") || raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      const rows = Array.isArray(parsed) ? parsed : parsed.results ?? [parsed];
      if (!Array.isArray(rows)) {
        throw new Error("JSON input must be an array of events or an object with a results array.");
      }
      return rows.map(normalizeEvent).filter(Boolean);
    } catch (error) {
      if (!raw.includes("\n")) {
        throw error;
      }
    }
  }

  return raw
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line, index) => {
      try {
        return normalizeEvent(JSON.parse(line));
      } catch (error) {
        throw new Error(`Could not parse NDJSON line ${index + 1}: ${error instanceof Error ? error.message : String(error)}`);
      }
    })
    .filter(Boolean);
}

export function analyzeEvents(events, sourcePath = "events") {
  const normalized = events
    .map(normalizeEvent)
    .filter(Boolean)
    .toSorted((left, right) => left.timestampMs - right.timestampMs);
  const testers = new Map();
  const privacy = scanPrivacy(normalized);

  for (const event of normalized) {
    const tester = testerState(testers, event.distinctId);
    tester.events += 1;
    tester.launched ||= event.name === "app_open";
    tester.started ||= event.name === "challenge_start";
    tester.draftResumed ||= event.name === "draft_resume";
    tester.draftReset ||= event.name === "draft_reset";
    tester.feedbackStarted ||= event.name === "feedback_started";
    tester.exportStarted ||= event.name === "data_export_started";
    tester.localDataDeleted ||= event.name === "local_data_deleted";
    tester.trailReviewed ||= event.name === "screen_view" && event.properties.screen === "trail_detail";
    tester.analyticsDisabled ||= event.name === "settings_changed" && event.properties.setting === "analytics" && event.properties.enabled === false;
    tester.reminderEnabled ||= event.name === "settings_changed" && event.properties.setting === "reminder" && event.properties.enabled === true;

    if (event.name === "challenge_start") {
      tester.lastStage ||= "intro";
    }
    if (event.name === "stage_transition") {
      if (event.properties.toStage) tester.lastStage = event.properties.toStage;
      if (event.properties.toStage === "choose" && tester.firstChooseAt === undefined) tester.firstChooseAt = event.timestampMs;
    }
    if (event.name === "choice_locked" && tester.firstChooseAt === undefined) {
      tester.firstChooseAt = event.timestampMs;
      tester.lastStage = "choose";
    }
    if (event.name === "twist_revealed") {
      tester.lastStage = "adapt";
    }
    if (event.name === "challenge_completed") {
      tester.completed = true;
      tester.lastStage = "complete";
      tester.firstCompletionAt ??= event.timestampMs;
      if (typeof event.properties.durationMs === "number" && event.properties.durationMs >= 0) {
        tester.firstCompletionDurationMs ??= event.properties.durationMs;
      }
    }
    if (
      event.name === "app_open" &&
      tester.firstCompletionAt !== undefined &&
      isLaterUtcDate(event.timestampMs, tester.firstCompletionAt)
    ) {
      tester.nextDayOpenAfterCompletion = true;
    }
    if (event.name === "nudge_viewed" && tester.firstChooseAt === undefined) {
      tester.nudgeBeforeChoose = true;
    }
    if (
      event.name === "app_backgrounded" &&
      tester.firstChooseAt === undefined &&
      event.properties.activeDraftStage === "ideate"
    ) {
      tester.backgroundDuringIdeateBeforeChoose = true;
    }
  }

  const testerList = [...testers.values()];
  const starters = testerList.filter((tester) => tester.started);
  const reachedChoose = starters.filter((tester) => tester.firstChooseAt !== undefined);
  const completed = starters.filter((tester) => tester.completed);
  const durationsMinutes = starters
    .map((tester) => tester.firstCompletionDurationMs)
    .filter((value) => typeof value === "number")
    .map((value) => value / 60000);
  const dropOffStages = countBy(
    starters.filter((tester) => !tester.completed),
    (tester) => tester.lastStage ?? "unknown"
  );
  const topDropOffStage = [...dropOffStages.entries()].toSorted((left, right) => right[1] - left[1])[0];

  const metrics = {
    source: path.basename(sourcePath),
    events: normalized.length,
    testersObserved: testerList.length,
    appOpens: normalized.filter((event) => event.name === "app_open").length,
    starters: starters.length,
    reachedChoose: reachedChoose.length,
    completed: completed.length,
    firstSessionCompletionRate: ratio(completed.length, starters.length),
    startToChooseRate: ratio(reachedChoose.length, starters.length),
    dropBeforeChooseRate: ratio(starters.length - reachedChoose.length, starters.length),
    backgroundDuringIdeateBeforeChooseRate: ratio(
      starters.filter((tester) => tester.backgroundDuringIdeateBeforeChoose).length,
      starters.length
    ),
    nudgeBeforeChooseRate: ratio(starters.filter((tester) => tester.nudgeBeforeChoose).length, starters.length),
    medianFirstCompletionMinutes: median(durationsMinutes),
    draftResumeRate: ratio(starters.filter((tester) => tester.draftResumed).length, starters.length),
    completedWithNextDayOpen: completed.filter((tester) => tester.nextDayOpenAfterCompletion).length,
    nextDayOpenAfterCompletionRate: ratio(
      completed.filter((tester) => tester.nextDayOpenAfterCompletion).length,
      completed.length
    ),
    feedbackStartedRate: ratio(testerList.filter((tester) => tester.feedbackStarted).length, testerList.length),
    draftResetRate: ratio(starters.filter((tester) => tester.draftReset).length, starters.length),
    trailReviewRate: ratio(starters.filter((tester) => tester.trailReviewed).length, starters.length),
    reminderEnabledRate: ratio(testerList.filter((tester) => tester.reminderEnabled).length, testerList.length),
    analyticsDisabledRate: ratio(testerList.filter((tester) => tester.analyticsDisabled).length, testerList.length),
    dataExportStarted: testerList.filter((tester) => tester.exportStarted).length,
    localDataDeleted: testerList.filter((tester) => tester.localDataDeleted).length,
    topDropOffStage: topDropOffStage ? { stage: topDropOffStage[0], count: topDropOffStage[1] } : undefined
  };

  return {
    metrics,
    thresholds: buildThresholds(metrics),
    privacy
  };
}

export function formatReport(report) {
  const { metrics, thresholds, privacy } = report;
  const lines = [
    "# THREE beta event analysis",
    "",
    `Input: ${metrics.source}`,
    `Events analyzed: ${metrics.events}`,
    `Testers observed: ${metrics.testersObserved}`,
    `App opens: ${metrics.appOpens}`,
    `Challenge starters: ${metrics.starters}`,
    `Reached choose: ${metrics.reachedChoose} (${formatPercent(metrics.startToChooseRate)})`,
    `Completed at least one challenge: ${metrics.completed} (${formatPercent(metrics.firstSessionCompletionRate)})`,
    `Median first completion time: ${formatMinutes(metrics.medianFirstCompletionMinutes)}`,
    `Top drop-off stage: ${metrics.topDropOffStage ? `${metrics.topDropOffStage.stage} (${metrics.topDropOffStage.count})` : "none"}`,
    "",
    "## Thresholds"
  ];

  for (const threshold of thresholds) {
    lines.push(
      `- ${threshold.ok ? "PASS" : "REVIEW"} ${threshold.label}: ${formatThresholdValue(threshold)}`
    );
  }

  lines.push(
    "",
    "## Trust and repeat-interest signals",
    `- Draft resumed: ${formatPercent(metrics.draftResumeRate)}`,
    `- Draft reset: ${formatPercent(metrics.draftResetRate)}`,
    `- Next-day open after completion: ${formatPercent(metrics.nextDayOpenAfterCompletionRate)}`,
    `- Feedback started: ${formatPercent(metrics.feedbackStartedRate)}`,
    `- Trail detail reviewed: ${formatPercent(metrics.trailReviewRate)}`,
    `- Reminder enabled: ${formatPercent(metrics.reminderEnabledRate)}`,
    `- Analytics disabled: ${formatPercent(metrics.analyticsDisabledRate)}`,
    `- Data export started: ${metrics.dataExportStarted}`,
    `- Local data deleted: ${metrics.localDataDeleted}`,
    "",
    "## Privacy scan",
    privacy.ok
      ? "- PASS No forbidden analytics property keys found."
      : `- FAIL Forbidden analytics property keys found: ${privacy.forbiddenProperties.join(", ")}`,
    "",
    "Pair this with tester quotes before choosing the next build's product bet."
  );

  return lines.join("\n");
}

function normalizeEvent(value) {
  if (typeof value !== "object" || value === null) return undefined;
  const item = value;
  const properties = normalizeProperties(item.properties);
  const timestamp = item.timestamp ?? item.created_at ?? item.time ?? properties.timestamp;
  const timestampMs =
    typeof item.timestampMs === "number"
      ? item.timestampMs
      : timestamp
        ? Date.parse(String(timestamp))
        : 0;
  const distinctId =
    item.distinct_id ??
    item.distinctId ??
    properties.distinct_id ??
    properties.distinctId ??
    "unknown";
  const name = item.event ?? item.name;
  if (typeof name !== "string") return undefined;
  return {
    name,
    distinctId: String(distinctId),
    timestampMs: Number.isFinite(timestampMs) ? timestampMs : 0,
    properties
  };
}

function normalizeProperties(value) {
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return typeof parsed === "object" && parsed !== null ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof value === "object" && value !== null ? value : {};
}

function testerState(testers, distinctId) {
  if (!testers.has(distinctId)) {
    testers.set(distinctId, {
      events: 0,
      launched: false,
      started: false,
      completed: false,
      firstChooseAt: undefined,
      firstCompletionAt: undefined,
      firstCompletionDurationMs: undefined,
      lastStage: undefined,
      nudgeBeforeChoose: false,
      backgroundDuringIdeateBeforeChoose: false,
      draftResumed: false,
      draftReset: false,
      nextDayOpenAfterCompletion: false,
      feedbackStarted: false,
      trailReviewed: false,
      reminderEnabled: false,
      analyticsDisabled: false,
      exportStarted: false,
      localDataDeleted: false
    });
  }
  return testers.get(distinctId);
}

function scanPrivacy(events) {
  const forbidden = new Set();
  for (const event of events) {
    for (const key of Object.keys(event.properties)) {
      if (forbiddenPropertyNames.has(key)) forbidden.add(key);
    }
  }
  return {
    ok: forbidden.size === 0,
    forbiddenProperties: [...forbidden].toSorted()
  };
}

function buildThresholds(metrics) {
  const valueById = {
    first_session_completion: metrics.firstSessionCompletionRate,
    drop_before_choose: metrics.dropBeforeChooseRate,
    background_during_ideate: metrics.backgroundDuringIdeateBeforeChooseRate,
    median_first_completion_minutes: metrics.medianFirstCompletionMinutes,
    nudge_before_choose: metrics.nudgeBeforeChooseRate
  };

  return thresholdDefinitions.map((definition) => {
    const value = valueById[definition.id];
    const ok =
      definition.comparison === "above"
        ? typeof value === "number" && value > definition.limit
        : typeof value === "number" && value <= definition.limit;
    return {
      ...definition,
      value,
      ok
    };
  });
}

function ratio(numerator, denominator) {
  if (!denominator) return undefined;
  return numerator / denominator;
}

function median(values) {
  if (values.length === 0) return undefined;
  const sorted = values.toSorted((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle];
  return ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

function isLaterUtcDate(timestampMs, baselineMs) {
  if (!Number.isFinite(timestampMs) || !Number.isFinite(baselineMs)) return false;
  return new Date(timestampMs).toISOString().slice(0, 10) > new Date(baselineMs).toISOString().slice(0, 10);
}

function countBy(items, key) {
  const counts = new Map();
  for (const item of items) {
    const value = key(item);
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

function formatPercent(value) {
  return typeof value === "number" ? `${Math.round(value * 1000) / 10}%` : "n/a";
}

function formatMinutes(value) {
  return typeof value === "number" ? `${Math.round(value * 10) / 10} min` : "n/a";
}

function formatThresholdValue(threshold) {
  const value = threshold.id === "median_first_completion_minutes"
    ? formatMinutes(threshold.value)
    : formatPercent(threshold.value);
  const limit = threshold.id === "median_first_completion_minutes"
    ? `${threshold.limit} min`
    : formatPercent(threshold.limit);
  return `${value} (${threshold.comparison === "above" ? "target >" : "target <="} ${limit})`;
}

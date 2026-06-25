#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function fail(message) {
  failures.push(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

function assertPattern(text, pattern, label, description) {
  if (!pattern.test(text)) fail(`${label} must include ${description}.`);
}

const requiredDocs = [
  "docs/ANALYTICS_SCHEMA.md",
  "docs/BETA_FEEDBACK_GUIDE.md",
  "docs/BETA_LEARNING_PLAN.md",
  "docs/BETA_BUILD_REVIEW_TEMPLATE.md",
  "docs/USER_PERCEPTION_STRESS_TEST.md",
  "docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md",
  "docs/RELEASE_RECOVERY_PLAYBOOK.md",
  "docs/STORE_PRIVACY_DECLARATIONS.md",
  "docs/IOS_INTERNAL_TESTING.md",
  "docs/TESTFLIGHT_READINESS.md",
  "docs/APP_STORE_CONNECT_MANUAL_CHECKLIST.md",
  "docs/STORE_RELEASE_PLAN.md"
];

for (const relativePath of requiredDocs) {
  if (!fs.existsSync(path.join(root, relativePath))) fail(`${relativePath} is required for beta lifecycle readiness.`);
}

const analyticsSchema = read("docs/ANALYTICS_SCHEMA.md");
const feedbackGuide = read("docs/BETA_FEEDBACK_GUIDE.md");
const learningPlan = read("docs/BETA_LEARNING_PLAN.md");
const reviewTemplate = read("docs/BETA_BUILD_REVIEW_TEMPLATE.md");
const testflightBuildNote = read("docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md");
const perceptionPlan = read("docs/USER_PERCEPTION_STRESS_TEST.md");
const recoveryPlaybook = read("docs/RELEASE_RECOVERY_PLAYBOOK.md");
const storePrivacy = read("docs/STORE_PRIVACY_DECLARATIONS.md");
const iosPlan = read("docs/IOS_INTERNAL_TESTING.md");
const testflightReadiness = read("docs/TESTFLIGHT_READINESS.md");
const ascChecklist = read("docs/APP_STORE_CONNECT_MANUAL_CHECKLIST.md");
const releasePlan = read("docs/STORE_RELEASE_PLAN.md");
const iosCredentialsHelper = read("scripts/eas-ios-credentials.command");
const betaAnalyzer = read("scripts/analyze-beta-events.mjs");
const evidenceGenerator = read("scripts/generate-ios-evidence.mjs");
const eventsSource = read("src/analytics/events.ts");
const lifecycleSource = read("src/analytics/lifecycle.ts");
const packageJson = JSON.parse(read("package.json"));
const expectedAppleTeamId = "86Y7PX98AJ";

const learningEvents = [
  "app_open",
  "app_backgrounded",
  "challenge_start",
  "draft_resume",
  "nudge_viewed",
  "stage_transition",
  "challenge_completed",
  "settings_changed",
  "feedback_started",
  "data_export_started",
  "local_data_deleted"
];

for (const eventName of learningEvents) {
  assertIncludes(eventsSource, `"${eventName}"`, "Analytics event types");
  assertIncludes(analyticsSchema, `### ${eventName}`, "Analytics schema");
}

for (const metric of [
  "First-session completion",
  "start but do not reach `choose`",
  "background during `ideate`",
  "Median first completion time",
  "nudge before writing the first three ideas",
  "Testers can explain the loop"
]) {
  assertPattern(learningPlan, new RegExp(metric.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), "Beta learning plan", metric);
}

for (const section of [
  "## Build",
  "## Tester Mix",
  "## Analytics Health",
  "## Funnel Signals",
  "## Qualitative Signals",
  "## Risk Review",
  "## Decision"
]) {
  assertIncludes(reviewTemplate, section, "Beta build review template");
}

for (const templateNeedle of [
  "`pnpm release:check`",
  "`pnpm audit:store-readiness`",
  "`pnpm analyze:beta-events -- path/to/events.ndjson`",
  "`app_open`",
  "`challenge_start`",
  "`stage_transition`",
  "`challenge_completed`",
  "`feedback_started`",
  "No event contains written idea text",
  "Analyzer privacy scan has no forbidden property keys",
  "Next-day open after completion",
  "One product bet for the next build",
  "Expected metric or quote movement"
]) {
  assertIncludes(reviewTemplate, templateNeedle, "Beta build review template");
}

for (const buildNoteNeedle of [
  "Tester-facing beta app description",
  "Tester-facing what to test",
  "Tester-facing feedback prompt",
  "Do not include private written answers",
  "App Review note",
  "Primary product bet",
  "Target cohort",
  "`pnpm release:check`",
  "`pnpm ios:external-status`",
  "`pnpm ios:testflight:check`",
  "`pnpm analyze:beta-events -- path/to/events.ndjson`",
  "No written-answer text in analytics verification",
  "Next-day open after completion",
  "Decision: widen, iterate, or stop and fix",
  "One product bet for next build"
]) {
  assertIncludes(testflightBuildNote, buildNoteNeedle, "TestFlight build note template");
}

for (const feedbackNeedle of [
  "Tester type",
  "Exact quote",
  "Matching telemetry",
  "`pnpm analyze:beta-events` signal",
  "Product bet",
  "Fix immediately",
  "Decline for v1"
]) {
  assertIncludes(feedbackGuide, feedbackNeedle, "Beta feedback guide");
}

assertIncludes(iosPlan, "Complete onboarding challenge.", "iOS internal testing plan");
assertIncludes(iosPlan, "Confirm no written answer text appears in analytics events", "iOS internal testing plan");
assertIncludes(iosPlan, expectedAppleTeamId, "iOS internal testing plan");
assertIncludes(testflightReadiness, "pnpm ios:testflight:check", "TestFlight readiness doc");
assertIncludes(testflightReadiness, "one primary product question", "TestFlight readiness doc");
assertIncludes(testflightReadiness, expectedAppleTeamId, "TestFlight readiness doc");
for (const checklistNeedle of [
  "Official references checked on June 24, 2026",
  "App information",
  "App privacy",
  "TestFlight overview",
  "Screenshot specifications",
  "docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md",
  "Name: `Three Ideas`",
  "Installed app display name: `THREE`",
  "App Store title: `Three Ideas`",
  "APP_STORE_CONNECT_READY=1 pnpm eas:asc:connect",
  "Do not add testers until `pnpm ios:testflight:check` and `pnpm ios:external-status` have no blockers.",
  "Do not ask testers to include private written answers in TestFlight feedback.",
  expectedAppleTeamId
]) {
  assertIncludes(ascChecklist, checklistNeedle, "App Store Connect manual checklist");
}
assertIncludes(testflightBuildNote, "Three Ideas is a short daily thinking game", "TestFlight build note template");
assertIncludes(testflightBuildNote, "The installed app uses the short in-app brand THREE", "TestFlight build note template");
assertIncludes(perceptionPlan, "First impression read", "User perception stress test");
assertIncludes(perceptionPlan, "Visual QA matrix", "User perception stress test");
assertIncludes(perceptionPlan, "Friction drills", "User perception stress test");
assertIncludes(perceptionPlan, "Interest signals", "User perception stress test");
assertIncludes(storePrivacy, "App Store App Privacy", "Store privacy declarations");
assertIncludes(storePrivacy, "Google Play Data Safety", "Store privacy declarations");
assertIncludes(perceptionPlan, "No tester believes answers are sent to AI", "User perception stress test");
assertIncludes(recoveryPlaybook, "P0 Privacy", "Release recovery playbook");
assertIncludes(recoveryPlaybook, "Pause wider testing", "Release recovery playbook");
assertIncludes(releasePlan, "pnpm audit:store-readiness", "Store release plan");
assertIncludes(releasePlan, expectedAppleTeamId, "Store release plan");
assertIncludes(iosCredentialsHelper, expectedAppleTeamId, "iOS credentials helper");
assertIncludes(packageJson.scripts?.check ?? "", "audit:beta-lifecycle", "package.json check script");
assertIncludes(packageJson.scripts?.["analyze:beta-events"] ?? "", "node scripts/analyze-beta-events.mjs", "package.json analyze script");
assertIncludes(packageJson.scripts?.["generate:ios-evidence"] ?? "", "node scripts/generate-ios-evidence.mjs", "package.json iOS evidence generator script");
assertIncludes(packageJson.scripts?.["ios:testflight:check"] ?? "", "audit-testflight-readiness.mjs --strict", "package.json strict TestFlight script");
assertIncludes(learningPlan, "pnpm analyze:beta-events -- path/to/events.ndjson", "Beta learning plan");
assertIncludes(learningPlan, "does not print distinct IDs or written answers", "Beta learning plan");
assertIncludes(learningPlan, "next-day app opens after completion", "Beta learning plan");
assertIncludes(learningPlan, "draft-resume rate", "Beta learning plan");
assertIncludes(learningPlan, "meaningful foreground returns", "Beta learning plan");
assertIncludes(lifecycleSource, "shouldTrackAppOpen", "Analytics lifecycle helper");
assertIncludes(lifecycleSource, "APP_OPEN_MIN_INTERVAL_MS", "Analytics lifecycle helper");

for (const analyzerNeedle of [
  "firstSessionCompletionRate",
  "dropBeforeChooseRate",
  "backgroundDuringIdeateBeforeChooseRate",
  "draftResumeRate",
  "nextDayOpenAfterCompletionRate",
  "nudgeBeforeChooseRate",
  "medianFirstCompletionMinutes",
  "forbiddenPropertyNames",
  "--strict"
]) {
  assertIncludes(betaAnalyzer, analyzerNeedle, "Beta event analyzer");
}

for (const evidenceNeedle of [
  "release-evidence",
  "ios-testflight",
  "THREE iOS TestFlight Evidence Packet",
  "pnpm release:check",
  "pnpm analytics:posthog-smoke:eas",
  "pnpm ios:external-status",
  "pnpm ios:testflight:check",
  "pnpm eas:asc:status",
  "pnpm eas:metadata:lint",
  "Production EAS iOS build URL",
  "App Store Connect TestFlight processing result",
  "docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md",
  "Pre-Tester Manual QA",
  "Analytics Health Evidence",
  "App Store Connect Manual Evidence",
  "Post-Cohort Decision Record",
  "next-day open after completion",
  "docs/USER_PERCEPTION_STRESS_TEST.md",
  "Stop Conditions"
]) {
  assertIncludes(evidenceGenerator, evidenceNeedle, "iOS evidence generator");
}

for (const [label, text] of [
  ["iOS internal testing plan", iosPlan],
  ["TestFlight readiness doc", testflightReadiness],
  ["App Store Connect manual checklist", ascChecklist],
  ["Store release plan", releasePlan],
  ["iOS credentials helper", iosCredentialsHelper]
]) {
  if (text.includes("9XM386XUT7")) {
    fail(`${label} still references stale Apple Team ID 9XM386XUT7.`);
  }
}

if (failures.length > 0) {
  for (const message of failures) console.error(`BETA LIFECYCLE AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Beta lifecycle audit passed: telemetry, feedback, review template, and iOS testing plan are connected.");

#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const strict = process.argv.includes("--strict");
const failures = [];
const blockers = [];
const notes = [];
const expectedAppleTeamId = "86Y7PX98AJ";
const expectedBundleId = "com.creativethinking.three";
const expectedAscAppId = "6783818943";
const placeholderHost = "replace-with-public-host.example";

const packageJson = JSON.parse(read("package.json"));
const appConfig = require(path.join(root, "app.config.js")).expo;
const easJson = JSON.parse(read("eas.json"));
const storeConfig = JSON.parse(read("store.config.json"));
const iosPlan = read("docs/IOS_INTERNAL_TESTING.md");
const releasePlan = read("docs/STORE_RELEASE_PLAN.md");
const readinessDoc = read("docs/TESTFLIGHT_READINESS.md");
const ascChecklist = read("docs/APP_STORE_CONNECT_MANUAL_CHECKLIST.md");
const screenshotQa = read("docs/STORE_SCREENSHOT_QA.md");
const privacyPolicy = read("docs/PRIVACY_POLICY_DRAFT.md");
const storePrivacy = read("docs/STORE_PRIVACY_DECLARATIONS.md");
const betaPlan = read("docs/BETA_LEARNING_PLAN.md");
const storeListing = read("docs/STORE_LISTING_DRAFT.md");
const posthogEnvHelper = read("scripts/eas-posthog-env.command");
const posthogEasSmoke = read("scripts/verify-posthog-eas-env.mjs");
const credentialsHelper = read("scripts/eas-ios-credentials.command");
const externalStatusScript = read("scripts/ios-external-status.mjs");
const externalStatusHelper = read("scripts/ios-external-status.command");
const ascConnectHelper = read("scripts/eas-asc-connect.command");
const productionHelper = read("scripts/eas-ios-production-build.command");
const submitHelper = read("scripts/eas-ios-submit.command");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function fail(message) {
  failures.push(message);
}

function block(message) {
  blockers.push(message);
}

function note(message) {
  notes.push(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

function hasRealUrl(text, label) {
  const pattern = new RegExp(`${label}:\\s*https://(?!${placeholderHost.replaceAll(".", "\\.")})[^\\s)]+`, "i");
  return pattern.test(text);
}

function realPosthogKey(value) {
  return typeof value === "string" && value.startsWith("phc_") && !/your_project_key/i.test(value);
}

if (appConfig.ios?.bundleIdentifier !== expectedBundleId) {
  fail(`iOS bundle identifier should remain ${expectedBundleId} until the store identifier decision changes.`);
}
if (appConfig.ios?.supportsTablet !== false) fail("iOS tablet support must stay disabled for v1 TestFlight readiness.");
if (appConfig.ios?.config?.usesNonExemptEncryption !== false) fail("iOS export compliance should stay usesNonExemptEncryption=false unless encryption changes.");
if (appConfig.orientation !== "portrait") fail("iOS TestFlight QA assumes portrait phone layouts.");

if (easJson.build?.production?.ios?.simulator !== false) fail("Production iOS builds must target devices/App Store, not simulator.");
if (easJson.build?.["ios-simulator"]?.ios?.simulator !== true) fail("ios-simulator profile should stay available for local simulator QA.");
if (easJson.submit?.production?.ios === undefined) fail("eas.json must keep a production iOS submit profile.");
if (easJson.submit?.production?.ios?.ascAppId !== expectedAscAppId) fail(`Production iOS submit profile must target ASC app ID ${expectedAscAppId}.`);

for (const [label, text] of [
  ["iOS internal testing plan", iosPlan],
  ["Store release plan", releasePlan],
  ["TestFlight readiness doc", readinessDoc],
  ["iOS credentials helper", credentialsHelper]
]) {
  assertIncludes(text, expectedAppleTeamId, label);
}

for (const [label, text] of [
  ["iOS internal testing plan", iosPlan],
  ["Store release plan", releasePlan],
  ["TestFlight readiness doc", readinessDoc],
  ["store listing draft", storeListing]
]) {
  assertIncludes(text, "TestFlight", label);
}

for (const needle of [
  "eas integrations:asc:status",
  "eas integrations:asc:connect",
  "docs/APP_STORE_CONNECT_MANUAL_CHECKLIST.md",
  "pnpm eas:asc:status",
  "pnpm eas:asc:connect",
  "EXPO_PUBLIC_POSTHOG_API_KEY",
  "scripts/eas-posthog-env.command",
  "EAS_POSTHOG_ENV_READY=1",
  "POSTHOG_CAPTURE_VERIFIED=1",
  "EAS_BUILD_UPLOAD_APPROVED=1",
  "EAS_WEB_DEPLOY_APPROVED=1 pnpm eas:deploy:web",
  "APP_STORE_CONNECT_READY=1",
  "pnpm ios:external-status",
  "pnpm release:check",
  "pnpm audit:store-readiness",
  "pnpm analytics:posthog-smoke:eas",
  "pnpm analyze:beta-events -- path/to/events.ndjson",
  "Do not use screenshots from real testers",
  "no accounts, ads, AI chat, public posting, or cloud sync"
]) {
  assertIncludes(readinessDoc, needle, "TestFlight readiness doc");
}

for (const needle of [
  "Official references checked on June 24, 2026",
  "App information",
  "App privacy",
  "TestFlight overview",
  "Screenshot specifications",
  "store.config.json",
  "docs/STORE_PRIVACY_DECLARATIONS.md",
  "docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md",
  expectedBundleId,
  expectedAppleTeamId,
  "Name: `Three Ideas`",
  "Installed app display name: `THREE`",
  "App Store title: `Three Ideas`",
  "APP_STORE_CONNECT_READY=1 pnpm eas:asc:connect",
  "Data linked to the user: `No`",
  "Data used for tracking: `No`",
  "Do not mark User Content for written answers",
  "usesNonExemptEncryption=false",
  "pnpm ios:external-status",
  "pnpm ios:testflight:check"
]) {
  assertIncludes(ascChecklist, needle, "App Store Connect manual checklist");
}

for (const needle of [
  "Beta app description",
  "What to test",
  "Feedback prompt",
  "Complete onboarding challenge",
  "pnpm ios:external-status",
  "Confirm no written answer text appears in analytics events",
  "Add internal testers"
]) {
  assertIncludes(iosPlan, needle, "iOS internal testing plan");
}

for (const needle of [
  "iPhone-first",
  "Do not use screenshots from real testers",
  "Settings privacy controls",
  "No generic LLM-style marketing copy"
]) {
  assertIncludes(screenshotQa, needle, "Store screenshot QA");
}

for (const needle of [
  "Effective date: June 24, 2026",
  "Publisher: Harsh Kumar",
  "Analytics never include your written idea text or final idea text"
]) {
  assertIncludes(privacyPolicy, needle, "Privacy policy draft");
}

for (const needle of [
  "App Store App Privacy",
  "Google Play Data Safety",
  "No AI calls.",
  "Written idea text",
  "Final idea text"
]) {
  assertIncludes(storePrivacy, needle, "Store privacy declarations");
}

for (const needle of [
  "one primary product bet",
  "First-session completion is consistently above 70%",
  "No written-answer text appears in analytics verification"
]) {
  assertIncludes(betaPlan, needle, "Beta learning plan");
}

assertIncludes(productionHelper, "node scripts/guard-eas-command.mjs build", "iOS production build helper");
assertIncludes(productionHelper, "pnpm ios:testflight:check", "iOS production build helper");
assertIncludes(productionHelper, "pnpm ios:external-status", "iOS production build helper");
assertIncludes(submitHelper, "node scripts/guard-eas-command.mjs submit:ios", "iOS submit helper");
for (const needle of [
  "EXPO_PUBLIC_POSTHOG_API_KEY",
  "EXPO_PUBLIC_POSTHOG_HOST",
  "https://us.i.posthog.com",
  "--environment preview",
  "--environment production",
  "--visibility sensitive",
  "--non-interactive"
]) {
  assertIncludes(posthogEnvHelper, needle, "PostHog EAS env helper");
}
for (const needle of ["env:exec", "production", "pnpm analytics:posthog-smoke", "--non-interactive"]) {
  assertIncludes(posthogEasSmoke, needle, "PostHog EAS smoke helper");
}
assertIncludes(packageJson.scripts?.["audit:testflight-readiness"] ?? "", "node scripts/audit-testflight-readiness.mjs", "package.json TestFlight audit script");
assertIncludes(packageJson.scripts?.["ios:testflight:check"] ?? "", "audit-testflight-readiness.mjs --strict", "package.json strict TestFlight script");
assertIncludes(packageJson.scripts?.["ios:testflight:check"] ?? "", "pnpm smoke:ios-bundle", "package.json strict TestFlight script");
assertIncludes(packageJson.scripts?.["smoke:ios-bundle"] ?? "", "node scripts/smoke-ios-bundle.mjs", "package.json iOS native bundle smoke script");
if (!packageJson.devDependencies?.["babel-preset-expo"]) fail("package.json must declare babel-preset-expo for native iOS export:embed.");
assertIncludes(packageJson.scripts?.["ios:external-status"] ?? "", "node scripts/ios-external-status.mjs", "package.json iOS external status script");
assertIncludes(packageJson.scripts?.["analytics:posthog-smoke:eas"] ?? "", "node scripts/verify-posthog-eas-env.mjs", "package.json EAS PostHog smoke script");
assertIncludes(packageJson.scripts?.["eas:asc:status"] ?? "", "eas integrations:asc:status --json", "package.json ASC status script");
assertIncludes(packageJson.scripts?.["eas:asc:connect"] ?? "", "node scripts/guard-eas-command.mjs asc:connect", "package.json ASC connect script");
assertIncludes(packageJson.scripts?.["eas:asc:connect"] ?? "", "--bundle-id com.creativethinking.three", "package.json ASC connect script");
assertIncludes(packageJson.scripts?.["eas:build:ios-production"] ?? "", "pnpm ios:testflight:check", "package.json iOS production build script");
assertIncludes(packageJson.scripts?.["eas:build:ios-production"] ?? "", "pnpm ios:external-status", "package.json iOS production build script");
assertIncludes(packageJson.scripts?.["eas:build:ios-production"] ?? "", "--platform ios --profile production", "package.json iOS production build script");
assertIncludes(packageJson.scripts?.["eas:submit:ios"] ?? "", "--latest --non-interactive", "package.json iOS submit script");

for (const needle of [
  "eas",
  "whoami",
  "env:list",
  "--environment",
  "preview",
  "production",
  "EXPO_PUBLIC_POSTHOG_API_KEY",
  "EXPO_PUBLIC_POSTHOG_HOST",
  "integrations:asc:status",
  "Public store URLs",
  "Need help with THREE",
  "draft/background",
  "reminder permission",
  "replace-with-public-host.example",
  "EAS_POSTHOG_ENV_READY",
  "EAS_BUILD_UPLOAD_APPROVED",
  "APP_STORE_CONNECT_READY"
]) {
  assertIncludes(externalStatusScript, needle, "iOS external status script");
}
assertIncludes(externalStatusHelper, "node scripts/ios-external-status.mjs", "iOS external status helper");
assertIncludes(externalStatusHelper, "read-only", "iOS external status helper");
assertIncludes(submitHelper, "--latest --non-interactive", "iOS submit helper");
for (const needle of [
  "pnpm eas:asc:status",
  "guard-eas-command.mjs asc:connect",
  "integrations:asc:connect --bundle-id com.creativethinking.three",
  "APP_STORE_CONNECT_READY=1",
  "86Y7PX98AJ"
]) {
  assertIncludes(ascConnectHelper, needle, "ASC connect helper");
}

const english = storeConfig.apple?.info?.["en-US"] ?? {};
if (storeConfig.apple?.release?.automaticRelease !== false) fail("App Store release mode should remain manual for TestFlight/v1.");
if (english.title !== "Three Ideas") fail("Apple metadata title should match the App Store Connect app name Three Ideas.");
if (english.releaseNotes !== "Initial internal testing build for TestFlight.") fail("Apple release notes should stay scoped to internal testing.");
if (!String(english.description ?? "").includes("Three Ideas is a short daily thinking game")) {
  fail("Apple description must use the App Store-facing name Three Ideas.");
}
if (!String(english.description ?? "").includes("Your written answers stay on your device")) {
  fail("Apple description must include local-answer privacy claim.");
}

if (process.env.EXPO_PUBLIC_POSTHOG_API_KEY && !realPosthogKey(process.env.EXPO_PUBLIC_POSTHOG_API_KEY)) {
  block("Local EXPO_PUBLIC_POSTHOG_API_KEY is present but is not a real PostHog Project API key.");
}
if (process.env.EAS_POSTHOG_ENV_READY !== "1") {
  block("Set EAS_POSTHOG_ENV_READY=1 only after eas env:list confirms the PostHog key exists in EAS preview and production.");
}
if (process.env.POSTHOG_CAPTURE_VERIFIED !== "1") {
  block("Set POSTHOG_CAPTURE_VERIFIED=1 only after pnpm analytics:posthog-smoke:eas sends posthog_smoke_test and the event appears in PostHog.");
}
if ((process.env.EXPO_PUBLIC_ANALYTICS_DISABLED ?? "0") === "1") {
  block("EXPO_PUBLIC_ANALYTICS_DISABLED=1 would disable product-learning analytics for TestFlight.");
}
if (!hasRealUrl(releasePlan, "Public support URL")) block("Add a real public support URL to docs/STORE_RELEASE_PLAN.md.");
if (!hasRealUrl(releasePlan, "Public privacy policy URL")) block("Add a real public privacy policy URL to docs/STORE_RELEASE_PLAN.md.");
if (String(english.supportUrl ?? "").includes(placeholderHost)) block("Replace the App Store supportUrl placeholder in store.config.json.");
if (String(english.privacyPolicyUrl ?? "").includes(placeholderHost)) block("Replace the App Store privacyPolicyUrl placeholder in store.config.json.");
if (process.env.EAS_BUILD_UPLOAD_APPROVED !== "1") block("Set EAS_BUILD_UPLOAD_APPROVED=1 only after approving Expo cloud source upload.");
if (process.env.APP_STORE_CONNECT_READY !== "1") block("Set APP_STORE_CONNECT_READY=1 only after the App Store Connect app record is created and linked.");

if (releasePlan.includes("not connected to an App Store Connect app yet")) {
  note("App Store Connect is documented as not connected yet; run eas integrations:asc:status after creating the app record.");
}

if (failures.length > 0) {
  for (const message of failures) console.error(`TESTFLIGHT READINESS AUDIT ERROR: ${message}`);
  process.exit(1);
}

if (blockers.length > 0) {
  for (const message of blockers) {
    const prefix = strict ? "TESTFLIGHT READINESS BLOCKER" : "TESTFLIGHT READINESS NOTE";
    console.error(`${prefix}: ${message}`);
  }
  if (strict) process.exit(1);
}

for (const message of notes) console.warn(`TESTFLIGHT READINESS NOTE: ${message}`);
console.log(
  strict
    ? "TestFlight readiness audit passed in strict mode: iOS beta prerequisites are satisfied."
    : "TestFlight readiness audit passed: local iOS beta plan, metadata, screenshots, privacy, and helper commands are aligned."
);

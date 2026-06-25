#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

const declarations = read("docs/STORE_PRIVACY_DECLARATIONS.md");
const analyticsSchema = read("docs/ANALYTICS_SCHEMA.md");
const privacyPolicy = read("docs/PRIVACY_POLICY_DRAFT.md");
const releasePlan = read("docs/STORE_RELEASE_PLAN.md");
const storeListing = read("docs/STORE_LISTING_DRAFT.md");
const privacyAudit = read("scripts/audit-privacy.mjs");
const packageJson = JSON.parse(read("package.json"));

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function fail(message) {
  failures.push(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

for (const needle of [
  "No account.",
  "No cloud sync.",
  "No ads.",
  "No AI calls.",
  "No remote push-token registration.",
  "No third-party analytics SDK.",
  "Written idea text and final idea text stay on device",
  "Random app install ID",
  "Challenge IDs and sequence numbers",
  "Stage transitions and draft/background context",
  "Feedback prompt started",
  "Analytics never include written idea text",
  "Data linked to the user: `No`",
  "Data used for tracking: `No`",
  "Identifiers: collected",
  "Usage Data: collected",
  "Data encrypted in transit: `Yes`",
  "Users can request data deletion: `No`",
  "Data is optional: `Yes`",
  "Device or other IDs",
  "App activity",
  "App info and performance",
  "Advertising ID",
  "Update these declarations before adding crash reporting"
]) {
  assertIncludes(declarations, needle, "Store privacy declarations");
}

for (const eventName of [
  "app_open",
  "screen_view",
  "stage_transition",
  "challenge_completed",
  "settings_changed",
  "feedback_started",
  "data_export_started",
  "local_data_deleted"
]) {
  assertIncludes(analyticsSchema, `### ${eventName}`, "Analytics schema");
}

for (const needle of [
  "Analytics never include your written idea text or final idea text.",
  "Usage analytics can be turned off in Settings.",
  "draft resume and app background context",
  "feedback prompt, data export, or local data deletion action",
  "Version 1 does not include advertising SDKs, account providers, cloud sync, or AI services."
]) {
  assertIncludes(privacyPolicy, needle, "Privacy policy draft");
}

for (const needle of [
  "docs/STORE_PRIVACY_DECLARATIONS.md",
  "App privacy summary",
  "No written answer text collected.",
  "No advertising data"
]) {
  assertIncludes(storeListing + "\n" + releasePlan, needle, "Store listing/release docs");
}

assertIncludes(privacyAudit, "forbiddenAnalyticsKeys", "Privacy audit");
assertIncludes(packageJson.scripts?.check ?? "", "audit:store-privacy", "package.json check script");

if (failures.length > 0) {
  for (const message of failures) console.error(`STORE PRIVACY AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Store privacy audit passed: App Store privacy and Play Data Safety declarations match v1 analytics/privacy claims.");

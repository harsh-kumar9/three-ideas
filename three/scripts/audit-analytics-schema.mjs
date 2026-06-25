#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

function fail(message) {
  failures.push(message);
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

const eventsSource = read("src/analytics/events.ts");
const schema = read("docs/ANALYTICS_SCHEMA.md");
const packageJson = JSON.parse(read("package.json"));
const posthogSmoke = read("scripts/verify-posthog-capture.mjs");
const posthogEasSmoke = read("scripts/verify-posthog-eas-env.mjs");

const eventUnion = eventsSource.split("export interface AnalyticsEventProperties")[0];
const eventNames = [...eventUnion.matchAll(/\|\s*"([^"]+)"/g)].map((match) => match[1]);
const propertyNames = [...eventsSource.matchAll(/^\s*([a-zA-Z][a-zA-Z0-9]*)\??:/gm)].map((match) => match[1]);

for (const eventName of eventNames) {
  if (!schema.includes(`### ${eventName}`)) {
    fail(`docs/ANALYTICS_SCHEMA.md must document event ${eventName}.`);
  }
}

for (const propertyName of propertyNames) {
  if (!schema.includes(`\`${propertyName}\``)) {
    fail(`docs/ANALYTICS_SCHEMA.md must document property ${propertyName}.`);
  }
}

for (const requiredPhrase of [
  "must never include written idea text",
  "posthog_smoke_test",
  "final idea text",
  "Before adding or changing analytics",
  "src/analytics/events.ts",
  "docs/STORE_RELEASE_PLAN.md",
  "docs/PRIVACY_POLICY_DRAFT.md"
]) {
  if (!schema.includes(requiredPhrase)) {
    fail(`docs/ANALYTICS_SCHEMA.md must include: ${requiredPhrase}`);
  }
}

if (eventNames.length !== new Set(eventNames).size) fail("Analytics event names must be unique.");
if (propertyNames.length !== new Set(propertyNames).size) fail("Analytics property names must be unique.");

if (packageJson.scripts?.["analytics:posthog-smoke"] !== "node scripts/verify-posthog-capture.mjs") {
  fail("package.json must expose analytics:posthog-smoke.");
}
if (packageJson.scripts?.["analytics:posthog-smoke:dry-run"] !== "node scripts/verify-posthog-capture.mjs --dry-run") {
  fail("package.json must expose analytics:posthog-smoke:dry-run.");
}
if (packageJson.scripts?.["analytics:posthog-smoke:eas"] !== "node scripts/verify-posthog-eas-env.mjs") {
  fail("package.json must expose analytics:posthog-smoke:eas.");
}
if (packageJson.scripts?.["analytics:posthog-smoke:eas:preview"] !== "node scripts/verify-posthog-eas-env.mjs preview") {
  fail("package.json must expose analytics:posthog-smoke:eas:preview.");
}

for (const needle of [
  "EXPO_PUBLIC_POSTHOG_API_KEY",
  "EXPO_PUBLIC_POSTHOG_HOST",
  "https://us.i.posthog.com",
  "posthog_smoke_test",
  "three-release-smoke",
  "containsPrivateText",
  "/capture/",
  "--dry-run",
  "forbidden"
]) {
  if (!posthogSmoke.includes(needle)) fail(`PostHog smoke script must include: ${needle}`);
}

for (const needle of ["env:exec", "production", "preview", "pnpm analytics:posthog-smoke", "--non-interactive"]) {
  if (!posthogEasSmoke.includes(needle)) fail(`PostHog EAS smoke script must include: ${needle}`);
}

if (failures.length > 0) {
  for (const message of failures) console.error(`ANALYTICS SCHEMA ERROR: ${message}`);
  process.exit(1);
}

console.log(`Analytics schema audit passed: ${eventNames.length} events and ${propertyNames.length} properties documented.`);

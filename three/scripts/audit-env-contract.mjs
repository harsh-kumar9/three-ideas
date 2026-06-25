#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

const envExample = read(".env.example");
const appConfig = read("app.config.js");
const clientEnvTypes = read("src/env.d.ts");
const analyticsClient = read("src/analytics/client.ts");
const storeReadiness = read("scripts/audit-store-readiness.mjs");
const easGuard = read("scripts/guard-eas-command.mjs");
const storeRelease = read("docs/STORE_RELEASE_PLAN.md");
const readme = read("README.md");

const publicEnv = [
  "EXPO_PUBLIC_POSTHOG_API_KEY",
  "EXPO_PUBLIC_POSTHOG_HOST",
  "EXPO_PUBLIC_ANALYTICS_DISABLED"
];
const identityEnv = [
  "APP_NAME",
  "EXPO_APP_SLUG",
  "EXPO_APP_SCHEME",
  "IOS_BUNDLE_IDENTIFIER",
  "IOS_BUILD_NUMBER",
  "ANDROID_PACKAGE",
  "ANDROID_VERSION_CODE"
];
const commandGuardEnv = [
  "EAS_BUILD_UPLOAD_APPROVED",
  "EAS_WEB_DEPLOY_APPROVED",
  "APP_STORE_CONNECT_READY",
  "PLAY_CONSOLE_READY"
];
const storeReadinessGuardEnv = [
  "EAS_BUILD_UPLOAD_APPROVED",
  "APP_STORE_CONNECT_READY",
  "PLAY_CONSOLE_READY"
];
const externalReadinessEnv = [
  "EAS_POSTHOG_ENV_READY",
  "POSTHOG_CAPTURE_VERIFIED"
];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function fail(message) {
  failures.push(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

function assertEnvExample(name) {
  if (!new RegExp(`^${name}=`, "m").test(envExample)) {
    fail(`.env.example must include ${name}=...`);
  }
}

for (const name of [...publicEnv, ...identityEnv, ...commandGuardEnv, ...externalReadinessEnv]) {
  assertEnvExample(name);
  assertIncludes(storeRelease, name, "Store release plan");
}

for (const name of publicEnv) {
  assertIncludes(clientEnvTypes, name, "src/env.d.ts");
  assertIncludes(analyticsClient, name, "analytics client");
}

for (const name of identityEnv) {
  assertIncludes(appConfig, `process.env.${name}`, "app.config.js");
}

for (const name of commandGuardEnv) {
  assertIncludes(easGuard, name, "EAS command guard");
  assertIncludes(readme, name, "README");
}
assertIncludes(easGuard, "asc:connect", "EAS command guard");

for (const name of storeReadinessGuardEnv) {
  assertIncludes(storeReadiness, name, "store readiness audit");
}

for (const name of externalReadinessEnv) {
  assertIncludes(storeReadiness, name, "store readiness audit");
  assertIncludes(readme, name, "README");
}

for (const [name, fileText, label] of [
  ["EAS_BUILD_UPLOAD_APPROVED", storeReadiness, "store readiness audit"],
  ["APP_STORE_CONNECT_READY", storeReadiness, "store readiness audit"],
  ["PLAY_CONSOLE_READY", storeReadiness, "store readiness audit"],
  ["EAS_BUILD_UPLOAD_APPROVED", easGuard, "EAS command guard"],
  ["EAS_WEB_DEPLOY_APPROVED", easGuard, "EAS command guard"],
  ["APP_STORE_CONNECT_READY", easGuard, "EAS command guard"],
  ["PLAY_CONSOLE_READY", easGuard, "EAS command guard"]
]) {
  if (!new RegExp(`process\\.env\\.${name}\\s*!==\\s*"1"`).test(fileText)) {
    fail(`${label} must require ${name} === "1".`);
  }
}

if (!/EXPO_PUBLIC_ANALYTICS_DISABLED\s*\?\?\s*"0"\)\s*===\s*"1"/.test(storeReadiness)) {
  fail('store readiness audit must treat EXPO_PUBLIC_ANALYTICS_DISABLED=1 as a beta blocker.');
}

if (failures.length > 0) {
  for (const message of failures) console.error(`ENV CONTRACT AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Environment contract audit passed: env template, app config, analytics, deployment guards, and docs are aligned.");

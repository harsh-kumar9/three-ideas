#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

const packageJson = read("package.json", true);
const eventTypes = read("src/analytics/events.ts");
const privacyPolicy = read("docs/PRIVACY_POLICY_DRAFT.md");
const storeListing = read("docs/STORE_LISTING_DRAFT.md");
const releasePlan = read("docs/STORE_RELEASE_PLAN.md");
const analyticsSchema = read("docs/ANALYTICS_SCHEMA.md");
const storePrivacy = read("docs/STORE_PRIVACY_DECLARATIONS.md");

function read(relativePath, json = false) {
  const text = fs.readFileSync(path.join(root, relativePath), "utf8");
  return json ? JSON.parse(text) : text;
}

function fail(message) {
  failures.push(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

const forbiddenAnalyticsKeys = [
  "answer",
  "answers",
  "idea",
  "ideas",
  "ideaText",
  "finalPath",
  "freeText",
  "rawText",
  "promptText",
  "choiceText",
  "responseText",
  "pathText"
];

for (const key of forbiddenAnalyticsKeys) {
  const exactKey = new RegExp(`\\b${key}\\??\\s*:`);
  if (exactKey.test(eventTypes)) fail(`AnalyticsEventProperties must not expose text-like key "${key}".`);
}

for (const sourceFile of listSourceFiles(path.join(root, "app")).concat(listSourceFiles(path.join(root, "src")))) {
  const relativePath = path.relative(root, sourceFile);
  const text = fs.readFileSync(sourceFile, "utf8");
  for (const block of extractAnalyticsBlocks(text)) {
    for (const key of forbiddenAnalyticsKeys) {
      const exactKey = new RegExp(`\\b${key}\\s*:`);
      if (exactKey.test(block)) fail(`${relativePath} sends forbidden analytics property "${key}".`);
    }
    if (/JSON\.stringify|buildExportDocument|response\.ideas|response\.finalPath/.test(block)) {
      fail(`${relativePath} analytics block appears to reference local answer text.`);
    }
  }
}

const disallowedPackages = [
  "posthog-js",
  "posthog-react-native",
  "@segment/analytics-react-native",
  "@amplitude/react-native",
  "@react-native-firebase/analytics",
  "@sentry/react-native"
];
const allDeps = { ...packageJson.dependencies, ...packageJson.devDependencies };
for (const name of disallowedPackages) {
  if (allDeps[name]) fail(`Unexpected third-party telemetry package installed: ${name}.`);
}

assertIncludes(privacyPolicy, "Analytics never include your written idea text or final idea text.", "Privacy policy");
assertIncludes(privacyPolicy, "Version 1 does not include advertising SDKs, account providers, cloud sync, or AI services.", "Privacy policy");
assertIncludes(privacyPolicy, "Usage analytics can be turned off in Settings.", "Privacy policy");
assertIncludes(privacyPolicy, "draft resume and app background context", "Privacy policy");
assertIncludes(privacyPolicy, "reminder permission result", "Privacy policy");
assertIncludes(privacyPolicy, "feedback prompt, data export, or local data deletion action", "Privacy policy");
assertIncludes(releasePlan, "No third-party analytics SDK", "Store release plan");
assertIncludes(releasePlan, "No AI calls.", "Store release plan");
assertIncludes(releasePlan, "User-written answers remain in local device storage", "Store release plan");
assertIncludes(analyticsSchema, "Analytics must never include written idea text", "Analytics schema");
assertIncludes(analyticsSchema, "final idea text", "Analytics schema");
assertIncludes(storePrivacy, "Data linked to the user: `No`", "Store privacy declarations");
assertIncludes(storePrivacy, "Data used for tracking: `No`", "Store privacy declarations");
assertIncludes(storePrivacy, "Device or other IDs", "Store privacy declarations");
assertIncludes(storePrivacy, "App activity", "Store privacy declarations");
assertIncludes(storePrivacy, "Written idea text and final idea text stay on device", "Store privacy declarations");
assertIncludes(storeListing, "There are no accounts, ads, social feeds, AI chats, or public posts.", "Store listing");
assertIncludes(storeListing, "Avoid screenshots that show personal written answers from real testers.", "Store listing");

const claimsSurface = storeListing.split("## Claims to avoid")[0];
for (const phrase of [
  "improves intelligence",
  "treats",
  "diagnoses",
  "measures creativity",
  "personalized coaching",
  "AI-powered",
  "guaranteed"
]) {
  if (new RegExp(phrase, "i").test(claimsSurface)) {
    fail(`Store listing makes a prohibited or high-risk claim before the claims-to-avoid section: ${phrase}`);
  }
}

if (failures.length > 0) {
  for (const message of failures) console.error(`PRIVACY AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Privacy audit passed: analytics calls, telemetry dependencies, and store/privacy claims match v1 promises.");

function extractAnalyticsBlocks(text) {
  const blocks = [];
  const callPattern = /\b(?:track|trackAnalytics)\s*\(/g;
  let match;
  while ((match = callPattern.exec(text)) !== null) {
    let cursor = match.index;
    let depth = 0;
    let started = false;
    while (cursor < text.length) {
      const char = text[cursor];
      if (char === "(") {
        depth += 1;
        started = true;
      } else if (char === ")") {
        depth -= 1;
        if (started && depth === 0) {
          blocks.push(text.slice(match.index, cursor + 1));
          break;
        }
      }
      cursor += 1;
    }
  }
  return blocks;
}

function listSourceFiles(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listSourceFiles(entryPath);
    if (/\.(ts|tsx)$/.test(entry.name)) return [entryPath];
    return [];
  });
}

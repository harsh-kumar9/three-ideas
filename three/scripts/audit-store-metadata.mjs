#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

const packageJson = JSON.parse(read("package.json"));
const metadata = JSON.parse(read("store.config.json"));
const storeListing = read("docs/STORE_LISTING_DRAFT.md");
const storeRelease = read("docs/STORE_RELEASE_PLAN.md");
const ascChecklist = read("docs/APP_STORE_CONNECT_MANUAL_CHECKLIST.md");
const urlApplyScript = read("scripts/apply-store-urls.mjs");
const urlApplyHelper = read("scripts/apply-store-urls.command");

const apple = metadata.apple ?? {};
const english = apple.info?.["en-US"] ?? {};
const placeholderHost = "replace-with-public-host.example";

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function fail(message) {
  failures.push(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

function assertHttpsUrl(value, label) {
  if (typeof value !== "string" || !value.startsWith("https://")) {
    fail(`${label} must be an https URL.`);
  }
}

if (metadata.configVersion !== 0) fail("store.config.json configVersion must be 0.");
if (apple.version !== packageJson.version) fail(`Apple metadata version must match package version ${packageJson.version}.`);
if (apple.release?.automaticRelease !== false) fail("Apple metadata should use manual release for v1.");
if (apple.release?.phasedRelease !== false) fail("Apple phased release should stay off until production launch strategy is decided.");

if (JSON.stringify(apple.categories) !== JSON.stringify([["GAMES", "GAMES_PUZZLE"], "EDUCATION"])) {
  fail('Apple metadata categories should be [["GAMES","GAMES_PUZZLE"],"EDUCATION"].');
}

if (english.title !== "Three Ideas") fail("Apple en-US title must be Three Ideas.");
if (english.subtitle !== "Three ideas. One twist.") fail("Apple en-US subtitle must be Three ideas. One twist.");
assertIncludes(english.description ?? "", "Three Ideas is a short daily thinking game for practicing flexible choices.", "Apple en-US description");
assertIncludes(english.description ?? "", "There are no accounts, ads, social feeds, AI chats, or public posts.", "Apple en-US description");
assertIncludes(english.description ?? "", "Your written answers stay on your device unless you choose to export them.", "Apple en-US description");
assertIncludes(english.promoText ?? "", "Write three possible ideas", "Apple en-US promoText");
assertIncludes(english.releaseNotes ?? "", "Initial internal testing build", "Apple release notes");

for (const keyword of ["creativity", "thinking game", "decision making", "daily challenge", "reflection"]) {
  if (!english.keywords?.includes(keyword)) fail(`Apple keywords must include ${keyword}.`);
}

assertHttpsUrl(english.supportUrl, "Apple supportUrl");
assertHttpsUrl(english.privacyPolicyUrl, "Apple privacyPolicyUrl");

for (const [label, value] of [
  ["supportUrl", english.supportUrl],
  ["privacyPolicyUrl", english.privacyPolicyUrl]
]) {
  if (value?.includes(placeholderHost)) {
    assertIncludes(storeRelease, placeholderHost, "Store release plan");
  }
}

for (const needle of [
  "App Store description",
  "Store app name: `Three Ideas`",
  "In-app display name: `THREE`",
  "Three Ideas is a short daily thinking game for practicing flexible choices.",
  "No written answer text collected."
]) {
  assertIncludes(storeListing, needle, "Store listing draft");
}

for (const needle of [
  "App information",
  "App privacy",
  "TestFlight overview",
  "Screenshot specifications",
  "store.config.json",
  "docs/STORE_LISTING_DRAFT.md",
  "docs/STORE_PRIVACY_DECLARATIONS.md",
  "docs/STORE_SCREENSHOT_QA.md",
  "docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md",
  "com.creativethinking.three",
  "86Y7PX98AJ",
  "Name: `Three Ideas`",
  "Installed app display name: `THREE`",
  "App Store title: `Three Ideas`",
  "Games / Puzzle",
  "Data linked to the user: `No`",
  "Data used for tracking: `No`",
  "Do not mark User Content for written answers",
  "usesNonExemptEncryption=false",
  "pnpm release:check",
  "pnpm ios:testflight:check",
  "pnpm eas:metadata:lint"
]) {
  assertIncludes(ascChecklist, needle, "App Store Connect manual checklist");
}

for (const needle of [
  "store.config.json",
  "pnpm eas:metadata:lint",
  "pnpm store:apply-urls",
  "APP_STORE_CONNECT_READY=1"
]) {
  assertIncludes(storeRelease, needle, "Store release plan");
}

if (String(english.supportUrl ?? "").includes(placeholderHost) || String(english.privacyPolicyUrl ?? "").includes(placeholderHost)) {
  assertIncludes(storeRelease, placeholderHost, "Store release plan");
}

if (packageJson.scripts?.["store:apply-urls"] !== "node scripts/apply-store-urls.mjs") {
  fail("package.json must expose store:apply-urls for support/privacy URL updates.");
}

for (const needle of [
  "--support-url",
  "--privacy-url",
  "store.config.json",
  "docs/STORE_RELEASE_PLAN.md",
  "https:",
  "/support",
  "/privacy",
  "replace-with-public-host.example",
  "localhost"
]) {
  assertIncludes(urlApplyScript, needle, "Store URL apply script");
}

for (const needle of [
  "node scripts/apply-store-urls.mjs",
  "pnpm audit:store-metadata",
  "Public support URL",
  "Public privacy policy URL"
]) {
  assertIncludes(urlApplyHelper, needle, "Store URL apply helper");
}

if (failures.length > 0) {
  for (const message of failures) console.error(`STORE METADATA AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Store metadata audit passed: App Store metadata scaffold matches listing, privacy claims, and release guards.");

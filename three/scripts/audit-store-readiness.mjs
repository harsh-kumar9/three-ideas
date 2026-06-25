#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const appConfig = require(path.join(root, "app.config.js")).expo;
const blockers = [];
const notes = [];

function block(message) {
  blockers.push(message);
}

function note(message) {
  notes.push(message);
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function hasRealUrl(text, label) {
  const pattern = new RegExp(`${label}:\\s*https://[^\\s)]+`, "i");
  return pattern.test(text);
}

const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
if (posthogKey && (!posthogKey.startsWith("phc_") || /your_project_key/i.test(posthogKey))) {
  block("Local EXPO_PUBLIC_POSTHOG_API_KEY is present but is not a real PostHog Project API key.");
}
if (process.env.EAS_POSTHOG_ENV_READY !== "1") {
  block("Set EAS_POSTHOG_ENV_READY=1 only after eas env:list confirms the PostHog key exists in EAS preview and production.");
}
if (process.env.POSTHOG_CAPTURE_VERIFIED !== "1") {
  block("Set POSTHOG_CAPTURE_VERIFIED=1 only after pnpm analytics:posthog-smoke:eas sends posthog_smoke_test and the event appears in PostHog.");
}

if ((process.env.EXPO_PUBLIC_ANALYTICS_DISABLED ?? "0") === "1") {
  block("EXPO_PUBLIC_ANALYTICS_DISABLED=1 would disable product-learning analytics for the beta build.");
}

const privacyPolicy = read("docs/PRIVACY_POLICY_DRAFT.md");
if (/Effective date:\s*TBD/i.test(privacyPolicy)) block("Replace privacy policy Effective date: TBD.");
if (/Publisher:\s*TBD/i.test(privacyPolicy)) block("Replace privacy policy Publisher: TBD.");
if (/Contact:\s*TBD/i.test(privacyPolicy)) block("Replace privacy policy Contact: TBD.");

const releasePlan = read("docs/STORE_RELEASE_PLAN.md");
if (!hasRealUrl(releasePlan, "Public support URL")) {
  block("Add a public support URL to docs/STORE_RELEASE_PLAN.md.");
}
if (!hasRealUrl(releasePlan, "Public privacy policy URL")) {
  block("Add a public privacy policy URL to docs/STORE_RELEASE_PLAN.md.");
}

const storeConfig = read("store.config.json");
if (/replace-with-public-host\.example/i.test(storeConfig)) {
  block("Replace placeholder support/privacy URLs in store.config.json before App Store metadata push.");
}

if (process.env.EAS_BUILD_UPLOAD_APPROVED !== "1") {
  block("Set EAS_BUILD_UPLOAD_APPROVED=1 only after explicitly approving Expo cloud source upload.");
}

if (process.env.APP_STORE_CONNECT_READY !== "1") {
  block("Set APP_STORE_CONNECT_READY=1 only after the App Store Connect app record and signing access are ready.");
}

if (process.env.PLAY_CONSOLE_READY !== "1") {
  note("PLAY_CONSOLE_READY is not set; Android internal testing will still need Play Console setup.");
}

if (appConfig.ios?.bundleIdentifier === "com.creativethinking.three") {
  note("Using default iOS bundle identifier com.creativethinking.three; confirm this is final before first store submission.");
}

if (appConfig.android?.package === "com.creativethinking.three") {
  note("Using default Android package com.creativethinking.three; confirm this is final before first Play upload.");
}

if (notes.length > 0) {
  for (const message of notes) console.warn(`STORE READINESS NOTE: ${message}`);
}

if (blockers.length > 0) {
  for (const message of blockers) console.error(`STORE READINESS BLOCKER: ${message}`);
  process.exit(1);
}

console.log("Store readiness audit passed: external beta/store prerequisites are explicitly satisfied.");

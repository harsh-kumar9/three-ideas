#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

const perceptionPlan = read("docs/USER_PERCEPTION_STRESS_TEST.md");
const betaPlan = read("docs/BETA_LEARNING_PLAN.md");
const reviewTemplate = read("docs/BETA_BUILD_REVIEW_TEMPLATE.md");
const designSystem = read("docs/DESIGN_SYSTEM.md");
const storeListing = read("docs/STORE_LISTING_DRAFT.md");
const screenshotQa = read("docs/STORE_SCREENSHOT_QA.md");
const packageJson = JSON.parse(read("package.json"));

const requiredSurfaces = [
  "Today",
  "Three idea entry",
  "Pick one",
  "Twist/adaptation",
  "Complete/Trail replay",
  "Settings",
  "Support and Privacy"
];

const requiredSignals = [
  "First-session completion above 70%",
  "Median first completion time under 5 minutes",
  "Fewer than 25% of starters drop before `choose`",
  "Fewer than 30% background during `ideate` before `choose`",
  "Fewer than 20% need a nudge before three ideas",
  "Testers can explain the loop in their own words",
  "No tester believes answers are sent to AI"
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

for (const surface of requiredSurfaces) {
  assertIncludes(perceptionPlan, surface, "User perception stress test");
}

for (const signal of requiredSignals) {
  assertIncludes(perceptionPlan, signal, "User perception stress test");
}

for (const phrase of [
  "generic",
  "AI-generated",
  "homework-like",
  "one obvious next action",
  "No overlap, clipping, or awkward wrapping",
  "Minimum 44px tap targets",
  "twist surface must feel distinct",
  "Use analytics and quotes together",
  "one product bet for the next build"
]) {
  assertIncludes(perceptionPlan, phrase, "User perception stress test");
}

assertIncludes(betaPlan, "First-session completion is consistently above 70%", "Beta learning plan");
assertIncludes(betaPlan, "Testers can explain the loop in their own words", "Beta learning plan");
assertIncludes(reviewTemplate, "Design perception notes", "Beta build review template");
assertIncludes(reviewTemplate, "Any screen clipped, wrapped awkwardly, or felt visually generic", "Beta build review template");
assertIncludes(designSystem, "generic productivity app", "Design system");
assertIncludes(storeListing, "Screenshot plan", "Store listing draft");
assertIncludes(screenshotQa, "No generic LLM-style marketing copy", "Store screenshot QA");
assertIncludes(screenshotQa, "Do not use screenshots from real testers", "Store screenshot QA");
assertIncludes(packageJson.scripts?.check ?? "", "audit:user-perception", "package.json check script");

if (failures.length > 0) {
  for (const message of failures) console.error(`USER PERCEPTION AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("User perception audit passed: visual QA, friction drills, interest signals, and beta decisions are documented.");

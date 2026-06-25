#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

const journeyTest = read("test/journey.test.ts");
const userPerception = read("docs/USER_PERCEPTION_STRESS_TEST.md");
const betaPlan = read("docs/BETA_LEARNING_PLAN.md");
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
  "product journey stress tests",
  "first session",
  "weak duplicate input",
  "resumes an interrupted draft",
  "replayed as practice",
  "deletes drafts and resets local data",
  "selectToday",
  "selectCompletedResponses",
  "selectInsights",
  "CONTINUE_IDEAS",
  "LOCK_CHOICE",
  "REVEAL_TWIST",
  "RESET_ALL_DATA"
]) {
  assertIncludes(journeyTest, needle, "test/journey.test.ts");
}

for (const needle of [
  "Start a challenge, write one idea, background the app, then resume.",
  "Write three weak ideas, use a nudge, then continue.",
  "Finish, open Trail, and decide whether the saved idea is worth reviewing.",
  "Turn Usage analytics off, export data, and delete local data."
]) {
  assertIncludes(userPerception, needle, "User perception stress test");
}

assertIncludes(betaPlan, "Test matrix", "Beta learning plan");
assertIncludes(packageJson.scripts?.check ?? "", "audit:journey-coverage", "package.json check script");

if (failures.length > 0) {
  for (const message of failures) console.error(`JOURNEY COVERAGE AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Journey coverage audit passed: product-critical reducer flows are covered by dedicated journey tests.");

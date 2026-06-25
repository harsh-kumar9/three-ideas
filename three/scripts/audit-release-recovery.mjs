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

const playbookPath = path.join(root, "docs", "RELEASE_RECOVERY_PLAYBOOK.md");
if (!fs.existsSync(playbookPath)) {
  fail("docs/RELEASE_RECOVERY_PLAYBOOK.md is required for release recovery readiness.");
}

const playbook = fs.existsSync(playbookPath) ? read("docs/RELEASE_RECOVERY_PLAYBOOK.md") : "";
const readme = read("README.md");
const releasePlan = read("docs/STORE_RELEASE_PLAN.md");
const iosPlan = read("docs/IOS_INTERNAL_TESTING.md");
const betaReview = read("docs/BETA_BUILD_REVIEW_TEMPLATE.md");
const evidenceGenerator = read("scripts/generate-ios-evidence.mjs");
const packageJson = JSON.parse(read("package.json"));

for (const needle of [
  "P0 Privacy",
  "P0 Data loss",
  "P1 First-session break",
  "P1 Trust break",
  "P2 Learning break",
  "P2 Perception break",
  "Pause wider testing",
  "pnpm release:check",
  "pnpm audit:store-readiness",
  "pnpm analyze:beta-events -- path/to/events.ndjson",
  "TestFlight actions",
  "Play internal testing actions",
  "Do not ask testers to email screenshots or exports containing written answers",
  "Manual flows retested",
  "analytics for the build are decision-grade"
]) {
  assertIncludes(playbook, needle, "Release recovery playbook");
}

assertIncludes(packageJson.scripts?.["audit:release-recovery"] ?? "", "node scripts/audit-release-recovery.mjs", "package.json release recovery audit");
assertIncludes(packageJson.scripts?.["generate:ios-evidence"] ?? "", "node scripts/generate-ios-evidence.mjs", "package.json iOS evidence generator");
assertIncludes(packageJson.scripts?.check ?? "", "audit:release-recovery", "package.json check script");
assertIncludes(readme, "Release recovery playbook", "README");
assertIncludes(releasePlan, "docs/RELEASE_RECOVERY_PLAYBOOK.md", "Store release plan");
assertIncludes(iosPlan, "docs/RELEASE_RECOVERY_PLAYBOOK.md", "iOS internal testing plan");
assertIncludes(betaReview, "Recovery event", "Beta build review template");
assertIncludes(evidenceGenerator, "release-evidence", "iOS evidence generator");
assertIncludes(evidenceGenerator, "Required Command Evidence", "iOS evidence generator");
assertIncludes(evidenceGenerator, "Stop Conditions", "iOS evidence generator");

if (failures.length > 0) {
  for (const message of failures) console.error(`RELEASE RECOVERY AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Release recovery audit passed: incident severity, stop rules, hotfix gates, and tester communication are documented.");

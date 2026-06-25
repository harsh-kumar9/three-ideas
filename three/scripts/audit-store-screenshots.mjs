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

const docPath = path.join(root, "docs", "STORE_SCREENSHOT_QA.md");
if (!fs.existsSync(docPath)) {
  fail("docs/STORE_SCREENSHOT_QA.md is required for screenshot/store asset QA.");
}

const screenshotQa = fs.existsSync(docPath) ? read("docs/STORE_SCREENSHOT_QA.md") : "";
const storeListing = read("docs/STORE_LISTING_DRAFT.md");
const storeRelease = read("docs/STORE_RELEASE_PLAN.md");
const designSystem = read("docs/DESIGN_SYSTEM.md");
const readme = read("README.md");
const packageJson = JSON.parse(read("package.json"));

for (const needle of [
  "Official references checked on June 24, 2026",
  "Verify both official pages again before final upload",
  "Capture the actual app, not marketing slides",
  "Today: brand mark, daily challenge, primary action",
  "Three idea entry: three editable ideas and the guidance surface",
  "Pick one: one selected idea and reason choices",
  "Twist/adaptation: twist surface and the adaptation choices",
  "Complete or Trail replay: saved idea feels worth keeping",
  "Settings privacy controls",
  "Do not use screenshots from real testers",
  "Covered market walk",
  "Library map game",
  "Snack tasting",
  "iPhone-first and `ios.supportsTablet` is disabled",
  "1320 x 2868",
  "1284 x 2778",
  "JPEG or 24-bit PNG with no alpha",
  "1024 x 500",
  "No generic LLM-style marketing copy",
  "Run `pnpm release:check`"
]) {
  assertIncludes(screenshotQa, needle, "Store screenshot QA");
}

for (const needle of [
  "Screenshot plan",
  "Capture the actual product UI, not marketing slides.",
  "Avoid screenshots that show personal written answers from real testers."
]) {
  assertIncludes(storeListing, needle, "Store listing draft");
}

for (const needle of [
  "App Store screenshots for iPhone sizes",
  "Google Play phone screenshots",
  "Google Play feature graphic",
  "docs/STORE_SCREENSHOT_QA.md"
]) {
  assertIncludes(storeRelease, needle, "Store release plan");
}

assertIncludes(designSystem, "Capture iPhone simulator screenshots", "Design system");
assertIncludes(readme, "Store screenshot QA", "README");
assertIncludes(packageJson.scripts?.["audit:store-screenshots"] ?? "", "node scripts/audit-store-screenshots.mjs", "package.json store screenshot audit");
assertIncludes(packageJson.scripts?.check ?? "", "audit:store-screenshots", "package.json check script");

if (failures.length > 0) {
  for (const message of failures) console.error(`STORE SCREENSHOT AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Store screenshot audit passed: screenshot surfaces, safe sample content, platform notes, and visual QA are documented.");

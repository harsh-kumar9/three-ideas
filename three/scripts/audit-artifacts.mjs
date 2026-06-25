#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const dist = path.join(root, "dist");
const failures = [];

function fail(message) {
  failures.push(message);
}

function assertFile(relativePath) {
  const filePath = path.join(dist, relativePath);
  if (!fs.existsSync(filePath)) fail(`Missing exported file: dist/${relativePath}`);
}

for (const route of [
  "index.html",
  "privacy.html",
  "settings.html",
  "support.html",
  "trail/index.html",
  "trail/[responseId].html",
  "play/[challengeId].html",
  "+not-found.html",
  "_sitemap.html",
  "_expo/.routes.json"
]) {
  assertFile(route);
}

const files = listFiles(dist);
const artifactText = files
  .filter((filePath) => /\.(html|js|json)$/.test(filePath))
  .map((filePath) => fs.readFileSync(filePath, "utf8"))
  .join("\n");

for (const [label, needle] of [
  ["privacy route copy", "Your answers stay on this device"],
  ["privacy analytics copy", "never include written idea text or final idea text"],
  ["privacy lifecycle analytics copy", "draft/background"],
  ["privacy reminder analytics copy", "reminder permission"],
  ["support route copy", "Need help with THREE"],
  ["support feedback copy", "The feedback prompt does not attach your saved answers"]
]) {
  if (!artifactText.includes(needle)) fail(`Exported artifact is missing ${label}: ${needle}`);
}

const jsFiles = files.filter((filePath) => filePath.endsWith(".js"));
if (jsFiles.length === 0) fail("No JavaScript bundle found in dist.");

const maxBundleBytes = 3.5 * 1024 * 1024;
const maxTotalJsBytes = 4 * 1024 * 1024;
let totalJsBytes = 0;
for (const filePath of jsFiles) {
  const size = fs.statSync(filePath).size;
  totalJsBytes += size;
  if (size > maxBundleBytes) {
    fail(`${path.relative(root, filePath)} is ${(size / 1024 / 1024).toFixed(2)}MB; expected <= 3.5MB.`);
  }
}
if (totalJsBytes > maxTotalJsBytes) {
  fail(`Total exported JS is ${(totalJsBytes / 1024 / 1024).toFixed(2)}MB; expected <= 4MB.`);
}

for (const filePath of files) {
  const relativePath = path.relative(root, filePath);
  if (filePath.endsWith(".map")) fail(`Source map should not be exported for release artifacts: ${relativePath}`);
  if (/\.(html|js|json)$/.test(filePath)) {
    const text = fs.readFileSync(filePath, "utf8");
    if (/phc_your_project_key|your_project_key/i.test(text)) {
      fail(`${relativePath} contains a placeholder PostHog key.`);
    }
    if (/Private idea|Private final path/.test(text)) {
      fail(`${relativePath} contains test-only private answer text.`);
    }
  }
}

if (failures.length > 0) {
  for (const message of failures) console.error(`ARTIFACT AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log(
  `Artifact audit passed: ${jsFiles.length} JS bundle(s), ${(totalJsBytes / 1024 / 1024).toFixed(2)}MB total JS, required routes present.`
);

function listFiles(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listFiles(entryPath);
    return [entryPath];
  });
}

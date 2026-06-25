#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

const files = {
  settings: read("app/settings.tsx"),
  privacyRoute: read("app/privacy.tsx"),
  supportRoute: read("app/support.tsx"),
  privacyPolicy: read("docs/PRIVACY_POLICY_DRAFT.md"),
  storeListing: read("docs/STORE_LISTING_DRAFT.md"),
  storeRelease: read("docs/STORE_RELEASE_PLAN.md"),
  analyticsSchema: read("docs/ANALYTICS_SCHEMA.md"),
  artifactAudit: read("scripts/audit-artifacts.mjs")
};

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function fail(message) {
  failures.push(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

function assertPattern(text, pattern, label, description) {
  if (!pattern.test(text)) fail(`${label} must include ${description}.`);
}

const trustSurfaces = [
  ["Settings", files.settings],
  ["Privacy route", files.privacyRoute],
  ["Support route", files.supportRoute],
  ["Privacy policy draft", files.privacyPolicy],
  ["Store listing draft", files.storeListing],
  ["Store release plan", files.storeRelease]
];

for (const [label, text] of trustSurfaces) {
  assertPattern(text, /written answers?|written idea text|idea text|final idea text/i, label, "written-answer privacy language");
}

assertIncludes(files.settings, 'label="Privacy details"', "Settings");
assertIncludes(files.settings, 'label="Support"', "Settings");
assertIncludes(files.settings, 'label="Usage analytics"', "Settings");
assertIncludes(files.settings, 'label="Export data"', "Settings");
assertIncludes(files.settings, 'label="Delete local data"', "Settings");
assertIncludes(files.settings, 'label="Share feedback"', "Settings");
assertIncludes(files.settings, "The export contains your written answers. Share it only somewhere you trust.", "Settings export alert");
assertIncludes(files.settings, "The prompt does not include your local answers.", "Settings feedback copy");

assertIncludes(files.privacyRoute, "Your answers stay on this device.", "Privacy route");
assertIncludes(files.privacyRoute, "random install ID", "Privacy route");
assertIncludes(files.privacyRoute, "never include written idea text or final idea text", "Privacy route");
assertIncludes(files.privacyRoute, "draft/background", "Privacy route");
assertIncludes(files.privacyRoute, "reminder permission", "Privacy route");
assertIncludes(files.privacyRoute, "no account system, ads, social feed, cloud sync, public posts, payment flow, or AI chat", "Privacy route");
assertIncludes(files.privacyRoute, "turn Usage analytics off, export local data, delete local data", "Privacy route");

assertIncludes(files.supportRoute, "The feedback prompt does not attach your saved answers.", "Support route");
assertIncludes(files.supportRoute, "Read privacy", "Support route");
assertIncludes(files.supportRoute, "Export contains your written answers, so share it", "Support route");

assertIncludes(files.privacyPolicy, "Usage analytics can be turned off in Settings.", "Privacy policy");
assertIncludes(files.privacyPolicy, "Version 1 does not register for remote push notifications", "Privacy policy");
assertIncludes(files.privacyPolicy, "Version 1 does not include advertising SDKs, account providers, cloud sync, or AI services.", "Privacy policy");
assertIncludes(files.privacyPolicy, "Analytics never include your written idea text or final idea text.", "Privacy policy");
assertIncludes(files.privacyPolicy, "draft resume and app background context", "Privacy policy");

assertIncludes(files.storeListing, "There are no accounts, ads, social feeds, AI chats, or public posts.", "Store listing");
assertIncludes(files.storeListing, "Written answers stay on your device unless you export them.", "Store listing");
assertIncludes(files.storeListing, "No written answer text collected.", "Store listing privacy summary");
assertIncludes(files.storeListing, "Settings privacy controls", "Store listing screenshot plan");
assertPattern(files.storeListing, /measures creativity/i, "Store listing claims-to-avoid", "measures creativity");

assertIncludes(files.storeRelease, "No account.", "Store release plan");
assertIncludes(files.storeRelease, "No backend.", "Store release plan");
assertIncludes(files.storeRelease, "No AI calls.", "Store release plan");
assertIncludes(files.storeRelease, "No ads.", "Store release plan");
assertIncludes(files.storeRelease, "No push-token registration.", "Store release plan");
assertIncludes(files.storeRelease, "No third-party analytics SDK", "Store release plan");
assertIncludes(files.storeRelease, "User-written answers remain in local device storage", "Store release plan");

assertIncludes(files.analyticsSchema, "Analytics must never include written idea text", "Analytics schema");
assertIncludes(files.analyticsSchema, "exported data", "Analytics schema");

assertIncludes(files.artifactAudit, "privacy.html", "Artifact audit");
assertIncludes(files.artifactAudit, "support.html", "Artifact audit");
assertIncludes(files.artifactAudit, "Your answers stay on this device", "Artifact audit");
assertIncludes(files.artifactAudit, "Need help with THREE", "Artifact audit");

const claimsSurface = files.storeListing.split("## Claims to avoid")[0];
for (const phrase of [
  "improves intelligence",
  "treats",
  "diagnoses",
  "measures creativity",
  "AI-powered",
  "guaranteed"
]) {
  if (new RegExp(phrase, "i").test(claimsSurface)) {
    fail(`Store listing makes a prohibited claim before the claims-to-avoid section: ${phrase}`);
  }
}

if (failures.length > 0) {
  for (const message of failures) console.error(`REVIEW COMPLIANCE ERROR: ${message}`);
  process.exit(1);
}

console.log("Review compliance audit passed: Settings, privacy/support routes, store copy, and review claims are consistent.");

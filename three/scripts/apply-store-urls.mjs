#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const args = new Map();

for (const arg of process.argv.slice(2)) {
  const match = arg.match(/^--([^=]+)=(.+)$/);
  if (match) args.set(match[1], match[2]);
}

const supportUrl = normalizeUrl(args.get("support-url"));
const privacyUrl = normalizeUrl(args.get("privacy-url"));
const failures = [];

function fail(message) {
  failures.push(message);
}

function normalizeUrl(value) {
  if (!value) return "";
  return value.trim().replace(/\/$/, "");
}

function validateUrl(value, label, expectedPath) {
  if (!value) {
    fail(`${label} is required. Usage: node scripts/apply-store-urls.mjs --support-url=https://.../support --privacy-url=https://.../privacy`);
    return;
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    fail(`${label} must be a valid URL.`);
    return;
  }

  if (parsed.protocol !== "https:") fail(`${label} must use https.`);
  if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") fail(`${label} must be public, not localhost.`);
  if (parsed.hostname.includes("replace-with-public-host.example")) fail(`${label} must not use the placeholder host.`);
  if (parsed.pathname !== expectedPath) fail(`${label} must end at ${expectedPath}.`);
  if (parsed.search || parsed.hash) fail(`${label} must not include query strings or fragments.`);
}

validateUrl(supportUrl, "support-url", "/support");
validateUrl(privacyUrl, "privacy-url", "/privacy");

if (failures.length > 0) {
  for (const message of failures) console.error(`STORE URL APPLY ERROR: ${message}`);
  process.exit(1);
}

const metadataPath = path.join(root, "store.config.json");
const metadata = JSON.parse(fs.readFileSync(metadataPath, "utf8"));
const english = metadata.apple?.info?.["en-US"];
if (!english) {
  console.error("STORE URL APPLY ERROR: store.config.json is missing apple.info.en-US.");
  process.exit(1);
}

english.supportUrl = supportUrl;
english.privacyPolicyUrl = privacyUrl;
fs.writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`);

const releasePlanPath = path.join(root, "docs", "STORE_RELEASE_PLAN.md");
let releasePlan = fs.readFileSync(releasePlanPath, "utf8");
releasePlan = replaceLine(releasePlan, "Public support URL:", `Public support URL: ${supportUrl}`);
releasePlan = replaceLine(releasePlan, "Public privacy policy URL:", `Public privacy policy URL: ${privacyUrl}`);
releasePlan = releasePlan.replace(
  /Current placeholder URLs:\n\n- `https:\/\/replace-with-public-host\.example\/support`\n- `https:\/\/replace-with-public-host\.example\/privacy`\n\n/,
  ""
);
releasePlan = releasePlan.replace(
  "Do not push metadata while those placeholder URLs remain. `pnpm audit:store-metadata` checks that the scaffold matches the listing and release guards. `pnpm audit:store-readiness` blocks on the placeholder URLs. `pnpm eas:metadata:push` is guarded by `APP_STORE_CONNECT_READY=1` and also refuses to run while `store.config.json` contains `replace-with-public-host.example`.",
  "Do not push metadata until `store.config.json` contains the verified public `/support` and `/privacy` URLs. `pnpm audit:store-metadata` checks that the scaffold matches the listing and release guards. `pnpm audit:store-readiness` blocks on missing public URLs. `pnpm eas:metadata:push` is guarded by `APP_STORE_CONNECT_READY=1`."
);
fs.writeFileSync(releasePlanPath, releasePlan);

console.log("Applied public store URLs to store.config.json and docs/STORE_RELEASE_PLAN.md.");
console.log(`Support: ${supportUrl}`);
console.log(`Privacy: ${privacyUrl}`);

function replaceLine(text, prefix, replacement) {
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^${escapedPrefix}.*$`, "m");
  if (!pattern.test(text)) {
    console.error(`STORE URL APPLY ERROR: docs/STORE_RELEASE_PLAN.md is missing line prefix: ${prefix}`);
    process.exit(1);
  }
  return text.replace(pattern, replacement);
}

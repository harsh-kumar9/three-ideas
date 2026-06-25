#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const appConfig = require(path.join(root, "app.config.js")).expo;
const storeConfig = JSON.parse(read("store.config.json"));
const releasePlan = read("docs/STORE_RELEASE_PLAN.md");
const placeholderHost = "replace-with-public-host.example";
const requiredEasEnvNames = ["EXPO_PUBLIC_POSTHOG_HOST", "EXPO_PUBLIC_POSTHOG_API_KEY"];
const blockers = [];
const notes = [];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function block(message) {
  blockers.push(message);
}

function note(message) {
  notes.push(message);
}

function runEas(args) {
  return spawnSync("pnpm", ["exec", "eas", ...args], {
    cwd: root,
    encoding: "utf8",
    env: process.env,
    timeout: 45_000
  });
}

function hasRealUrl(label) {
  const pattern = new RegExp(`${label}:\\s*https://(?!${placeholderHost.replaceAll(".", "\\.")})[^\\s)]+`, "i");
  return pattern.test(releasePlan);
}

function printLine(status, message) {
  console.log(`${status} ${message}`);
}

async function checkPublicRoute(label, url, needles) {
  if (typeof url !== "string" || !url.startsWith("https://")) {
    block(`${label} URL is missing or is not https.`);
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    const body = await response.text();
    const contentType = response.headers.get("content-type") ?? "";
    if (response.status !== 200) {
      block(`${label} URL returned HTTP ${response.status}; expected 200.`);
      return;
    }
    if (!contentType.includes("text/html")) {
      block(`${label} URL returned content-type ${contentType}; expected text/html.`);
      return;
    }
    for (const needle of needles) {
      if (!body.includes(needle)) {
        block(`${label} URL is missing expected copy: ${needle}`);
        return;
      }
    }
    printLine("ok  ", `${label} URL is live and has expected release copy.`);
  } catch (error) {
    block(`${label} URL could not be fetched: ${error instanceof Error ? error.message : String(error)}.`);
  } finally {
    clearTimeout(timeout);
  }
}

console.log("THREE iOS external readiness status");
console.log("");
printLine("info", `Expo project: @harsh-kumar9/three`);
printLine("info", `iOS bundle identifier: ${appConfig.ios?.bundleIdentifier ?? "unknown"}`);
printLine("info", `Apple team expected by docs: 86Y7PX98AJ`);

const english = storeConfig.apple?.info?.["en-US"] ?? {};
if (hasRealUrl("Public support URL")) {
  printLine("ok  ", "Release plan has a public support URL.");
} else {
  block("docs/STORE_RELEASE_PLAN.md still needs a real Public support URL.");
}
if (hasRealUrl("Public privacy policy URL")) {
  printLine("ok  ", "Release plan has a public privacy policy URL.");
} else {
  block("docs/STORE_RELEASE_PLAN.md still needs a real Public privacy policy URL.");
}
if (String(english.supportUrl ?? "").includes(placeholderHost)) {
  block("store.config.json still has the placeholder App Store supportUrl.");
} else {
  printLine("ok  ", "store.config.json supportUrl is no longer the placeholder.");
}
if (String(english.privacyPolicyUrl ?? "").includes(placeholderHost)) {
  block("store.config.json still has the placeholder App Store privacyPolicyUrl.");
} else {
  printLine("ok  ", "store.config.json privacyPolicyUrl is no longer the placeholder.");
}

console.log("");
console.log("Public store URLs");
await checkPublicRoute("Support", english.supportUrl, [
  "Need help with THREE",
  "feedback prompt does not attach"
]);
await checkPublicRoute("Privacy", english.privacyPolicyUrl, [
  "Your answers stay on this device",
  "draft/background",
  "reminder permission",
  "never include written idea text or final idea text"
]);

console.log("");
console.log("EAS account");
const whoami = runEas(["whoami"]);
if (whoami.status === 0) {
  const identity = whoami.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-2)
    .join(" / ");
  printLine("ok  ", `Logged in to EAS as ${identity || "an authenticated user"}.`);
} else {
  block("EAS CLI is not logged in or could not reach Expo. Run pnpm eas:login.");
}

console.log("");
console.log("EAS environment variables");
for (const environment of ["preview", "production"]) {
  const result = runEas(["env:list", "--environment", environment, "--format", "long"]);
  if (result.status !== 0) {
    block(`Could not list EAS ${environment} environment variables.`);
    continue;
  }

  const output = `${result.stdout}\n${result.stderr}`;
  for (const name of requiredEasEnvNames) {
    if (new RegExp(`Name\\s+${name}\\b`).test(output)) {
      printLine("ok  ", `${environment} has ${name}.`);
    } else {
      block(`EAS ${environment} is missing ${name}.`);
    }
  }
}

console.log("");
console.log("App Store Connect");
const asc = runEas(["integrations:asc:status", "--json"]);
if (asc.status !== 0) {
  block("Could not read EAS App Store Connect integration status.");
} else {
  const jsonStart = asc.stdout.indexOf("{");
  const jsonEnd = asc.stdout.lastIndexOf("}");
  let status = "unknown";
  if (jsonStart >= 0 && jsonEnd >= jsonStart) {
    try {
      status = JSON.parse(asc.stdout.slice(jsonStart, jsonEnd + 1)).status ?? "unknown";
    } catch {
      note("Could not parse App Store Connect status JSON.");
    }
  }

  if (status === "connected") {
    printLine("ok  ", "EAS project is connected to App Store Connect.");
  } else {
    block(`EAS App Store Connect integration is ${status}; expected connected.`);
  }
}

console.log("");
console.log("Local readiness flags");
for (const [name, expected] of [
  ["EAS_POSTHOG_ENV_READY", "1"],
  ["POSTHOG_CAPTURE_VERIFIED", "1"],
  ["EAS_BUILD_UPLOAD_APPROVED", "1"],
  ["APP_STORE_CONNECT_READY", "1"]
]) {
  if (process.env[name] === expected) {
    printLine("ok  ", `${name}=1`);
  } else {
    block(`${name}=1 is not set for this shell.`);
  }
}

if (notes.length > 0) {
  console.log("");
  for (const message of notes) console.warn(`note ${message}`);
}

if (blockers.length > 0) {
  console.log("");
  for (const message of blockers) console.error(`block ${message}`);
  process.exit(1);
}

console.log("");
console.log("iOS external readiness status passed.");

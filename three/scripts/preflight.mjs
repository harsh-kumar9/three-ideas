#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const packageJson = readJson("package.json");
const easJson = readJson("eas.json");
const tokens = readJson("design/design-tokens.json");
const appConfig = require(path.join(root, "app.config.js")).expo;

const failures = [];
const warnings = [];

function fail(message) {
  failures.push(message);
}

function warn(message) {
  warnings.push(message);
}

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function compareVersions(a, b) {
  const left = a.split(".").map((part) => Number(part));
  const right = b.split(".").map((part) => Number(part));
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const delta = (left[index] ?? 0) - (right[index] ?? 0);
    if (delta !== 0) return delta;
  }
  return 0;
}

function findPlugin(name) {
  return appConfig.plugins.find((plugin) => {
    if (typeof plugin === "string") return plugin === name;
    return Array.isArray(plugin) && plugin[0] === name;
  });
}

const requiredNode = "20.19.4";
assert(
  compareVersions(process.versions.node, requiredNode) >= 0,
  `Node ${requiredNode}+ is required; current runtime is ${process.versions.node}.`
);
assert(packageJson.packageManager === "pnpm@11.7.0", "packageManager should stay pinned to pnpm@11.7.0.");
assert(packageJson.engines?.node === `>=${requiredNode}`, `package.json engines.node should be >=${requiredNode}.`);
assert(Object.hasOwn(packageJson.dependencies ?? {}, "expo-font"), "expo-font must be installed directly for @expo/vector-icons in production builds.");
assert(packageJson.devDependencies?.["babel-preset-expo"], "babel-preset-expo must be declared because babel.config.js uses it during native EAS bundling.");

assert(appConfig.name === "THREE", "Expo app name should be THREE for the current release track.");
assert(appConfig.slug === "three", "Expo slug should be three for the linked EAS project.");
assert(/^com\.[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(appConfig.ios?.bundleIdentifier ?? ""), "iOS bundle identifier is missing or malformed.");
assert(/^com\.[a-z0-9_]+(\.[a-z0-9_]+)+$/.test(appConfig.android?.package ?? ""), "Android package name is missing or malformed.");
assert(appConfig.extra?.eas?.projectId === "5bcdd7dd-6f86-47e2-8b45-cdc5023f27de", "EAS project ID is missing or changed.");
assert(appConfig.ios?.config?.usesNonExemptEncryption === false, "iOS export compliance flag should remain usesNonExemptEncryption=false unless encryption changes.");
assert(appConfig.ios?.supportsTablet === false, "iOS tablet support is intentionally disabled for v1 until iPad QA/screenshots are ready.");
assert(appConfig.orientation === "portrait", "App orientation should stay portrait for v1 phone-first QA.");
assert(appConfig.userInterfaceStyle === "light", "App UI style should stay light until dark-mode QA and screenshots are ready.");
assert(appConfig.android?.edgeToEdgeEnabled === true, "Android edge-to-edge should stay enabled for modern phone layouts.");

const notificationPlugin = findPlugin("expo-notifications");
const notificationOptions = Array.isArray(notificationPlugin) ? notificationPlugin[1] : undefined;
const fontPlugin = findPlugin("expo-font");
const splashPlugin = findPlugin("expo-splash-screen");
const splashOptions = Array.isArray(splashPlugin) ? splashPlugin[1] : undefined;

assert(Boolean(fontPlugin), "expo-font plugin must be configured for native EAS builds.");
assert(appConfig.splash?.backgroundColor === tokens.color.canvas, "Expo splash background must match design token color.canvas.");
assert(appConfig.android?.adaptiveIcon?.backgroundColor === tokens.color.iconField, "Android adaptive icon background must match design token color.iconField.");
assert(notificationOptions?.color === tokens.color.accent, "Notification accent color must match design token color.accent.");
assert(splashOptions?.backgroundColor === tokens.color.canvas, "expo-splash-screen background must match design token color.canvas.");

assert(easJson.cli?.version === ">= 20.3.0 < 21.0.0", "eas.json should pin the EAS CLI major version.");
assert(easJson.build?.production?.autoIncrement === true, "Production EAS builds should auto-increment build numbers.");
assert(easJson.build?.production?.ios?.simulator === false, "Production iOS builds must target devices/App Store, not simulator.");
assert(easJson.build?.production?.android?.buildType === "app-bundle", "Production Android builds should output an app bundle.");
assert(Boolean(easJson.build?.["ios-simulator"]?.ios?.simulator), "ios-simulator profile should stay available for local QA.");
assert(easJson.submit?.production?.ios?.ascAppId === "6783818943", "Production iOS submit profile must target the Three Ideas App Store Connect app ID.");

for (const relativePath of [
  "docs/STORE_RELEASE_PLAN.md",
  "docs/STORE_LISTING_DRAFT.md",
  "docs/IOS_INTERNAL_TESTING.md",
  "docs/BETA_LEARNING_PLAN.md",
  "docs/USER_PERCEPTION_STRESS_TEST.md",
  "docs/RELEASE_RECOVERY_PLAYBOOK.md",
  "docs/PRIVACY_POLICY_DRAFT.md",
  "docs/STORE_PRIVACY_DECLARATIONS.md",
  "docs/STORE_SCREENSHOT_QA.md",
  "docs/TESTFLIGHT_READINESS.md",
  "README.md",
  ".env.example",
  "store.config.json",
  "netlify.toml",
  "vercel.json"
]) {
  assert(fs.existsSync(path.join(root, relativePath)), `${relativePath} is required for release readiness.`);
}

if (!process.env.EXPO_PUBLIC_POSTHOG_API_KEY || process.env.EXPO_PUBLIC_POSTHOG_API_KEY.includes("your_project_key")) {
  warn("EXPO_PUBLIC_POSTHOG_API_KEY is not set for this local preflight; analytics will no-op until EAS env is configured.");
}

const privacyPolicy = fs.readFileSync(path.join(root, "docs", "PRIVACY_POLICY_DRAFT.md"), "utf8");
if (/Publisher:\s*TBD|Contact:\s*TBD|Effective date:\s*TBD/.test(privacyPolicy)) {
  warn("Privacy policy still contains TBD publisher/contact/effective date fields.");
}

if (failures.length > 0) {
  for (const message of failures) console.error(`PREFLIGHT ERROR: ${message}`);
  for (const message of warnings) console.warn(`PREFLIGHT WARNING: ${message}`);
  process.exit(1);
}

for (const message of warnings) console.warn(`PREFLIGHT WARNING: ${message}`);
console.log("Preflight passed: runtime, native config, EAS profiles, docs, and token alignment look ready.");

#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const appConfig = require(path.join(root, "app.config.js")).expo;
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const privacyPolicy = read("docs/PRIVACY_POLICY_DRAFT.md");
const storePrivacy = read("docs/STORE_PRIVACY_DECLARATIONS.md");
const iosPlan = read("docs/IOS_INTERNAL_TESTING.md");
const webReminders = read("src/notifications/reminders.web.ts");
const failures = [];

const prohibitedDependencies = [
  "expo-camera",
  "expo-contacts",
  "expo-location",
  "expo-media-library",
  "expo-tracking-transparency",
  "expo-updates",
  "firebase",
  "@react-native-firebase/app",
  "@react-native-google-signin/google-signin",
  "react-native-fbsdk-next",
  "react-native-google-mobile-ads",
  "sentry-expo",
  "@sentry/react-native"
];

const prohibitedSourcePatterns = [
  ["remote push token registration", /\bgetExpoPushTokenAsync\b/],
  ["native device token registration", /\bgetDevicePushTokenAsync\b/],
  ["camera permission request", /\bCamera\b.*\brequest.*Permission/i],
  ["location permission request", /\bLocation\b.*\brequest.*Permission/i],
  ["contacts permission request", /\bContacts\b.*\brequest.*Permission/i],
  ["tracking permission request", /\bTrackingTransparency\b|\brequestTrackingPermissionsAsync\b/i],
  ["external auth session", /\bAuthSession\b|\bGoogleSignin\b|\bFacebook\b/]
];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function fail(message) {
  failures.push(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

function findPlugin(name) {
  return appConfig.plugins?.find((plugin) => {
    if (typeof plugin === "string") return plugin === name;
    return Array.isArray(plugin) && plugin[0] === name;
  });
}

assert(appConfig.orientation === "portrait", "App orientation must stay portrait for v1 phone-first QA.");
assert(appConfig.userInterfaceStyle === "light", "App UI style must stay light unless dark-mode QA and screenshots are added.");
assert(appConfig.ios?.supportsTablet === false, "iPad support must stay disabled until tablet QA and screenshots are deliberate.");
assert(appConfig.ios?.config?.usesNonExemptEncryption === false, "iOS export compliance flag must stay false unless encryption behavior changes.");
assert(appConfig.ios?.infoPlist?.UIUserInterfaceStyle === "Light", "iOS UIUserInterfaceStyle must stay Light.");
assert(appConfig.android?.edgeToEdgeEnabled === true, "Android edge-to-edge must stay enabled for modern phone layouts.");
assert(appConfig.android?.adaptiveIcon?.foregroundImage === "./assets/adaptive-icon.png", "Android adaptive icon foreground must stay configured.");
assert(Object.hasOwn(packageJson.dependencies ?? {}, "expo-font"), "expo-font must be a direct dependency for @expo/vector-icons outside Expo Go.");
assert(Boolean(findPlugin("expo-font")), "expo-font config plugin must stay registered for native builds.");

for (const permissionKey of [
  "NSCameraUsageDescription",
  "NSContactsUsageDescription",
  "NSLocationWhenInUseUsageDescription",
  "NSPhotoLibraryUsageDescription",
  "NSUserTrackingUsageDescription"
]) {
  if (appConfig.ios?.infoPlist?.[permissionKey]) {
    fail(`iOS ${permissionKey} is configured, but v1 should not request that permission.`);
  }
}

for (const [scope, dependencies] of [
  ["dependencies", packageJson.dependencies ?? {}],
  ["devDependencies", packageJson.devDependencies ?? {}]
]) {
  for (const dependency of prohibitedDependencies) {
    if (Object.hasOwn(dependencies, dependency)) {
      fail(`${scope} includes ${dependency}, which would change v1 store/privacy claims.`);
    }
  }
}

const sourceText = listSourceFiles(path.join(root, "app"))
  .concat(listSourceFiles(path.join(root, "src")))
  .map((filePath) => [path.relative(root, filePath), fs.readFileSync(filePath, "utf8")]);

for (const [relativePath, text] of sourceText) {
  for (const [description, pattern] of prohibitedSourcePatterns) {
    if (pattern.test(text)) fail(`${relativePath} contains ${description}.`);
  }
}

assert(!webReminders.includes("expo-notifications"), "Web reminders must not import expo-notifications.");
assertIncludes(webReminders, "requestReminderPermission", "Web reminders");
assertIncludes(webReminders, "scheduleDailyReminder", "Web reminders");
assertIncludes(webReminders, "return false", "Web reminders");
assertIncludes(webReminders, "cancelReminder", "Web reminders");
assertIncludes(privacyPolicy, "Version 1 does not register for remote push notifications", "Privacy policy");
assertIncludes(privacyPolicy, "does not send a push token to a server", "Privacy policy");
assertIncludes(storePrivacy, "No remote push-token registration.", "Store privacy declarations");
assertIncludes(storePrivacy, "No account.", "Store privacy declarations");
assertIncludes(storePrivacy, "No ads.", "Store privacy declarations");
assertIncludes(iosPlan, "iPad support is disabled", "iOS internal testing plan");

if (failures.length > 0) {
  for (const message of failures) console.error(`PLATFORM CONFIG AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Platform config audit passed: native capabilities, permissions, dependencies, and store/privacy claims stay aligned.");

function listSourceFiles(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listSourceFiles(entryPath);
    if (/\.(ts|tsx)$/.test(entry.name)) return [entryPath];
    return [];
  });
}

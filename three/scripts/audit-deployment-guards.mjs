#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const easJson = JSON.parse(fs.readFileSync(path.join(root, "eas.json"), "utf8"));
const failures = [];

function fail(message) {
  failures.push(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

for (const scriptName of ["eas:build:preview", "eas:build:ios-simulator", "eas:build:ios-production", "eas:build:production"]) {
  assertIncludes(packageJson.scripts?.[scriptName] ?? "", "node scripts/guard-eas-command.mjs build", `package script ${scriptName}`);
}
assertIncludes(packageJson.scripts?.["ios:testflight:check"] ?? "", "audit-testflight-readiness.mjs --strict", "package script ios:testflight:check");
assertIncludes(packageJson.scripts?.["eas:build:ios-production"] ?? "", "pnpm ios:testflight:check", "package script eas:build:ios-production");
assertIncludes(packageJson.scripts?.["eas:build:ios-production"] ?? "", "pnpm ios:external-status", "package script eas:build:ios-production");

assertIncludes(packageJson.scripts?.["eas:submit:ios"] ?? "", "node scripts/guard-eas-command.mjs submit:ios", "package script eas:submit:ios");
assertIncludes(packageJson.scripts?.["eas:submit:ios"] ?? "", "--latest --non-interactive", "package script eas:submit:ios");
assertIncludes(packageJson.scripts?.["eas:submit:android"] ?? "", "node scripts/guard-eas-command.mjs submit:android", "package script eas:submit:android");
assertIncludes(packageJson.scripts?.["eas:metadata:push"] ?? "", "node scripts/guard-eas-command.mjs metadata:push", "package script eas:metadata:push");
assertIncludes(packageJson.scripts?.["eas:deploy:web"] ?? "", "node scripts/guard-eas-command.mjs deploy:web", "package script eas:deploy:web");
assertIncludes(packageJson.scripts?.["eas:asc:connect"] ?? "", "node scripts/guard-eas-command.mjs asc:connect", "package script eas:asc:connect");
assertIncludes(packageJson.scripts?.["eas:asc:connect"] ?? "", "eas integrations:asc:connect --bundle-id com.creativethinking.three", "package script eas:asc:connect");
assertIncludes(packageJson.scripts?.["eas:asc:status"] ?? "", "eas integrations:asc:status --json", "package script eas:asc:status");
assertIncludes(packageJson.scripts?.["eas:deploy:web"] ?? "", "eas deploy --prod --export-dir dist --no-source-maps", "package script eas:deploy:web");
assertIncludes(packageJson.scripts?.["eas:deploy:web"] ?? "", "pnpm release:check", "package script eas:deploy:web");
if (easJson.submit?.production?.ios?.ascAppId !== "6783818943") {
  fail("eas.json production iOS submit profile must include ascAppId 6783818943 for non-interactive TestFlight upload.");
}

for (const [relativePath, guard] of [
  ["scripts/eas-ios-production-build.command", "node scripts/guard-eas-command.mjs build"],
  ["scripts/eas-ios-simulator-build.command", "node scripts/guard-eas-command.mjs build"],
  ["scripts/eas-asc-connect.command", "node scripts/guard-eas-command.mjs asc:connect"],
  ["scripts/eas-ios-submit.command", "node scripts/guard-eas-command.mjs submit:ios"],
  ["scripts/eas-web-deploy.command", "node scripts/guard-eas-command.mjs deploy:web"]
]) {
  assertIncludes(fs.readFileSync(path.join(root, relativePath), "utf8"), guard, relativePath);
}
assertIncludes(
  fs.readFileSync(path.join(root, "scripts", "eas-ios-submit.command"), "utf8"),
  "--latest --non-interactive",
  "scripts/eas-ios-submit.command"
);
assertIncludes(
  fs.readFileSync(path.join(root, "scripts", "eas-web-deploy.command"), "utf8"),
  "pnpm release:check",
  "scripts/eas-web-deploy.command"
);
assertIncludes(
  fs.readFileSync(path.join(root, "scripts", "eas-web-deploy.command"), "utf8"),
  "eas deploy --prod --export-dir dist --no-source-maps",
  "scripts/eas-web-deploy.command"
);
assertIncludes(
  fs.readFileSync(path.join(root, "scripts", "eas-ios-production-build.command"), "utf8"),
  "pnpm ios:testflight:check",
  "scripts/eas-ios-production-build.command"
);
assertIncludes(
  fs.readFileSync(path.join(root, "scripts", "eas-ios-production-build.command"), "utf8"),
  "pnpm ios:external-status",
  "scripts/eas-ios-production-build.command"
);

const guardSource = fs.readFileSync(path.join(root, "scripts", "guard-eas-command.mjs"), "utf8");
for (const needle of [
  "EAS_BUILD_UPLOAD_APPROVED",
  "EAS_WEB_DEPLOY_APPROVED",
  "APP_STORE_CONNECT_READY",
  "PLAY_CONSOLE_READY",
  "deploy:web",
  "asc:connect",
  "metadata:push",
  "replace-with-public-host",
  "uploads project source to Expo"
]) {
  assertIncludes(guardSource, needle, "EAS command guard");
}

if (failures.length > 0) {
  for (const message of failures) console.error(`DEPLOYMENT GUARD AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Deployment guard audit passed: EAS build and submit commands require explicit readiness gates.");

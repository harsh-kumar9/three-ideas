#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const allowedEnvironments = new Set(["development", "preview", "production"]);
const requestedEnvironment = process.argv[2]?.startsWith("--") ? undefined : process.argv[2];
const environment = requestedEnvironment ?? "production";
const dryRun = process.argv.includes("--dry-run");
const pnpmBin = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const smokeScript = dryRun ? "pnpm analytics:posthog-smoke:dry-run" : "pnpm analytics:posthog-smoke";

if (!allowedEnvironments.has(environment)) {
  console.error(`POSTHOG EAS SMOKE ERROR: expected environment to be one of ${[...allowedEnvironments].join(", ")}.`);
  process.exit(1);
}

console.log(`Running PostHog smoke verification with EAS ${environment} environment variables.`);
console.log("This does not print or persist the PostHog Project API key locally.");

const result = spawnSync(
  pnpmBin,
  ["exec", "eas", "env:exec", environment, smokeScript, "--non-interactive"],
  {
    cwd: process.cwd(),
    env: process.env,
    stdio: "inherit"
  }
);

if (result.error) {
  console.error(`POSTHOG EAS SMOKE ERROR: ${result.error.message}`);
  process.exit(1);
}

process.exit(result.status ?? 1);

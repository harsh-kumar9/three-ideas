#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const workspaceRoot = path.resolve(root, "..");
const workflowPath = path.join(workspaceRoot, ".github", "workflows", "three-ci.yml");
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const releasePlan = fs.readFileSync(path.join(root, "docs", "STORE_RELEASE_PLAN.md"), "utf8");
const failures = [];

function fail(message) {
  failures.push(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

if (!fs.existsSync(workflowPath)) {
  fail(".github/workflows/three-ci.yml is required for release quality gates.");
} else {
  const workflow = fs.readFileSync(workflowPath, "utf8");
  for (const needle of [
    "name: THREE CI",
    "pull_request:",
    "push:",
    '"three/**"',
    "actions/checkout@v4",
    "pnpm/action-setup@v4",
    "version: 11.7.0",
    "actions/setup-node@v4",
    'node-version: "24"',
    "cache-dependency-path: three/pnpm-lock.yaml",
    "pnpm install --frozen-lockfile",
    "pnpm generate:assets",
    "git diff --exit-code -- assets",
    "pnpm release:check"
  ]) {
    assertIncludes(workflow, needle, "THREE CI workflow");
  }

  for (const oldGate of [
    "run: pnpm check:deps",
    "run: pnpm check",
    "run: pnpm build:web",
    "run: pnpm audit:artifacts"
  ]) {
    if (workflow.includes(oldGate)) {
      fail(`THREE CI workflow should use pnpm release:check instead of the weaker standalone gate: ${oldGate}`);
    }
  }
}

assertIncludes(packageJson.scripts?.check ?? "", "audit:ci-workflow", "package.json check script");
assertIncludes(packageJson.scripts?.["release:check"] ?? "", "pnpm smoke:web-routes", "release:check script");
assertIncludes(readme, "GitHub Actions runs the same release-candidate gate", "README");
assertIncludes(releasePlan, "GitHub Actions runs the canonical `pnpm release:check` gate", "Store release plan");

if (failures.length > 0) {
  for (const message of failures) console.error(`CI WORKFLOW AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("CI workflow audit passed: GitHub Actions uses the canonical release candidate gate.");

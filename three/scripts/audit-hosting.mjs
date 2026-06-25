#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

const requiredRoutes = [
  ["/privacy", "privacy.html"],
  ["/support", "support.html"],
  ["/settings", "settings.html"],
  ["/trail", "trail/index.html"],
  ["/_sitemap", "_sitemap.html"],
  ["/+not-found", "+not-found.html"]
];

const requiredDynamicRoutes = [
  ["/play/*", "play/[challengeId].html", "/play/:challengeId"],
  ["/trail/*", "trail/[responseId].html", "/trail/:responseId"]
];

const netlify = read("netlify.toml");
const vercel = JSON.parse(read("vercel.json"));
const serveDist = read("scripts/serve-dist.mjs");
const readme = read("README.md");
const releasePlan = read("docs/STORE_RELEASE_PLAN.md");
const packageJson = JSON.parse(read("package.json"));

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function fail(message) {
  failures.push(message);
}

function assertIncludes(text, needle, label) {
  if (!text.includes(needle)) fail(`${label} must include: ${needle}`);
}

assertIncludes(netlify, 'command = "pnpm build:web"', "netlify.toml");
assertIncludes(netlify, 'publish = "dist"', "netlify.toml");

if (vercel.buildCommand !== "pnpm build:web") fail('vercel.json buildCommand must be "pnpm build:web".');
if (vercel.outputDirectory !== "dist") fail('vercel.json outputDirectory must be "dist".');
if (vercel.cleanUrls !== true) fail("vercel.json cleanUrls must be true.");

for (const [source, destination] of requiredRoutes) {
  const matchingNetlifyBlock = netlify
    .split("[[redirects]]")
    .some((block) =>
      block.includes(`from = "${source}"`) &&
      block.includes(`to = "/${destination}"`) &&
      block.includes("status = 200")
    );
  if (!matchingNetlifyBlock) {
    fail(`netlify.toml must rewrite ${source} to ${destination} with status 200.`);
  }

  const vercelRewrite = vercel.rewrites?.some((rewrite) => rewrite.source === source && rewrite.destination === `/${destination}`);
  if (!vercelRewrite) {
    fail(`vercel.json must rewrite ${source} to /${destination}.`);
  }

  assertIncludes(serveDist, `[${JSON.stringify(source)}, ${JSON.stringify(destination)}]`, "scripts/serve-dist.mjs");
}

for (const [netlifySource, destination, vercelSource] of requiredDynamicRoutes) {
  const matchingNetlifyBlock = netlify
    .split("[[redirects]]")
    .some((block) =>
      block.includes(`from = "${netlifySource}"`) &&
      block.includes(`to = "/${destination}"`) &&
      block.includes("status = 200")
    );
  if (!matchingNetlifyBlock) {
    fail(`netlify.toml must rewrite ${netlifySource} to /${destination} with status 200.`);
  }

  const vercelRewrite = vercel.rewrites?.some((rewrite) => rewrite.source === vercelSource && rewrite.destination === `/${destination}`);
  if (!vercelRewrite) {
    fail(`vercel.json must rewrite ${vercelSource} to /${destination}.`);
  }
}

for (const needle of ["resolveCleanRoute", "play/[challengeId].html", "trail/[responseId].html"]) {
  assertIncludes(serveDist, needle, "scripts/serve-dist.mjs");
}

for (const needle of [
  "pnpm preview:web",
  "pnpm smoke:web-routes",
  "netlify.toml",
  "vercel.json",
  "clean URLs"
]) {
  assertIncludes(readme, needle, "README");
}

for (const needle of [
  "pnpm audit:hosting",
  "pnpm preview:web",
  "pnpm smoke:web-routes",
  "netlify.toml",
  "vercel.json",
  "Public support URL",
  "Public privacy policy URL"
]) {
  assertIncludes(releasePlan, needle, "Store release plan");
}

if (packageJson.scripts?.["smoke:web-routes"] !== "node scripts/smoke-web-routes.mjs") {
  fail("package.json must expose smoke:web-routes for release clean-route verification.");
}
if (!packageJson.scripts?.["release:check"]?.includes("pnpm smoke:web-routes")) {
  fail("release:check must run smoke:web-routes after build:web.");
}
if (!packageJson.scripts?.["eas:deploy:web"]?.includes("eas deploy --prod --export-dir dist --no-source-maps")) {
  fail("package.json must expose an EAS Deploy command for public support/privacy hosting.");
}
assertIncludes(packageJson.scripts?.["eas:deploy:web"] ?? "", "node scripts/guard-eas-command.mjs deploy:web", "package.json eas:deploy:web");
assertIncludes(serveDist, "createDistServer", "scripts/serve-dist.mjs");

for (const needle of [
  "EAS Deploy",
  "EAS_WEB_DEPLOY_APPROVED=1",
  "pnpm eas:deploy:web",
  "eas deploy --prod --export-dir dist --no-source-maps"
]) {
  assertIncludes(releasePlan, needle, "Store release plan");
}

if (failures.length > 0) {
  for (const message of failures) console.error(`HOSTING AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Hosting audit passed: clean route rewrites, local dist preview, and release docs are aligned.");

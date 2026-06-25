#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const tokens = JSON.parse(fs.readFileSync(path.join(root, "design", "design-tokens.json"), "utf8"));
const failures = [];
const genericExperiencePatterns = [
  /\bAI[- ]powered\b/i,
  /\bunlock (?:your )?(?:creativity|potential)\b/i,
  /\bunleash\b/i,
  /\bseamless(?:ly)?\b/i,
  /\belevate your\b/i,
  /\btransform your\b/i,
  /\bpersonalized journey\b/i,
  /\bthink outside the box\b/i,
  /\brevolutioni[sz]e\b/i,
  /\bgame-changing\b/i,
  /\bcutting-edge\b/i,
  /\bin today'?s fast-paced world\b/i
];

function fail(message) {
  failures.push(message);
}

function hexToRgb(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) throw new Error(`Invalid hex color: ${hex}`);
  return match[1].match(/../g).map((part) => parseInt(part, 16) / 255);
}

function linearize(channel) {
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(linearize);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground, background) {
  const foregroundLum = luminance(foreground);
  const backgroundLum = luminance(background);
  return (Math.max(foregroundLum, backgroundLum) + 0.05) / (Math.min(foregroundLum, backgroundLum) + 0.05);
}

function assertContrast(foregroundName, backgroundName, minimum = 4.5) {
  const ratio = contrast(tokens.color[foregroundName], tokens.color[backgroundName]);
  if (ratio < minimum) {
    fail(`${foregroundName} on ${backgroundName} contrast is ${ratio.toFixed(2)}; expected at least ${minimum}.`);
  }
}

for (const name of ["canvas", "surface", "ink", "inkMuted", "accent", "twist", "success"]) {
  if (!/^#[0-9A-F]{6}$/i.test(tokens.color[name])) fail(`color.${name} must be a six-digit hex value.`);
}

for (const background of ["canvas", "surface", "surfaceRaised", "accentSoft", "twistSoft", "successSoft"]) {
  assertContrast("ink", background);
}

for (const background of ["canvas", "surface", "surfaceRaised"]) {
  assertContrast("inkMuted", background);
}

for (const [foreground, background] of [
  ["surface", "accent"],
  ["surface", "accentPressed"],
  ["accent", "accentSoft"],
  ["twist", "twistSoft"],
  ["success", "successSoft"],
  ["warning", "canvas"],
  ["focusRing", "surface"]
]) {
  assertContrast(foreground, background);
}

if (tokens.layout.minTouchTarget < 44) fail("layout.minTouchTarget must be at least 44.");
if (tokens.radius.md > 8) fail("radius.md should stay 8 or below for the product UI.");
if (tokens.radius.lg > 12) fail("radius.lg should stay 12 or below for restrained cards.");

const sourceFiles = listSourceFiles(path.join(root, "app"))
  .concat(listSourceFiles(path.join(root, "src")))
  .concat([path.join(root, "design", "design-tokens.json"), path.join(root, "scripts", "generate-assets.mjs")]);

for (const filePath of sourceFiles) {
  const relativePath = path.relative(root, filePath);
  const text = fs.readFileSync(filePath, "utf8");
  if (/letterSpacing\s*:\s*-\d/.test(text)) fail(`${relativePath} contains negative letterSpacing.`);
  if (/#5B5FEF|#F7F4EC|#8B5CF6/i.test(text)) fail(`${relativePath} contains a legacy generic palette color.`);
  if (/sparkles-outline/.test(text)) fail(`${relativePath} uses sparkles-outline; avoid AI-coded sparkle affordances.`);
  for (const pattern of genericExperiencePatterns) {
    if (pattern.test(text)) fail(`${relativePath} contains generic product language: ${pattern}.`);
  }
}

const playScreen = fs.readFileSync(path.join(root, "app", "play", "[challengeId].tsx"), "utf8");
const todayScreen = fs.readFileSync(path.join(root, "app", "index.tsx"), "utf8");
const scaffold = fs.readFileSync(path.join(root, "src", "components", "ScreenScaffold.tsx"), "utf8");
const challengeCard = fs.readFileSync(path.join(root, "src", "components", "ChallengeCard.tsx"), "utf8");
const trailScreen = fs.readFileSync(path.join(root, "app", "trail", "index.tsx"), "utf8");
const designSystem = fs.readFileSync(path.join(root, "docs", "DESIGN_SYSTEM.md"), "utf8");

if (!scaffold.includes("title === \"THREE\" ? <ThreeStrokeMark />")) {
  fail("ScreenScaffold must reserve the three-idea fork mark for the main brand header.");
}
for (const needle of ["webSafeGutter", "containedHorizontalPadding", "minWidth: 0", "flexWrap: \"wrap\""]) {
  if (!scaffold.includes(needle)) fail(`ScreenScaffold must include responsive containment guard: ${needle}.`);
}
if (!challengeCard.includes("<ThreeStrokeMark completed={completed} />")) {
  fail("ChallengeCard must carry the three-idea fork motif on the daily challenge surface.");
}
for (const needle of ["minWidth: 0", "flexWrap: \"wrap\"", "flexShrink: 1"]) {
  if (!challengeCard.includes(needle)) fail(`ChallengeCard must include mobile overflow guard: ${needle}.`);
}
for (const needle of ["flexWrap: \"wrap\"", "flexBasis: 0", "minWidth: 144"]) {
  if (!todayScreen.includes(needle)) fail(`Today stats row must include phone-width overflow guard: ${needle}.`);
}
const constraintChip = fs.readFileSync(path.join(root, "src", "components", "ConstraintChip.tsx"), "utf8");
for (const needle of ["maxWidth: \"100%\"", "flexShrink: 1"]) {
  if (!constraintChip.includes(needle)) fail(`ConstraintChip must include long-label overflow guard: ${needle}.`);
}
if (!todayScreen.includes("pathSignature") || !todayScreen.includes("signatureOne")) {
  fail("Today completion state must include the saved idea signature motif.");
}
if (!playScreen.includes("backgroundColor: colors.twistSoft") || !playScreen.includes("borderColor: colors.twist")) {
  fail("Twist reveal surfaces must stay visually distinct from normal panels.");
}
if (!playScreen.includes("ANGLE") || !playScreen.includes("Change the angle")) {
  fail("Nudge UI must use authored angle language instead of generic inspiration copy.");
}
if (!trailScreen.includes("not a score of your creativity")) {
  fail("Trail metrics must explicitly avoid scoring the user's creativity.");
}
for (const phrase of [
  "small, deliberate daily ritual",
  "not to look like a generic productivity app",
  "One signature motif",
  "Make cards earn their frame",
  "No decorative gradient blobs"
]) {
  if (!designSystem.includes(phrase)) fail(`Design system must include taste guardrail: ${phrase}`);
}

if (failures.length > 0) {
  for (const message of failures) console.error(`DESIGN AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Design audit passed: token contrast, touch targets, radius discipline, motif checks, and generic-UI guardrails look good.");

function listSourceFiles(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listSourceFiles(entryPath);
    if (/\.(ts|tsx|json)$/.test(entry.name)) return [entryPath];
    return [];
  });
}

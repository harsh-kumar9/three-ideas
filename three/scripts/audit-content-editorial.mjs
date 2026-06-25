#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const contentPath = path.join(root, "content", "challenges.json");
const library = JSON.parse(fs.readFileSync(contentPath, "utf8"));
const challenges = library.challenges ?? [];
const failures = [];

const expectedDomains = [
  "everyday",
  "social",
  "design",
  "expression",
  "explanation",
  "connection",
  "metacognition"
];
const expectedPatterns = [
  "make",
  "fit",
  "reframe",
  "combine",
  "choose",
  "explain",
  "connect",
  "hold"
];

const genericCopyPatterns = [
  /\bunlock (?:your )?creativity\b/i,
  /\btap into\b/i,
  /\bdelve into\b/i,
  /\bseamless(?:ly)?\b/i,
  /\brevolutioni[sz]e\b/i,
  /\bgame-changing\b/i,
  /\bcutting-edge\b/i,
  /\bthink outside the box\b/i,
  /\bunleash\b/i,
  /\belevate your\b/i,
  /\btransform your\b/i,
  /\bpersonalized journey\b/i,
  /\bin today'?s fast-paced world\b/i
];
const placeholderPatterns = [
  /\blorem ipsum\b/i,
  /\bTODO\b/,
  /\bTBD\b/,
  /\bplaceholder (?:copy|text|content)\b/i,
  /\bdummy\b/i,
  /\bsample text\b/i
];

function fail(message) {
  failures.push(message);
}

function countBy(items, key) {
  return items.reduce((counts, item) => {
    const value = typeof key === "function" ? key(item) : item[key];
    counts.set(value, (counts.get(value) ?? 0) + 1);
    return counts;
  }, new Map());
}

function userFacingText(challenge) {
  return [
    ["title", challenge.title],
    ["hook", challenge.hook],
    ["prompt.setup", challenge.prompt?.setup],
    ["prompt.question", challenge.prompt?.question],
    ["ideaGuidance", challenge.ideaGuidance],
    ["choicePrompt", challenge.choicePrompt],
    ["twist.eyebrow", challenge.twist?.eyebrow],
    ["twist.text", challenge.twist?.text],
    ["adaptationPrompt", challenge.adaptationPrompt],
    ["finalPrompt", challenge.finalPrompt],
    ["reflection.prompt", challenge.reflection?.prompt],
    ["completion.headline", challenge.completion?.headline],
    ["completion.line", challenge.completion?.line],
    ...(challenge.constraints ?? []).map((text, index) => [`constraints.${index}`, text]),
    ...(challenge.nudges ?? []).map((nudge, index) => [`nudges.${index}`, nudge.text]),
    ...(challenge.reasonOptions ?? []).map((option, index) => [`reasonOptions.${index}`, option.label]),
    ...(challenge.adaptationOptions ?? []).flatMap((option, index) => [
      [`adaptationOptions.${index}.label`, option.label],
      [`adaptationOptions.${index}.helper`, option.helper]
    ]),
    ...(challenge.reflection?.options ?? []).map((option, index) => [`reflection.options.${index}`, option.label])
  ].filter(([, value]) => typeof value === "string");
}

function editorialText(challenge) {
  return [
    ["editorial.targetMove", challenge.editorial?.targetMove],
    ["editorial.twistPurpose", challenge.editorial?.twistPurpose],
    ["editorial.difficultyRationale", challenge.editorial?.difficultyRationale],
    ...(challenge.editorial?.plausibleRoutes ?? []).map((route, index) => [`editorial.plausibleRoutes.${index}`, route]),
    ...(challenge.editorial?.contentRisks ?? []).map((risk, index) => [`editorial.contentRisks.${index}`, risk])
  ].filter(([, value]) => typeof value === "string");
}

function firstWord(text) {
  return text.trim().split(/\s+/)[0]?.replace(/[^A-Za-z]/g, "") ?? "";
}

function maxRun(items, key) {
  let longest = 0;
  let current = 0;
  let previous;
  for (const item of items) {
    const value = typeof key === "function" ? key(item) : item[key];
    current = value === previous ? current + 1 : 1;
    longest = Math.max(longest, current);
    previous = value;
  }
  return longest;
}

if (!Array.isArray(challenges) || challenges.length === 0) {
  fail("challenge library is empty or malformed.");
}

const domainCounts = countBy(challenges, "domain");
const patternCounts = countBy(challenges, "pattern");
const difficultyCounts = countBy(challenges, "difficulty");
const questionOpeners = countBy(challenges, (challenge) => firstWord(challenge.prompt?.question ?? ""));

for (const domain of expectedDomains) {
  if (!domainCounts.has(domain)) fail(`domain ${domain} is not represented.`);
}
for (const pattern of expectedPatterns) {
  if (!patternCounts.has(pattern)) fail(`pattern ${pattern} is not represented.`);
}
for (const difficulty of [1, 2, 3]) {
  if ((difficultyCounts.get(difficulty) ?? 0) !== 14) {
    fail(`difficulty ${difficulty} should have 14 launch challenges, found ${difficultyCounts.get(difficulty) ?? 0}.`);
  }
}

for (const challenge of challenges.slice(0, 14)) {
  if (challenge.difficulty !== 1) fail(`${challenge.id} appears in the opening act but is difficulty ${challenge.difficulty}.`);
}
for (const challenge of challenges.slice(14, 28)) {
  if (challenge.difficulty !== 2) fail(`${challenge.id} appears in the middle act but is difficulty ${challenge.difficulty}.`);
}
for (const challenge of challenges.slice(28, 42)) {
  if (challenge.difficulty !== 3) fail(`${challenge.id} appears in the final act but is difficulty ${challenge.difficulty}.`);
}

if (Math.max(...domainCounts.values()) > 10) fail("one domain owns more than 10 challenges; the season will feel narrow.");
if (Math.max(...patternCounts.values()) > 13) fail("one thinking pattern owns more than 13 challenges; the season will feel repetitive.");
if (maxRun(challenges, "domain") > 3) fail("more than three adjacent challenges share the same domain.");
if (maxRun(challenges, "pattern") > 3) fail("more than three adjacent challenges share the same thinking pattern.");
if (Math.max(...questionOpeners.values()) > 8) fail("too many prompt questions begin with the same verb.");
if (questionOpeners.get("Generate") > 4) fail('prompt questions overuse "Generate"; use more authored, concrete verbs.');

const seenTitles = new Set();
const seenHooks = new Set();
for (const challenge of challenges) {
  const label = `${challenge.sequence}:${challenge.id}`;
  if (challenge.status !== "launch") fail(`${label} is not marked launch.`);
  if (seenTitles.has(challenge.title)) fail(`${label} repeats a title.`);
  if (seenHooks.has(challenge.hook)) fail(`${label} repeats a hook.`);
  seenTitles.add(challenge.title);
  seenHooks.add(challenge.hook);

  if (challenge.estimatedSeconds < 75 || challenge.estimatedSeconds > 150) {
    fail(`${label} estimatedSeconds should stay between 75 and 150 for a daily beta session.`);
  }
  if (challenge.maxCharactersPerIdea < 60 || challenge.maxCharactersPerIdea > 120) {
    fail(`${label} maxCharactersPerIdea should stay short enough for mobile entry.`);
  }
  if ((challenge.constraints ?? []).some((constraint) => constraint.length > 44)) {
    fail(`${label} has a constraint longer than 44 characters.`);
  }
  if (!Array.isArray(challenge.editorial?.contentRisks)) {
    fail(`${label} editorial.contentRisks must exist, even when empty.`);
  }

  for (const [field, text] of [...userFacingText(challenge), ...editorialText(challenge)]) {
    for (const pattern of placeholderPatterns) {
      if (pattern.test(text)) fail(`${label} ${field} contains placeholder copy: "${text}".`);
    }
  }
  for (const [field, text] of userFacingText(challenge)) {
    for (const pattern of genericCopyPatterns) {
      if (pattern.test(text)) fail(`${label} ${field} uses generic product-copy language: "${text}".`);
    }
  }
}

if (failures.length > 0) {
  for (const message of failures) console.error(`EDITORIAL AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log(
  `Editorial audit passed: ${challenges.length} authored challenges, ${domainCounts.size} domains, ${patternCounts.size} patterns, and varied prompt language.`
);

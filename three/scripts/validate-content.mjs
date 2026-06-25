#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const contentPath = path.join(root, 'content', 'challenges.json');

const fail = (message) => {
  console.error(`CONTENT ERROR: ${message}`);
  process.exitCode = 1;
};

let library;
try {
  library = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
} catch (error) {
  console.error(`Unable to parse ${contentPath}:`, error.message);
  process.exit(1);
}

const challenges = library.challenges;
if (!Array.isArray(challenges)) {
  console.error('CONTENT ERROR: challenges must be an array');
  process.exit(1);
}

const required = [
  'id', 'sequence', 'seasonId', 'status', 'title', 'hook', 'domain', 'pattern',
  'difficulty', 'estimatedSeconds', 'constraints', 'prompt', 'ideaCount',
  'maxCharactersPerIdea', 'ideaGuidance', 'nudges', 'choicePrompt',
  'reasonOptions', 'twist', 'adaptationOptions', 'finalPrompt', 'reflection',
  'completion', 'editorial'
];
const allowedMoves = ['keep', 'change', 'combine', 'new'];
const idPattern = /^[a-z0-9-]+$/;
const ids = new Set();
const sequences = new Set();
let onboardingCount = 0;

for (const c of challenges) {
  const label = c?.id ?? `sequence ${c?.sequence ?? '?'}`;
  for (const field of required) {
    if (!(field in c)) fail(`${label} missing required field ${field}`);
  }
  if (!idPattern.test(c.id)) fail(`${label} has invalid id format`);
  if (ids.has(c.id)) fail(`duplicate id ${c.id}`);
  ids.add(c.id);
  if (!Number.isInteger(c.sequence) || c.sequence < 1) fail(`${label} sequence must be a positive integer`);
  if (sequences.has(c.sequence)) fail(`duplicate sequence ${c.sequence}`);
  sequences.add(c.sequence);
  if (c.onboarding) onboardingCount += 1;
  if (c.ideaCount !== 3) fail(`${label} ideaCount must equal 3`);
  if (![1, 2, 3].includes(c.difficulty)) fail(`${label} difficulty must be 1, 2, or 3`);
  if (!Array.isArray(c.constraints) || c.constraints.length < 2 || c.constraints.length > 6) fail(`${label} must have 2–6 constraints`);
  if (!Array.isArray(c.nudges) || c.nudges.length !== 3) fail(`${label} must have exactly 3 nudges`);
  if (!Array.isArray(c.reasonOptions) || c.reasonOptions.length !== 4) fail(`${label} must have exactly 4 reason options`);
  if (!Array.isArray(c.adaptationOptions) || c.adaptationOptions.length !== 4) fail(`${label} must have exactly 4 adaptation options`);
  const moves = c.adaptationOptions.map((x) => x.id);
  if (JSON.stringify(moves) !== JSON.stringify(allowedMoves)) fail(`${label} adaptation options must be ${allowedMoves.join(', ')}`);
  if (!Array.isArray(c.reflection?.options) || c.reflection.options.length < 4 || c.reflection.options.length > 8) fail(`${label} reflection must have 4–8 options`);
  if (!Array.isArray(c.editorial?.plausibleRoutes) || c.editorial.plausibleRoutes.length < 3) fail(`${label} needs at least 3 editorial plausible routes`);

  const max = [
    ['title', c.title, 48], ['hook', c.hook, 90], ['prompt.setup', c.prompt?.setup, 320],
    ['prompt.question', c.prompt?.question, 220], ['ideaGuidance', c.ideaGuidance, 240],
    ['choicePrompt', c.choicePrompt, 120], ['twist.text', c.twist?.text, 240],
    ['finalPrompt', c.finalPrompt, 160], ['reflection.prompt', c.reflection?.prompt, 160],
    ['completion.line', c.completion?.line, 200]
  ];
  for (const [field, value, limit] of max) {
    if (typeof value !== 'string' || value.trim().length === 0) fail(`${label} ${field} must be non-empty text`);
    else if ([...value].length > limit) fail(`${label} ${field} exceeds ${limit} characters (${[...value].length})`);
  }

  const uniqueReasonIds = new Set(c.reasonOptions.map((x) => x.id));
  if (uniqueReasonIds.size !== c.reasonOptions.length) fail(`${label} has duplicate reason IDs`);
  const uniqueNudgeIds = new Set(c.nudges.map((x) => x.id));
  if (uniqueNudgeIds.size !== c.nudges.length) fail(`${label} has duplicate nudge IDs`);
}

const sorted = [...sequences].sort((a, b) => a - b);
for (let i = 0; i < sorted.length; i += 1) {
  if (sorted[i] !== i + 1) fail(`sequence gap: expected ${i + 1}, found ${sorted[i]}`);
}
if (library.season?.challengeCount !== challenges.length) fail('season.challengeCount does not match challenges.length');
if (onboardingCount !== 1) fail(`expected exactly 1 onboarding challenge, found ${onboardingCount}`);
if (challenges.length !== 42) fail(`launch package expects 42 challenges, found ${challenges.length}`);

if (process.exitCode) process.exit(process.exitCode);
console.log(`Content valid: ${challenges.length} challenges, sequences 1–${challenges.length}, ${ids.size} unique IDs.`);

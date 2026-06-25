#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const outDir = path.join(root, "release-evidence");
const now = new Date();
const stamp = now.toISOString().replace(/[:.]/g, "-");
const outPath = path.join(outDir, `ios-testflight-${stamp}.md`);

const packageJson = JSON.parse(read("package.json"));
const appConfig = require(path.join(root, "app.config.js")).expo;
const easJson = JSON.parse(read("eas.json"));
const storeConfig = JSON.parse(read("store.config.json"));
const buildNote = read("docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md");
const privacyPolicy = read("docs/PRIVACY_POLICY_DRAFT.md");
const storePrivacy = read("docs/STORE_PRIVACY_DECLARATIONS.md");
const analyticsSchema = read("docs/ANALYTICS_SCHEMA.md");
const releasePlan = read("docs/STORE_RELEASE_PLAN.md");

fs.mkdirSync(outDir, { recursive: true });

const english = storeConfig.apple?.info?.["en-US"] ?? {};
const readinessFlags = [
  "EAS_POSTHOG_ENV_READY",
  "POSTHOG_CAPTURE_VERIFIED",
  "EAS_BUILD_UPLOAD_APPROVED",
  "EAS_WEB_DEPLOY_APPROVED",
  "APP_STORE_CONNECT_READY"
];

const content = [
  "# THREE iOS TestFlight Evidence Packet",
  "",
  `Generated: ${now.toISOString()}`,
  "",
  "## App Identity",
  "",
  `- App name: ${appConfig.name}`,
  `- Slug: ${appConfig.slug}`,
  `- Version: ${packageJson.version}`,
  `- iOS bundle identifier: ${appConfig.ios?.bundleIdentifier ?? "unknown"}`,
  `- iOS build number env/default: ${process.env.IOS_BUILD_NUMBER ?? "app.config.js default"}`,
  `- Apple team expected by docs: 86Y7PX98AJ`,
  `- EAS project ID: ${appConfig.extra?.eas?.projectId ?? "unknown"}`,
  `- EAS production iOS simulator flag: ${String(easJson.build?.production?.ios?.simulator)}`,
  `- EAS production channel: ${easJson.build?.production?.channel ?? "unknown"}`,
  "",
  "## Readiness Flags In This Shell",
  "",
  ...readinessFlags.map((name) => `- ${name}: ${process.env[name] ?? "unset"}`),
  "",
  "## App Store Metadata Snapshot",
  "",
  `- Title: ${english.title ?? "missing"}`,
  `- Subtitle: ${english.subtitle ?? "missing"}`,
  `- Release notes: ${english.releaseNotes ?? "missing"}`,
  `- Support URL: ${english.supportUrl ?? "missing"}`,
  `- Privacy URL: ${english.privacyPolicyUrl ?? "missing"}`,
  `- Manual release: ${String(storeConfig.apple?.release?.automaticRelease === false)}`,
  `- Categories: ${JSON.stringify(storeConfig.apple?.categories ?? [])}`,
  "",
  "## Privacy And Analytics Claims",
  "",
  `- Privacy policy effective date present: ${String(privacyPolicy.includes("Effective date: June 24, 2026"))}`,
  `- Store privacy declares no AI calls: ${String(storePrivacy.includes("No AI calls."))}`,
  `- Analytics schema forbids written answer text: ${String(analyticsSchema.includes("must never include written idea text"))}`,
  `- PostHog smoke event documented: ${String(analyticsSchema.includes("posthog_smoke_test"))}`,
  "",
  "## Public URL Status From Release Plan",
  "",
  `- Public support URL line: ${lineWithPrefix(releasePlan, "Public support URL:")}`,
  `- Public privacy policy URL line: ${lineWithPrefix(releasePlan, "Public privacy policy URL:")}`,
  "",
  "## Required Command Evidence",
  "",
  "Paste command output or link to saved output for each item before adding testers:",
  "",
  "- [ ] `pnpm release:check`",
  "- [ ] `pnpm analytics:posthog-smoke:eas` and PostHog UI shows `posthog_smoke_test`",
  "- [ ] `pnpm ios:external-status`",
  "- [ ] `pnpm ios:testflight:check`",
  "- [ ] `pnpm eas:asc:status` reports connected",
  "- [ ] `pnpm eas:metadata:lint`",
  "- [ ] Production EAS iOS build URL",
  "- [ ] `pnpm eas:submit:ios` result",
  "- [ ] App Store Connect TestFlight processing result",
  "- [ ] Internal tester checklist from `docs/IOS_INTERNAL_TESTING.md`",
  "",
  "## Pre-Tester Manual QA",
  "",
  "Complete these on the selected TestFlight build before adding testers:",
  "",
  "- [ ] First launch shows Today and one obvious next action.",
  "- [ ] Complete onboarding challenge from Today through saved idea.",
  "- [ ] Background and resume from intro, ideate, adapt, and complete states.",
  "- [ ] Resume an in-progress draft without losing written local answers.",
  "- [ ] Review Trail and Trail detail, then start a practice idea.",
  "- [ ] Toggle Usage analytics off and on; confirm queued analytics clears when disabled.",
  "- [ ] Open Privacy and Support from Settings and from the public URLs.",
  "- [ ] Share beta feedback; confirm no local answers are attached.",
  "- [ ] Enable reminders, deny permission if prompted, then disable reminders.",
  "- [ ] Export local data only to yourself; delete local data and confirm Today resets.",
  "- [ ] Run the perception stress test in `docs/USER_PERCEPTION_STRESS_TEST.md` with at least two reviewers.",
  "",
  "## Analytics Health Evidence",
  "",
  "Before interpreting product behavior:",
  "",
  "- [ ] PostHog has `posthog_smoke_test` from `pnpm analytics:posthog-smoke:eas`.",
  "- [ ] TestFlight build events include `app_open`, `screen_view`, `challenge_start`, `stage_transition`, and `challenge_completed`.",
  "- [ ] Background/resume testing produces `app_backgrounded` and `draft_resume` without written answer text.",
  "- [ ] Settings testing produces `settings_changed`, `feedback_started`, `data_export_started`, and `local_data_deleted` as applicable.",
  "- [ ] `pnpm analyze:beta-events -- path/to/events.ndjson` privacy scan passes.",
  "- [ ] Metrics include first-session completion, start-to-choose conversion, draft-resume rate, next-day open after completion, and trust/control signals.",
  "",
  "## App Store Connect Manual Evidence",
  "",
  "- [ ] TestFlight beta app description, What to Test, and feedback prompt match `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md`.",
  "- [ ] App Review note matches the v1 claim: no account, social feed, ads, AI, paid content, or cloud sync.",
  "- [ ] Export compliance says standard HTTPS only and `usesNonExemptEncryption=false`.",
  "- [ ] App Privacy uses `docs/STORE_PRIVACY_DECLARATIONS.md` and does not mark written answers as collected user content.",
  "- [ ] Screenshots use safe sample content and include Settings privacy controls.",
  "",
  "## TestFlight Build Note",
  "",
  "Fill this section from `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md` for the candidate build:",
  "",
  fenced(buildNote),
  "",
  "## Stop Conditions",
  "",
  "- Stop if any written answer text appears in analytics, logs, screenshots, feedback, support messages, or third-party services.",
  "- Stop if public support/privacy URLs do not match the binary and metadata.",
  "- Stop if testers cannot complete Today -> Play -> Trail -> Settings on a supported iPhone.",
  "- Stop if two reviewers independently call the build generic, confusing, homework-like, visually broken, or untrustworthy.",
  "",
  "## Post-Cohort Decision Record",
  "",
  "Fill after the internal cohort, before widening testing:",
  "",
  "- Event export path:",
  "- `pnpm analyze:beta-events -- path/to/events.ndjson` summary:",
  "- Strongest clarity quote:",
  "- Strongest trust quote:",
  "- Strongest repeat-interest quote:",
  "- Metric that supports the next bet:",
  "- Metric that contradicts the next bet:",
  "- One product bet for the next build:",
  "- Change explicitly rejected for v1:",
  "",
  "## Decision",
  "",
  "- Go / no-go:",
  "- Evidence owner:",
  "- Date:",
  "- Notes:",
  ""
].join("\n");

fs.writeFileSync(outPath, content);
console.log(`Generated ${path.relative(root, outPath)}`);

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function lineWithPrefix(text, prefix) {
  return text
    .split(/\r?\n/)
    .find((line) => line.startsWith(prefix)) ?? `${prefix} missing`;
}

function fenced(text) {
  return ["```markdown", text.trim(), "```"].join("\n");
}

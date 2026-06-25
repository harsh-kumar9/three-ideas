# THREE

THREE is a cross-platform Expo app for iOS, Android, and web. The product loop is intentionally small: write three ideas, choose one, reveal a twist, adapt, and save the idea locally.

## Quick Start

Use Node `20.19.4` or newer and pnpm `11.7.0`.

```bash
pnpm install
pnpm start
```

Analyze exported beta events:

```bash
pnpm analyze:beta-events -- path/to/events.ndjson
```

Common local checks:

```bash
pnpm preflight
pnpm audit:design
pnpm audit:assets
pnpm audit:accessibility
pnpm audit:analytics-schema
pnpm audit:analytics-instrumentation
pnpm audit:beta-lifecycle
pnpm audit:ci-workflow
pnpm audit:content-editorial
pnpm audit:deployment-guards
pnpm audit:env-contract
pnpm audit:hosting
pnpm audit:journey-coverage
pnpm audit:navigation
pnpm audit:platform-config
pnpm audit:privacy
pnpm audit:release-recovery
pnpm audit:review-compliance
pnpm audit:store-metadata
pnpm audit:store-privacy
pnpm audit:store-screenshots
pnpm audit:testflight-readiness
pnpm audit:user-perception
pnpm check
pnpm build:web
pnpm preview:web
pnpm smoke:web-routes
pnpm audit:artifacts
pnpm audit:store-readiness
pnpm eas:deploy:web
pnpm eas:metadata:lint
```

Release-candidate check:

```bash
pnpm release:check
```

`release:check` regenerates app assets, checks Expo dependency alignment, runs all quality gates, exports the web build, smoke-tests clean store routes, and audits the exported artifact.

Store/TestFlight readiness check:

```bash
pnpm store:check
pnpm ios:external-status
pnpm ios:testflight:check
pnpm eas:build:ios-production
```

`store:check` runs the local release gate and then fails on unresolved external blockers such as missing analytics env, unfinished privacy policy identity, missing public URLs, or unapproved EAS source upload.
`ios:external-status` is read-only and checks EAS login, PostHog env presence, public URL metadata, App Store Connect link status, and local readiness flags.
Use `pnpm analytics:posthog-smoke` after the real PostHog key exists to send one safe `posthog_smoke_test` setup event; set `POSTHOG_CAPTURE_VERIFIED=1` only after it appears in PostHog.
Use `pnpm eas:asc:status` to inspect App Store Connect linking and `APP_STORE_CONNECT_READY=1 pnpm eas:asc:connect` after the app record exists.
`eas:build:ios-production` runs the strict TestFlight gate before starting the iOS App Store build.

The static web export includes `/privacy` and `/support` pages for store metadata. `pnpm audit:artifacts` requires both routes and their core copy before a release candidate passes. `netlify.toml`, `vercel.json`, `pnpm preview:web`, and `pnpm smoke:web-routes` keep clean URLs available for local QA and public hosting.

Preferred public hosting for the iOS metadata URLs is EAS Deploy:

```bash
EAS_WEB_DEPLOY_APPROVED=1 pnpm eas:deploy:web
```

This publishes the Expo Router web export publicly. After deploy, verify `/support` and `/privacy`, then copy those public URLs into `docs/STORE_RELEASE_PLAN.md` and `store.config.json`.

Apply verified public URLs with:

```bash
pnpm store:apply-urls -- --support-url=https://<chosen-host>/support --privacy-url=https://<chosen-host>/privacy
```

## Quality Gates

- `pnpm preflight`: runtime, native config, EAS profile, required release docs, and token alignment.
- `pnpm audit:design`: design-token contrast, touch target, radius, motif, generic-UI language, and legacy-palette checks.
- `pnpm audit:assets`: app icon, adaptive icon, splash, favicon, notification icon, and Expo asset config checks.
- `pnpm audit:accessibility`: pressable, text input, switch, and shared button accessibility checks.
- `pnpm audit:analytics-schema`: analytics event/property docs drift check.
- `pnpm audit:analytics-instrumentation`: analytics event and screen-view call-site coverage.
- `pnpm audit:beta-lifecycle`: beta telemetry, feedback, review-template, and iOS test-plan checks.
- `pnpm audit:ci-workflow`: GitHub Actions stays wired to the canonical release-candidate gate.
- `pnpm audit:content-editorial`: challenge variety, pacing, prompt-language, and generic-copy checks.
- `pnpm audit:deployment-guards`: EAS build/submit commands require explicit upload/store readiness variables.
- `pnpm audit:env-contract`: `.env.example`, app identity overrides, analytics env, release docs, and EAS readiness flags stay aligned.
- `pnpm audit:hosting`: Netlify/Vercel clean route rewrites and local `dist` preview stay aligned with store metadata routes.
- `pnpm audit:journey-coverage`: dedicated product-journey tests cover first session, interruption, replay, and trust controls.
- `pnpm audit:navigation`: Expo Router file and internal navigation target alignment.
- `pnpm audit:platform-config`: native capabilities, permissions, dependencies, and store/privacy claims stay aligned.
- `pnpm audit:privacy`: analytics call, telemetry dependency, and store/privacy claim checks.
- `pnpm audit:release-recovery`: beta incident severity, stop rules, hotfix gates, and tester communication checks.
- `pnpm audit:review-compliance`: Settings, privacy/support route, store-copy, and review-claim consistency.
- `pnpm audit:store-metadata`: App Store metadata scaffold, listing copy, category, URL placeholder, and guard alignment.
- `pnpm audit:store-privacy`: App Store App Privacy and Google Play Data Safety declarations stay aligned with analytics/privacy claims.
- `pnpm audit:store-screenshots`: screenshot surfaces, safe sample content, platform notes, and visual QA stay documented.
- `pnpm audit:testflight-readiness`: iOS TestFlight plan, metadata, screenshots, privacy, helper commands, and strict external-readiness mode stay aligned.
- `pnpm audit:user-perception`: first-impression, visual QA, friction drills, and beta interest-signal protocol checks.
- `pnpm smoke:web-routes`: starts the exported `dist` preview on localhost and verifies clean store/public routes return expected release copy.
- `pnpm audit:artifacts`: web export route, support/privacy page, bundle-size, source-map, placeholder-key, and private-test-text checks.
- `pnpm audit:store-readiness`: strict external readiness blockers for TestFlight/Play/store upload.
- `pnpm validate-content`: 42-challenge content schema and sequence checks.
- `pnpm lint`: Expo lint rules.
- `pnpm typecheck`: strict TypeScript.
- `pnpm test`: analytics, storage, date, streak, reducer, product-journey, and full 42-day lifecycle coverage.

## Beta Event Analysis

After a TestFlight or Play internal cohort, export analytics events as JSON or NDJSON and run `pnpm analyze:beta-events -- path/to/events.ndjson`. The analyzer reports aggregate activation, completion, friction, trust/control, and repeat-interest signals from the current schema, checks for forbidden written-answer property keys, and never prints distinct IDs.

GitHub Actions runs the same release-candidate gate in `.github/workflows/three-ci.yml`.

## Analytics And Privacy

Written answers stay on device unless the user chooses Settings > Export data. Analytics intentionally exclude idea text and final idea text. Analytics no-op until `EXPO_PUBLIC_POSTHOG_API_KEY` is configured.

Local environment example:

```bash
cp .env.example .env
```

`.env.example` includes public analytics variables, optional app identity overrides, and the explicit EAS/App Store/Play readiness flags used by the release guards.

Do not add AI calls, accounts, crash reporting, remote config, or richer analytics without updating the privacy policy draft, store declarations, and tests.

## Release Notes

- Store release plan: `docs/STORE_RELEASE_PLAN.md`
- iOS/TestFlight plan: `docs/IOS_INTERNAL_TESTING.md`
- TestFlight readiness gate: `docs/TESTFLIGHT_READINESS.md`
- TestFlight build note template: `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md`
- iOS evidence packet: `pnpm generate:ios-evidence` writes to ignored `release-evidence/`
- App Store Connect manual checklist: `docs/APP_STORE_CONNECT_MANUAL_CHECKLIST.md`
- Analytics schema: `docs/ANALYTICS_SCHEMA.md`
- Beta learning plan: `docs/BETA_LEARNING_PLAN.md`
- Beta build review template: `docs/BETA_BUILD_REVIEW_TEMPLATE.md`
- Beta feedback guide: `docs/BETA_FEEDBACK_GUIDE.md`
- User perception stress test: `docs/USER_PERCEPTION_STRESS_TEST.md`
- Design system: `docs/DESIGN_SYSTEM.md`
- Store listing draft: `docs/STORE_LISTING_DRAFT.md`
- Store screenshot QA: `docs/STORE_SCREENSHOT_QA.md`
- Privacy policy draft: `docs/PRIVACY_POLICY_DRAFT.md`
- Store privacy declarations: `docs/STORE_PRIVACY_DECLARATIONS.md`
- Release recovery playbook: `docs/RELEASE_RECOVERY_PLAYBOOK.md`
- App Store metadata scaffold: `store.config.json`

Before TestFlight or Play internal testing, resolve:

- PostHog project key in EAS preview/production envs.
- Use `scripts/eas-posthog-env.command` to add the PostHog Project API key to both EAS environments.
- `EAS_POSTHOG_ENV_READY=1` after verifying EAS preview/production contain the PostHog key.
- `POSTHOG_CAPTURE_VERIFIED=1` after `pnpm analytics:posthog-smoke` sends `posthog_smoke_test` and the event appears in PostHog.
- Privacy policy publisher, contact, and effective date.
- Apple signing credentials and App Store Connect app record.
- Explicit approval before uploading source to Expo EAS cloud build.

EAS build scripts require `EAS_BUILD_UPLOAD_APPROVED=1` because Expo cloud builds upload project source. iOS submit requires `APP_STORE_CONNECT_READY=1`; Android submit requires `PLAY_CONSOLE_READY=1`.
EAS web deploy requires `EAS_WEB_DEPLOY_APPROVED=1` because it publishes the web support/privacy routes publicly.

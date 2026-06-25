# THREE store release plan

## Current build setup

The app is configured for EAS Build and EAS Submit.

- Expo config: `app.config.js`
- EAS profiles: `eas.json`
- Default iOS bundle ID: `com.creativethinking.three`
- Default Android package: `com.creativethinking.three`
- Store app name: `Three Ideas`
- Installed app display name: `THREE`
- First production version: `0.1.0`, build number/version code starts at `1`
- EAS project: `@harsh-kumar9/three`
- EAS project ID: `5bcdd7dd-6f86-47e2-8b45-cdc5023f27de`
- Apple Developer Team ID verified by EAS/Apple: `86Y7PX98AJ`
- iOS signing credentials: EAS distribution certificate and App Store provisioning profile are ready for `com.creativethinking.three`.
- EAS App Store Connect integration status checked on June 24, 2026: connected to `Three Ideas` (`6783818943`) for `com.creativethinking.three`.
- App Store metadata pushed on June 24, 2026 with store title `Three Ideas`, public support/privacy URLs, category, version info, and localized English listing copy.
- EAS Deploy production URL: `https://three.expo.app`.

These identifiers are safe placeholders for test builds, but they should be treated as a decision point before the first store submission. Once an app is live, changing identifiers means creating a new app listing.

Environment overrides:

```bash
APP_NAME="THREE" \
EXPO_APP_SLUG="three" \
EXPO_APP_SCHEME="three" \
IOS_BUNDLE_IDENTIFIER="com.yourcompany.three" \
IOS_BUILD_NUMBER="1" \
ANDROID_PACKAGE="com.yourcompany.three" \
ANDROID_VERSION_CODE="1" \
pnpm eas:build:production
```

## Commands

Run from `three/`.

```bash
pnpm generate:assets
pnpm generate:ios-evidence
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
pnpm audit:artifacts
pnpm check
pnpm build:web
pnpm preview:web
pnpm smoke:web-routes
pnpm store:apply-urls -- --support-url=https://<chosen-host>/support --privacy-url=https://<chosen-host>/privacy
pnpm release:check
pnpm audit:store-readiness
pnpm analytics:posthog-smoke:eas
pnpm ios:external-status
pnpm ios:testflight:check
pnpm store:check
pnpm eas:login
pnpm eas:init
pnpm eas:asc:status
pnpm eas:asc:connect
pnpm eas:deploy:web
pnpm eas:metadata:lint
pnpm eas:metadata:push
pnpm eas:build:preview
pnpm eas:build:ios-production
pnpm eas:build:production
pnpm eas:submit:ios
pnpm eas:submit:android
```

## CI and release candidate gate

GitHub Actions runs the canonical `pnpm release:check` gate from `.github/workflows/three-ci.yml` on pull requests and pushes that touch `three/`.

Before creating an EAS build intended for TestFlight or Play internal testing, run:

```bash
pnpm release:check
pnpm smoke:ios-bundle
pnpm audit:store-readiness
pnpm ios:external-status
pnpm ios:testflight:check
```

This regenerates native/web assets, checks Expo dependency alignment, runs preflight/design/assets/privacy/store-privacy/platform-config/analytics/navigation/journey/review/user-perception/deployment-guard/env/hosting/content/lint/type/test gates, exports the web build, smoke-tests clean public routes, audits the export for required routes, bundle size, placeholder keys, source maps, and private test text, smoke-tests the native iOS `export:embed` bundle step used by Xcode archive, and then runs a strict external readiness audit. Treat missing PostHog, TBD privacy policy fields, missing public URLs, unapproved EAS upload, and incomplete store-console access as release blockers for external testers even though they do not block local development.

If a beta or store-candidate build creates a privacy, data-loss, first-session, trust, analytics, or perception issue, use `docs/RELEASE_RECOVERY_PLAYBOOK.md` before inviting more testers or uploading a replacement build.

For iOS-specific go/no-go, use `docs/TESTFLIGHT_READINESS.md`. It keeps the Apple team, App Store Connect linkage, public URL, analytics, screenshot, TestFlight copy, and EAS upload approval checks in one place.

For each TestFlight build, fill `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md` before adding testers. It keeps tester-facing copy, App Review notes, cohort choice, and the one product bet together.

Run `pnpm generate:ios-evidence` for each iOS TestFlight candidate and fill the generated markdown packet in ignored `release-evidence/`. It records app identity, readiness flags, metadata snapshot, required command evidence, pre-tester manual QA, analytics health, App Store Connect manual evidence, the TestFlight build note, stop conditions, and the post-cohort decision record.

Use `docs/APP_STORE_CONNECT_MANUAL_CHECKLIST.md` while entering App Store Connect app information, App Privacy, TestFlight information, review notes, screenshots, and export compliance.

EAS cloud builds upload project source to Expo. The package scripts and macOS helper commands intentionally require:

- `EAS_BUILD_UPLOAD_APPROVED=1` before any `eas build` command.
- `EAS_WEB_DEPLOY_APPROVED=1` before publishing the public web export with EAS Deploy.
- `APP_STORE_CONNECT_READY=1` before connecting EAS to the App Store Connect app record.
- `APP_STORE_CONNECT_READY=1` before iOS submit.
- `APP_STORE_CONNECT_READY=1` and real public metadata URLs before App Store metadata push.
- `PLAY_CONSOLE_READY=1` before Android submit.
- `EAS_POSTHOG_ENV_READY=1` only after `EXPO_PUBLIC_POSTHOG_API_KEY` exists in EAS `preview` and `production`.
- `POSTHOG_CAPTURE_VERIFIED=1` only after `pnpm analytics:posthog-smoke:eas` sends `posthog_smoke_test` and the event appears in PostHog.

## Accounts and access

Required:

- Apple Developer Program membership. TestFlight and App Store iOS builds cannot proceed from an Apple ID that has no associated paid developer team.
- App Store Connect access with Account Holder, Admin, or App Manager permissions.
- Google Play Console developer account.
- Expo account for EAS Build.

Google Play note: new personal Play developer accounts may need a closed test with at least 12 opted-in testers for 14 continuous days before production access.

## Store listing direction

Working positioning:

- Store app name: `Three Ideas`
- In-app display name: `THREE`
- Subtitle/tagline: `Three ideas. One choice. One twist.`
- Short description: `A three-minute daily game for getting past your first answer.`
- Primary category recommendation: start as a game/puzzle-style daily app, not a medical, productivity, or cognitive-training product.
- Avoid claims like “improves intelligence,” “treats cognitive decline,” or “measures creativity.”

Required assets still needed before review:

- App Store screenshots for iPhone sizes required in App Store Connect.
- iPad screenshots are not required for v1 because `ios.supportsTablet` is disabled until tablet QA is deliberate.
- Google Play phone screenshots.
- Google Play feature graphic.
- Public support URL, using the exported `/support` route after the web build is hosted.
- Public privacy policy URL, using the exported `/privacy` route after the web build is hosted and publisher/contact details are finalized.

Use `docs/STORE_SCREENSHOT_QA.md` before uploading App Store screenshots, Google Play screenshots, or the Google Play feature graphic. It records safe sample answer text, required surfaces, visual QA checks, and official platform references to re-check before final upload.

Public support URL: https://three.expo.app/support
Public privacy policy URL: https://three.expo.app/privacy

## Public support/privacy hosting

The store metadata URLs should be clean public routes, not raw `.html` artifact paths:

- Support: `https://<chosen-host>/support`
- Privacy policy: `https://<chosen-host>/privacy`

Preferred hosting for the iOS metadata URLs is EAS Deploy because this app is already linked to the Expo project used for EAS Build:

```bash
EAS_WEB_DEPLOY_APPROVED=1 pnpm eas:deploy:web
```

This runs `pnpm release:check`, deploys the exported web build with `eas deploy --prod --export-dir dist --no-source-maps`, and prints the production deployment URL. After deploy, open `/support` and `/privacy` on that public URL before replacing the `TBD` values below and the placeholder URLs in `store.config.json`.

After the public routes are verified, apply the URLs consistently:

```bash
pnpm store:apply-urls -- --support-url=https://<chosen-host>/support --privacy-url=https://<chosen-host>/privacy
pnpm audit:store-metadata
```

The repo also includes both `netlify.toml` and `vercel.json` for the static web export. Use either host instead if it is faster to connect to the project, with project root set to `three/`:

- Build command: `pnpm build:web`
- Publish/output directory: `dist`
- Clean routes: `/privacy`, `/support`, `/settings`, `/trail`, `/_sitemap`, `/+not-found`

Before putting URLs in App Store Connect or Play Console:

```bash
pnpm build:web
pnpm audit:hosting
pnpm preview:web
pnpm smoke:web-routes
```

Open `http://127.0.0.1:4174/privacy` and `http://127.0.0.1:4174/support` from the preview server. After deployment, open the final public URLs and confirm the same copy renders before replacing `TBD` above.

## App Store metadata scaffold

`store.config.json` is a local EAS metadata scaffold for App Store Connect. It mirrors the current `docs/STORE_LISTING_DRAFT.md`, uses category `Games / Puzzle` with secondary `Education`, and keeps release mode manual for v1.

Do not push metadata until `store.config.json` contains the verified public `/support` and `/privacy` URLs. `pnpm audit:store-metadata` checks that the scaffold matches the listing and release guards. `pnpm audit:store-readiness` blocks on missing public URLs. `pnpm eas:metadata:push` is guarded by `APP_STORE_CONNECT_READY=1`.

When the App Store Connect app record and public URLs exist:

```bash
pnpm eas:metadata:lint
pnpm eas:metadata:push
```

Design quality gate: use `docs/DESIGN_SYSTEM.md` as the taste baseline for screenshots and store assets. The app should read as a focused daily thinking ritual with the three-idea fork motif, not as a generic card stack or AI-generated productivity template.

User-perception gate: use `docs/USER_PERCEPTION_STRESS_TEST.md` before each learning build. A green build is not enough if first-impression reviewers describe the app as generic, confusing, homework-like, or untrustworthy with written answers.

Journey coverage gate: `test/journey.test.ts` exercises first-session completion, weak duplicate input, interruption/resume, same-day practice replay, draft deletion, and full local reset. `pnpm audit:journey-coverage` protects that test surface from being removed while the app is preparing for beta.

The web export now includes store-support routes:

- `/support`: internal testing help, feedback guidance, reset/export notes, and a link to privacy.
- `/privacy`: local-first privacy summary, analytics categories, version 1 exclusions, and user controls.

## Analytics and data safety position

Version 1 now collects limited analytics when configured with a PostHog project key and when the user has not disabled Usage analytics in Settings.

The detailed App Store App Privacy and Google Play Data Safety working answers live in `docs/STORE_PRIVACY_DECLARATIONS.md`. Run `pnpm audit:store-privacy` before completing either store form.

- No account.
- No backend.
- No AI calls.
- No ads.
- No push-token registration.
- No third-party analytics SDK; the app uses a small first-party allowlisted event client.
- User-written answers remain in local device storage and are not included in analytics payloads.
- Export happens only through the user-initiated share sheet.
- Delete data is available in Settings.

Collected analytics categories for store disclosure:

- Identifiers: a random app install ID, used for analytics only and not linked to identity.
- Usage data: app opens, screen views, challenge/stage IDs, nudge counts, selected reason ID, adaptation action, completion duration, setting toggles, reminder permission result, feedback prompt start, and export start.
- Diagnostics for product iteration: whether the app was backgrounded while a draft existed, the active draft stage/mode/challenge ID, response count, and local data deletion event.

Not collected:

- Idea text.
- Final idea text.
- Reflection free text, because the product has no reflection free-text field.
- Name, email, contacts, precise location, advertising ID, payment data, health data, or user-generated public content.

Before submission, verify this with a network proxy or device logs across the complete flow. If we add crash reporting, cloud sync, AI, accounts, remote content, or richer analytics, the privacy declarations and policy must change.

## Analytics setup

Create a PostHog project, then add any missing EAS environment variables for preview and production. Client-side Expo public variables are embedded in the app binary, so treat the PostHog project API key as public and rely on server-side PostHog project controls.

Current EAS env status checked on June 24, 2026:

- `EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com` exists in `preview`.
- `EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com` exists in `production`.
- `EXPO_PUBLIC_POSTHOG_API_KEY` exists in `preview` and `production` as a sensitive EAS environment variable.

```bash
eas env:create --name EXPO_PUBLIC_POSTHOG_API_KEY --value phc_your_project_key --environment preview --visibility sensitive
eas env:create --name EXPO_PUBLIC_POSTHOG_API_KEY --value phc_your_project_key --environment production --visibility sensitive
```

Or run the local helper, which prompts for the PostHog Project API key without echoing it and updates both EAS environments:

```bash
scripts/eas-posthog-env.command
```

If the key is rotated later, verify both environments and set the local readiness flag only for the build session that follows:

```bash
eas env:list --environment preview
eas env:list --environment production
EAS_POSTHOG_ENV_READY=1
```

Then verify live capture before the first TestFlight learning build:

```bash
pnpm analytics:posthog-smoke:eas
```

Open the PostHog project and confirm the `posthog_smoke_test` event appears. Only then set `POSTHOG_CAPTURE_VERIFIED=1` for the build session.

Local analytics test:

```bash
EXPO_PUBLIC_POSTHOG_API_KEY=phc_your_project_key \
EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com \
pnpm ios
```

To force analytics off in a build:

```bash
eas env:create --name EXPO_PUBLIC_ANALYTICS_DISABLED --value 1 --environment preview --visibility plaintext
```

## iOS path

1. Confirm final name and bundle ID.
2. Run `pnpm preflight`, `pnpm audit:design`, `pnpm audit:assets`, `pnpm audit:analytics-instrumentation`, `pnpm audit:beta-lifecycle`, `pnpm audit:content-editorial`, `pnpm audit:deployment-guards`, `pnpm audit:navigation`, `pnpm audit:privacy`, `pnpm audit:review-compliance`, `pnpm check`, and `pnpm build:web`.
3. Use Apple Developer Team ID `86Y7PX98AJ`; EAS verified this as `Team Harsh Kumar`, while the previously supplied alternate team ID was not recognized for this Apple account.
4. Confirm `EXPO_PUBLIC_POSTHOG_API_KEY` exists in EAS `preview` and `production`.
5. Confirm the App Store Connect app record exists for bundle ID `com.creativethinking.three`, verify with `pnpm eas:asc:status`, then connect it to EAS with `APP_STORE_CONNECT_READY=1 pnpm eas:asc:connect` or an App Store Connect API key.
6. Confirm `store.config.json` uses the live `/support` and `/privacy` URLs, then run `pnpm eas:metadata:lint`.
7. Run `pnpm ios:external-status` to confirm EAS login, PostHog envs, live public URL copy, and App Store Connect link status.
8. After `POSTHOG_CAPTURE_VERIFIED=1`, run `pnpm eas:build:ios-production` or `scripts/eas-ios-production-build.command`.
9. Let EAS manage signing credentials unless there is an existing Apple certificate policy.
10. Run `pnpm eas:metadata:push`, then `pnpm eas:submit:ios`.
11. In App Store Connect, complete screenshots, age rating, app privacy from `docs/STORE_PRIVACY_DECLARATIONS.md`, review notes, and export compliance.
12. Use TestFlight for internal and external testing.
13. Submit the selected build for App Review.

Interim iOS QA while Apple Developer team access is pending:

```bash
pnpm eas:build:ios-simulator
```

Suggested review note:

> Three Ideas is a daily thinking game. The installed app uses the short in-app brand THREE. It has no account, social feed, ads, AI, or paid content. Written answers remain on the device unless the user chooses Settings > Export data. The app collects limited anonymous usage analytics such as stage transitions, challenge IDs, completion timing, and settings toggles; analytics never include written answer text. Local reminders are optional and scheduled on device.

## Android path

1. Confirm final name and package ID.
2. Run `pnpm preflight`, `pnpm audit:design`, `pnpm audit:assets`, `pnpm audit:analytics-instrumentation`, `pnpm audit:beta-lifecycle`, `pnpm audit:content-editorial`, `pnpm audit:deployment-guards`, `pnpm audit:navigation`, `pnpm audit:privacy`, `pnpm audit:review-compliance`, `pnpm check`, and `pnpm build:web`.
3. Run `pnpm eas:build:production -- --platform android` to produce an AAB.
4. Create the app in Play Console and upload the first AAB manually. API-based EAS Submit works after the first manual upload.
5. Complete store listing, content rating, target audience, data safety from `docs/STORE_PRIVACY_DECLARATIONS.md`, privacy policy URL, and app access declarations.
6. Use internal testing first, then closed testing.
7. If the account is a new personal account, satisfy the 12-tester/14-day closed test requirement before applying for production.
8. Submit production release when testing feedback is addressed.

## Strategic choices to settle

- Final app name and trademark risk: use `Three Ideas` for store listings while keeping `THREE` as the memorable installed/in-app brand.
- Store category: `Games/Puzzle` emphasizes the daily-game loop; `Education` emphasizes learning but may invite stronger efficacy scrutiny.
- Tablet support: disabled for v1 to keep App Store scope iPhone-first; add iPad later after dedicated layout QA and screenshots.
- Pricing: launch free, no account, no subscription for v1.
- Launch scope: TestFlight + Play closed test first, then a small public launch.

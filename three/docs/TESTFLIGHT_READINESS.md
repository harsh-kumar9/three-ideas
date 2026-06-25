# THREE TestFlight readiness

Use this before creating any iOS build meant for product learning. Local green checks prove the app is healthy; this checklist proves the iOS beta path is actually ready.

## Current Status

- Expo project: `@harsh-kumar9/three`
- EAS project ID: `5bcdd7dd-6f86-47e2-8b45-cdc5023f27de`
- iOS bundle identifier: `com.creativethinking.three`
- Apple Developer Team ID: `86Y7PX98AJ`
- App Store Connect link: connected to `Three Ideas` (`6783818943`); verify with `eas integrations:asc:status`.
- Public support URL: `https://three.expo.app/support`
- Public privacy policy URL: `https://three.expo.app/privacy`
- Test channel: TestFlight internal testing first.
- Device scope: iPhone only for v1; `ios.supportsTablet` stays disabled until iPad QA and screenshots are deliberate.

## Local Gate

Run this before spending an EAS build:

```bash
pnpm release:check
pnpm audit:testflight-readiness
```

The normal readiness audit checks the local plan, metadata, signing assumptions, screenshot QA, privacy copy, and helper commands. It may print external-readiness notes without failing. `pnpm ios:external-status` is the networked counterpart: it checks EAS login, EAS env vars, App Store Connect linkage, and the live public support/privacy URL copy used by App Store metadata.

## Strict Gate

Run this immediately before the first TestFlight learning build:

```bash
pnpm ios:external-status
pnpm ios:testflight:check
```

Strict mode fails until all external blockers are resolved:

- `EXPO_PUBLIC_POSTHOG_API_KEY` exists for EAS `preview` and `production`.
- `scripts/eas-posthog-env.command` has been run or equivalent `eas env:create` commands have set the PostHog key.
- `EAS_POSTHOG_ENV_READY=1` is set only after `eas env:list --environment preview` and `eas env:list --environment production` confirm the key exists.
- `pnpm analytics:posthog-smoke:eas` sends `posthog_smoke_test` from the EAS production environment, the event appears in PostHog, and `POSTHOG_CAPTURE_VERIFIED=1` is set for the build session.
- Public `/support` and `/privacy` URLs exist, contain the expected release copy, use `EAS_WEB_DEPLOY_APPROVED=1 pnpm eas:deploy:web` or an equivalent host, and replace placeholders in `store.config.json`.
- App Store Connect app record exists for `com.creativethinking.three`.
- EAS project is connected to App Store Connect with `eas integrations:asc:connect` or an App Store Connect API key.
- Use `pnpm eas:asc:status` to inspect the link and `APP_STORE_CONNECT_READY=1 pnpm eas:asc:connect` after creating the app record.
- `EAS_BUILD_UPLOAD_APPROVED=1` is set only after approving Expo cloud source upload.
- `APP_STORE_CONNECT_READY=1` is set only after the App Store Connect app record and signing access are ready.

## Build Sequence

1. Confirm `pnpm release:check` passes.
2. Confirm `pnpm audit:store-readiness` has no blockers.
3. Confirm `pnpm ios:external-status` has no blockers.
4. Confirm `pnpm ios:testflight:check` passes.
5. Run `pnpm eas:build:ios-production` or `scripts/eas-ios-production-build.command`; both run the strict local TestFlight gate and the live external status check again before starting the cloud build.
6. Submit with `pnpm eas:submit:ios` after the production build succeeds; the command submits the latest successful iOS production build non-interactively to ASC app ID `6783818943`.
7. Run `pnpm generate:ios-evidence` and fill the generated packet in `release-evidence/`.
8. Fill one copy of `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md`.
9. Use `docs/APP_STORE_CONNECT_MANUAL_CHECKLIST.md` while entering App Store Connect fields.
10. In App Store Connect, add TestFlight beta app description, What to Test, feedback prompt, export compliance, App Privacy, age rating, and the internal tester group.
11. Install from TestFlight and complete the checklist in `docs/IOS_INTERNAL_TESTING.md`.
12. Export beta events after the cohort and run `pnpm analyze:beta-events -- path/to/events.ndjson`.

## TestFlight Copy

Use the draft copy in `docs/IOS_INTERNAL_TESTING.md`:

- Beta app description.
- What to test.
- Feedback prompt.

Use `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md` for the build-specific copy, review note, target cohort, product bet, and post-cohort review.

Keep claims modest: THREE is a daily thinking game with no accounts, ads, AI chat, public posting, or cloud sync. Written answers remain local unless the user exports them.

## Screenshot And Trust Gate

Before adding the build to testers:

- Use `docs/STORE_SCREENSHOT_QA.md` for the required iPhone screenshot surfaces and safe sample answer text.
- Do not use screenshots from real testers.
- Confirm privacy/settings screenshots match `docs/PRIVACY_POLICY_DRAFT.md` and `docs/STORE_PRIVACY_DECLARATIONS.md`.
- Confirm no analytics payload contains idea text, final idea text, exported data, names, contacts, or other private content.

## Go/No-Go

Go only when:

- `pnpm ios:testflight:check` passes.
- The selected TestFlight build has passed the internal tester checklist.
- App Store Connect metadata and public support/privacy URLs match the binary.
- The beta learning plan has one primary product question for this build.

No-go when:

- Any written answer text appears in analytics, logs, screenshots, feedback attachments, or support materials.
- Testers cannot explain the loop after one session.
- Two reviewers independently call the build generic, homework-like, visually broken, or untrustworthy.
- Store metadata or App Privacy claims no longer match the binary.

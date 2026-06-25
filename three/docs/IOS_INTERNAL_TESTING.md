# THREE iOS internal testing plan

## Current setup

- Expo account: `@harsh-kumar9`
- EAS project: `@harsh-kumar9/three`
- EAS project ID: `5bcdd7dd-6f86-47e2-8b45-cdc5023f27de`
- iOS bundle identifier: `com.creativethinking.three`
- Apple Developer Team ID verified by EAS/Apple: `86Y7PX98AJ`
- v1 device family: iPhone first; iPad support is disabled until dedicated tablet QA and screenshots are ready.
- Production build profile: `production`
- Simulator QA build profile: `ios-simulator`
- Test channel: TestFlight internal testing first
- Focused readiness gate: `docs/TESTFLIGHT_READINESS.md` and `pnpm ios:testflight:check`

## Current Apple credential status

The first Apple ID credential attempt authenticated before enrollment was visible to EAS, and Apple reported no associated paid Apple Developer Program team:

```text
You have no team associated with your Apple account, cannot proceed.
```

That blocker is now resolved for the Apple ID used by EAS. On June 24, 2026, EAS logged in and verified:

- Apple team: `Team Harsh Kumar (86Y7PX98AJ)`
- Apple provider: `Harsh Kumar (129080460)`
- Bundle identifier registered: `com.creativethinking.three`
- Capability synced: Push Notifications
- Distribution certificate ready in EAS; expires June 24, 2027.
- App Store provisioning profile ready in EAS; Developer Portal ID `5Z4BVQG59Z`, expires June 24, 2027.
- EAS App Store Connect integration checked on June 24, 2026: project is connected to `Three Ideas` (`6783818943`) for `com.creativethinking.three`.

The previously supplied alternate team ID was not recognized by EAS for this Apple account. Continue with Team ID `86Y7PX98AJ` unless Apple Developer Portal shows a different intended team on another account.

If credentials need to be inspected or regenerated later, rerun:

```bash
pnpm exec eas credentials:configure-build --platform ios --profile production
```

For now, local Simulator QA is working through Expo Go. Use the `ios-simulator` EAS profile for a closer native QA build after explicitly approving Expo cloud upload.

Local Xcode status on this Mac:

- Xcode is installed: `26.0.1`.
- iOS Simulator runtime installed: `iOS 26.0.1`.
- Verified simulator target: `iPhone 17`.
- If another runtime is needed later, download it from Xcode's Platforms settings, or run:

```bash
scripts/xcode-download-ios-runtime.command
```

Starting an EAS simulator build uploads the project to Expo cloud build. Use this only after explicitly approving that upload:

```bash
pnpm eas:build:ios-simulator -- --no-wait
```

## Analytics gate

Do not create the first TestFlight build intended for product learning until `pnpm audit:store-readiness` passes and these EAS env vars exist in both `preview` and `production`.

Current EAS env status checked on June 24, 2026:

- `EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com` exists in `preview`.
- `EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com` exists in `production`.
- `EXPO_PUBLIC_POSTHOG_API_KEY` exists in `preview` and `production` as a sensitive EAS environment variable.

```bash
eas env:create --name EXPO_PUBLIC_POSTHOG_API_KEY --value phc_your_project_key --environment preview --visibility sensitive
eas env:create --name EXPO_PUBLIC_POSTHOG_API_KEY --value phc_your_project_key --environment production --visibility sensitive
```

Or use the local helper, which prompts for the key without echoing it and writes both `preview` and `production`:

```bash
scripts/eas-posthog-env.command
```

The app intentionally sends no analytics without a PostHog key. It also exposes a Settings toggle that clears unsent analytics when disabled.

After both EAS environments have the key, run a live capture smoke test before the first TestFlight learning build:

```bash
pnpm analytics:posthog-smoke:eas
```

Confirm `posthog_smoke_test` appears in PostHog, then set `POSTHOG_CAPTURE_VERIFIED=1` only for the build session that follows.

## TestFlight metadata draft

Beta app description:

> Three Ideas is a short daily thinking game: write three possible ideas, choose one, then adapt after a twist. We are testing whether the loop feels clear, lightweight, and worth returning to.

What to test:

> Complete at least one daily challenge. Try pausing mid-challenge and resuming. Review your completed idea in Trail. Toggle reminders and analytics in Settings. Export data only if you are comfortable sharing the local text export with yourself.

Feedback prompt:

> Please note where you felt stuck, where labels were unclear, whether the twist changed your thinking, and whether the app felt respectful of your written answers.

## Internal tester checklist

- Run `pnpm preflight`, `pnpm check`, and `pnpm build:web` before creating the candidate build.
- Install from TestFlight.
- Launch app and verify Today loads.
- Complete onboarding challenge.
- Resume an in-progress draft.
- Complete a normal challenge.
- Review Trail and Trail detail.
- Practice again from Trail detail.
- Toggle Usage analytics off and on.
- Open Privacy details and Support from Settings.
- Share beta feedback from Settings and verify it does not attach local answers.
- Toggle reminders and verify iOS permission behavior.
- Export local data.
- Delete local data.
- Background the app from intro, ideate, adapt, and complete states.
- Confirm no written answer text appears in analytics events, including lifecycle/background and local data deletion events.
- Fill one copy of `docs/BETA_BUILD_REVIEW_TEMPLATE.md` before deciding the next build's product bet.
- Fill one copy of `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md` before adding testers to a build.
- Run `pnpm generate:ios-evidence` and fill the generated packet in `release-evidence/` before adding testers.
- Use `docs/RELEASE_RECOVERY_PLAYBOOK.md` before inviting more testers if privacy, data loss, first-session flow, trust, analytics, or design-perception issues appear.

## App Store Connect checklist

- Confirm EAS iOS signing credentials are still ready for Apple Team `86Y7PX98AJ`.
- Run `pnpm ios:external-status` for a read-only check of EAS login, PostHog env presence, live public support/privacy URL copy, and App Store Connect link status.
- Run `pnpm ios:testflight:check`; strict mode should pass before starting the production iOS EAS build for TestFlight.
- Create the App Store Connect app record using bundle ID `com.creativethinking.three`, check the link with `pnpm eas:asc:status`, then connect it to EAS with `APP_STORE_CONNECT_READY=1 pnpm eas:asc:connect` or an App Store Connect API key.
- Use `docs/APP_STORE_CONNECT_MANUAL_CHECKLIST.md` while entering App Store Connect app information, App Privacy, TestFlight information, review notes, and screenshots.
- Replace placeholder support/privacy URLs with `pnpm store:apply-urls -- --support-url=https://<chosen-host>/support --privacy-url=https://<chosen-host>/privacy`, then run `pnpm eas:metadata:lint`.
- Push App Store metadata with `pnpm eas:metadata:push` after setting `APP_STORE_CONNECT_READY=1`.
- Upload the latest successful production EAS build through `APP_STORE_CONNECT_READY=1 pnpm eas:submit:ios`; the submit profile targets ASC app ID `6783818943` non-interactively.
- Complete TestFlight test information using the draft above.
- Keep the build-specific TestFlight note and internal learning bet in `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md`.
- Add internal testers, up to 100 App Store Connect users with access to the app.
- Add the build to the internal tester group.
- Confirm export compliance: app uses standard HTTPS only and `usesNonExemptEncryption` is set to false in Expo config.
- Complete App Privacy before public submission using the analytics categories in `docs/STORE_RELEASE_PLAN.md`.

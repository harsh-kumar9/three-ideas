# THREE App Store Connect manual checklist

Use this when entering or reviewing fields in App Store Connect for the first TestFlight and App Store submission. This checklist is a map to existing source-of-truth docs; do not invent new claims directly in App Store Connect.

Official references checked on June 24, 2026:

- App information: `https://developer.apple.com/help/app-store-connect/reference/app-information/app-information`
- App privacy: `https://developer.apple.com/help/app-store-connect/manage-app-privacy`
- TestFlight overview: `https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/`
- Screenshot specifications: `https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications`

## Source files

- App Store metadata scaffold: `store.config.json`
- Store listing copy: `docs/STORE_LISTING_DRAFT.md`
- Privacy declarations: `docs/STORE_PRIVACY_DECLARATIONS.md`
- Privacy policy copy: `docs/PRIVACY_POLICY_DRAFT.md`
- Screenshot QA: `docs/STORE_SCREENSHOT_QA.md`
- TestFlight build note: `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md`
- iOS evidence packet: `pnpm generate:ios-evidence`

## App record

- Platform: `iOS`
- Name: `Three Ideas`
- Installed app display name: `THREE`
- Bundle ID: `com.creativethinking.three`
- SKU: `three-ios-001` or another stable internal SKU.
- Primary language: English (U.S.).
- Apple Developer Team ID expected by local docs: `86Y7PX98AJ`.
- After creating the record, run `APP_STORE_CONNECT_READY=1 pnpm eas:asc:connect`.

## App information

Use `store.config.json` and `docs/STORE_LISTING_DRAFT.md`.

- Subtitle: `Three ideas. One twist.`
- App Store title: `Three Ideas`; keep the shorter `THREE` only for the installed app and in-app brand surfaces.
- Primary category: Games / Puzzle.
- Secondary category: Education.
- Content rights: no third-party licensed media is included in v1.
- Age rating: complete the App Store Connect questionnaire honestly. v1 has no unrestricted web, user-to-user sharing, gambling, medical advice, ads, AI chat, or commerce.
- App Store release mode: manual release for v1.

## Version information

Use `docs/STORE_LISTING_DRAFT.md`.

- Promotional text: use the App Store promotional text from the listing draft.
- Description: use the App Store description from the listing draft.
- Keywords: use only the approved keyword list in the listing draft.
- Support URL: use the verified public `/support` URL after `pnpm store:apply-urls`.
- Privacy policy URL: use the verified public `/privacy` URL after `pnpm store:apply-urls`.
- Marketing URL: leave blank for v1 unless a real public site beyond `/support` and `/privacy` exists.
- Release notes for the first TestFlight/internal build: `Initial internal testing build for TestFlight.`

## Screenshots

Use `docs/STORE_SCREENSHOT_QA.md`.

- Upload iPhone screenshots only for v1 because `ios.supportsTablet` is disabled.
- Use actual app UI, not mockups or marketing slides.
- Do not use screenshots from real testers.
- Use only the safe sample answer text from the screenshot QA doc.
- Include Settings privacy controls in the screenshot set.
- Re-check Apple screenshot specifications before final App Review submission.

## App privacy

Use `docs/STORE_PRIVACY_DECLARATIONS.md`.

- Data linked to the user: `No`.
- Data used for tracking: `No`.
- Contact Info, Location, Contacts, User Content, Purchases, Financial Info, Health, Browsing History, Search History, Sensitive Info: not collected.
- Identifiers: random install ID, not linked to identity, used for analytics/product improvement.
- Usage Data: product interaction analytics, not linked to identity, used for analytics/product improvement.
- Diagnostics: not collected for crash/performance diagnostics in v1.
- Do not mark User Content for written answers; written answers stay local unless the user exports them.
- Update declarations before adding accounts, cloud sync, crash reporting, AI, ads, remote config, third-party analytics SDKs, or upload of written answers.

## TestFlight information

Use `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md`.

- Beta app description: use the tester-facing beta app description.
- What to test: use the tester-facing what-to-test text.
- Feedback prompt: use the tester-facing feedback prompt.
- Internal group: start with internal testers only.
- Do not add testers until `pnpm ios:testflight:check` and `pnpm ios:external-status` have no blockers.
- Do not ask testers to include private written answers in TestFlight feedback.

## Review information

Use `docs/STORE_LISTING_DRAFT.md` and `docs/TESTFLIGHT_BUILD_NOTE_TEMPLATE.md`.

- Sign-in required: no.
- Demo account: not applicable.
- Notes: use the App Review note from the build note template.
- Export compliance: app uses standard HTTPS only and `ios.config.usesNonExemptEncryption=false` in Expo config.
- App access: no account, subscription, purchase, geofence, physical product, or restricted login is needed.

## Final pre-submission commands

Run from `three/`:

```bash
pnpm release:check
pnpm audit:store-readiness
pnpm analytics:posthog-smoke:eas
pnpm ios:external-status
pnpm ios:testflight:check
pnpm generate:ios-evidence
pnpm eas:metadata:lint
```

Do not push metadata, submit, or add testers when any of these commands report blockers.

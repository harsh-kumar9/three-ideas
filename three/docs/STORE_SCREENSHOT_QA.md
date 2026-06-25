# THREE store screenshot QA

Use this before uploading App Store screenshots, Google Play screenshots, or the Play feature graphic. Screenshots are product evidence, not decoration: they must show the actual app UI, communicate the loop quickly, and avoid exposing real tester answers.

Official references checked on June 24, 2026:

- Apple App Store Connect screenshot specifications: `https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications`
- Google Play preview assets: `https://support.google.com/googleplay/android-developer/answer/9866151`

Verify both official pages again before final upload. Store requirements can change.

## Required capture set

Capture the actual app, not marketing slides, mockups, split layouts, generic gradients, or device-frame compositions.

1. Today: brand mark, daily challenge, primary action.
2. Three idea entry: three editable ideas and the guidance surface.
3. Pick one: one selected idea and reason choices.
4. Twist/adaptation: twist surface and the adaptation choices.
5. Complete or Trail replay: saved idea feels worth keeping.
6. Settings privacy controls: Usage analytics, export, privacy details, support, delete local data.

Optional but useful for TestFlight notes:

- Privacy route.
- Support route.
- Off-trail/not-found state.

## Safe screenshot content

Do not use screenshots from real testers. Seed or type only these safe examples:

- Idea 1: `Covered market walk`
- Idea 2: `Library map game`
- Idea 3: `Snack tasting`
- Final idea: `Library map game, then a short snack tasting`
- Reflection: use an existing one-tap option; do not invent private text.

Avoid names, faces, addresses, locations, contacts, personal plans, medical/financial details, private photos, exported data, analytics identifiers, or notification previews.

## App Store iPhone notes

THREE v1 is iPhone-first and `ios.supportsTablet` is disabled.

- Capture portrait iPhone screenshots.
- Prefer a 6.9-inch iPhone screenshot set when available. Accepted portrait sizes listed by Apple include `1260 x 2736`, `1290 x 2796`, and `1320 x 2868`.
- A 6.5-inch iPhone screenshot set is required only if 6.9-inch screenshots are not provided. Accepted portrait sizes listed by Apple include `1242 x 2688` and `1284 x 2778`.
- Do not prepare iPad screenshots for v1. If tablet support is enabled later, update this doc, add tablet QA, and capture the required iPad screenshot set.

## Google Play notes

- Provide phone screenshots as JPEG or 24-bit PNG with no alpha.
- Provide at least two screenshots, but use the six-surface set above for v1.
- Keep screenshots between the current Google minimum and maximum dimensions, and do not let the long side exceed twice the short side.
- For eligibility in larger Play placements, use at least four portrait screenshots at 9:16 with minimum `1080 x 1920` resolution. Because THREE is positioned as a game-like daily challenge, keep at least three portrait screenshots in the uploaded set.
- Screenshots must demonstrate the actual in-app experience. Taglines are optional and should not take up more than 20% of an image; v1 should avoid taglines unless a store reviewer asks for more context.
- Do not include Google Play ranking, awards, price, sale language, testimonials, or performance claims.
- Provide a feature graphic before publishing the Play listing: `1024 x 500`, JPEG or 24-bit PNG, no alpha. It should extend the app icon and in-app style without duplicating the app icon as the main artwork.

## Visual QA checklist

For every image:

- Actual app UI is the first signal.
- The screenshot reads as THREE: warm canvas, ink, green action, red twist, and the three-idea fork motif.
- No real tester answer text appears.
- No answer text is clipped, overlapped, or awkwardly wrapped.
- The primary action is visible or the state is self-explanatory.
- The status bar, safe area, keyboard, and bottom controls do not cover key content.
- No debug/dev UI, simulator chrome, browser chrome, cursor, or build logs are visible.
- No generic LLM-style marketing copy, gradient blobs, stock imagery, bento fillers, awards, testimonials, or fake metrics.
- Privacy/settings screenshots match the current privacy policy and store declarations.

## Capture workflow

1. Run `pnpm release:check`.
2. Install the candidate TestFlight, Play internal, or simulator build.
3. Reset local data from Settings.
4. Complete the first challenge using only the safe screenshot content above.
5. Capture the six required surfaces.
6. Recheck screenshots against this document and `docs/DESIGN_SYSTEM.md`.
7. Save only final approved screenshots in the store-console upload flow or a private release asset folder. Do not commit screenshots containing tester content.

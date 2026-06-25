# THREE user perception stress test

Use this before every TestFlight or Play internal build that is meant to teach us about product interest. The goal is to catch generic design, unclear loops, privacy doubt, and weak repeat intent before a wider cohort sees the app.

## First impression read

Run this on an iPhone-sized viewport or device before explaining the product:

- Does the first screen communicate `three ideas -> one choice -> one twist` without extra instruction?
- Does the three-idea fork mark feel like a product signature rather than decoration?
- Does the screen look authored and specific, not like a generic productivity template?
- Is there one obvious next action?
- Does any card, label, icon, or empty state feel like filler?

Fail the build for perception if two reviewers independently describe the app as generic, template-like, AI-generated, clinical, or homework-like.

## Visual QA matrix

Capture or inspect these surfaces on an iPhone-sized device before TestFlight:

- Today: brand mark, daily challenge, streak, primary action.
- Three idea entry: three idea input surfaces, guidance, nudge behavior.
- Pick one: selected idea, reason choices, primary action.
- Twist/adaptation: twist surface must feel distinct from normal panels.
- Complete/Trail replay: saved idea should feel worth keeping.
- Settings: privacy, analytics, export, delete, feedback, reminders.
- Support and Privacy: public-store copy must feel plain and trustworthy.

For each surface, check:

- No overlap, clipping, or awkward wrapping.
- Minimum 44px tap targets.
- Clear selected/disabled/loading states.
- No negative letter spacing or oversized hero type inside compact controls.
- Palette remains mixed: warm canvas, ink, green action, red twist, success green.
- No decorative gradient blobs, generic icon rows, or nested cards.

## Friction drills

The automated counterpart is `test/journey.test.ts`; run `pnpm audit:journey-coverage` and `pnpm test` before doing the manual drills below.

Ask at least one tester or reviewer to do each drill without coaching:

- Start a challenge, write one idea, background the app, then resume.
- Write three weak ideas, use a nudge, then continue.
- Choose a path and explain why the chosen label made sense.
- Reveal the twist and say whether it changed the decision or felt decorative.
- Finish, open Trail, and decide whether the saved idea is worth reviewing.
- Open Settings and explain what data leaves the device.
- Turn Usage analytics off, export data, and delete local data.
- Enable reminders, deny permission if prompted, and recover.

## Interest signals

Use analytics and quotes together. Do not promote to a wider beta from analytics alone.

- First-session completion above 70%.
- Median first completion time under 5 minutes.
- Fewer than 25% of starters drop before `choose`.
- Fewer than 30% background during `ideate` before `choose`.
- Fewer than 20% need a nudge before three ideas.
- Testers can explain the loop in their own words.
- At least three testers say what would make them do one tomorrow.
- No tester believes answers are sent to AI, published, sold, or used for ads.

## Decision notes

Record every beta decision in `docs/BETA_BUILD_REVIEW_TEMPLATE.md`:

- What felt generic or specific?
- Which surface caused hesitation?
- Which quote changed the next build plan?
- Which metric supported or contradicted that quote?
- What is the one product bet for the next build?
- What tempting change is explicitly rejected for v1?

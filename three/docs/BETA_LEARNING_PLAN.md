# THREE beta learning plan

This plan turns TestFlight/internal testing into a product-learning loop, not just a crash hunt.

## Core questions

1. Do people understand the loop without explanation: three ideas, one choice, one twist?
2. Does the twist feel valuable rather than arbitrary?
3. Is the session short enough to repeat daily?
4. Do people trust the app with written answers?
5. Does Trail make the completed work feel worth keeping?

## Instrumented signals

Current analytics intentionally exclude written answer text. Use these signals for iteration:

- Activation: `challenge_start` followed by `CONTINUE_IDEAS`/stage transition into `choose`.
- Completion: `challenge_completed`, `durationMs`, `reflectionSelected`, `adaptationAction`.
- Friction: stage transitions where users repeatedly leave before `challenge_completed`.
- Drop-off context: `app_backgrounded` with active draft stage/mode/challenge ID, never written answers.
- Recovery: `draft_resume` after interruption and `draft_reset` when someone clears the same scenario once, reported as aggregate starter rates.
- Help needed: `nudge_viewed` and `nudgeCount`.
- Habit intent: reminder setting enabled, current streak, and next-day app opens after completion. The runtime sends `app_open` on first load and on meaningful foreground returns so this survives normal iOS app suspension.
- Trust/control: analytics toggled off, `feedback_started`, data export started, `local_data_deleted`.

The complete event and property contract lives in `docs/ANALYTICS_SCHEMA.md`.

Run the perception protocol in `docs/USER_PERCEPTION_STRESS_TEST.md` before interpreting a beta build as product-ready. It pairs the funnel metrics below with first-impression, visual QA, friction, privacy-trust, and repeat-intent checks.

After a TestFlight or Play internal cohort has used a build, export PostHog events as JSON or NDJSON and run:

```bash
pnpm analyze:beta-events -- path/to/events.ndjson
```

Before inviting testers to the first PostHog-backed TestFlight build, run:

```bash
pnpm analytics:posthog-smoke:eas
```

Confirm `posthog_smoke_test` appears in PostHog, then set `POSTHOG_CAPTURE_VERIFIED=1` only for the build session that follows. This proves the project key and capture host work before any product-learning cohort starts.

Use `--strict` when threshold misses should return a non-zero exit code in a review workflow:

```bash
pnpm analyze:beta-events -- path/to/events.ndjson --strict
```

The analyzer reports aggregate install-level signals only: first-session completion, start-to-choose conversion, top drop-off stage, median first completion time, draft-resume rate, draft-reset rate, nudge-before-choose rate, ideate-background rate, next-day open after completion, feedback starts, Trail review, reminder opt-in, analytics opt-out, export/delete actions, and suspicious analytics property keys. The next-day return signal is based on UTC event dates, so use it directionally with tester notes. It does not print distinct IDs or written answers.

## Product-interest guardrail

Run `pnpm audit:content-editorial` before every beta build. The audit is deliberately about user perception, not only schema correctness: it checks challenge breadth, difficulty pacing, adjacent repetition, prompt-verb variety, placeholder copy, and generic product-language patterns.

Treat failures as release blockers. A technically valid challenge can still feel flat, repetitive, or machine-written; beta testers should encounter a season that feels authored from the first session.

## Qualitative test prompts

Ask testers after their first session:

- What did you think the app was asking you to do?
- Where did you hesitate?
- Did the twist change your decision, or did it feel decorative?
- Did you feel comfortable writing real answers?
- Would you do one tomorrow? Why or why not?

The Settings screen includes a beta feedback share prompt with these questions. It does not attach saved answers or the local data export.

Ask testers after three sessions:

- Which challenge felt most worth saving?
- Which label or button felt least clear?
- Did Trail make you want to review anything?
- Did reminders feel helpful, ignorable, or annoying?
- What would make this feel less like homework?

## Beta cohorts

- Fresh users: no context beyond the TestFlight description.
- High-intent users: people already interested in creativity, writing, design, or decision-making.
- Skeptical users: people who avoid journaling or productivity apps.
- Accessibility pass: at least one tester using larger text or VoiceOver if available.

## Test matrix

- First launch: Today loads, onboarding challenge starts, no explanation needed.
- Interruptions: leave mid-idea, mid-choice, and mid-adaptation; resume from Today.
- Completion: finish challenge, review Trail, practice again.
- Privacy controls: turn analytics off, export data, delete data.
- Reminder controls: enable, deny permission, adjust time, disable.
- Edge states: complete today, missed day, long streak, all 42 challenges complete.

## Iteration thresholds

Investigate immediately if:

- More than 25% of testers start but do not reach `choose`.
- More than 30% of sessions background during `ideate` before reaching `choose`.
- Median first completion time is above 5 minutes.
- More than 20% of completed sessions use a nudge before writing the first three ideas.
- Testers describe the twist as random, punishing, or irrelevant.
- Any tester believes written answers are sent to AI or published.

Promote to a wider beta only when:

- First-session completion is consistently above 70%.
- Testers can explain the loop in their own words.
- No written-answer text appears in analytics verification.
- The app survives the internal checklist in `docs/IOS_INTERNAL_TESTING.md`.

## Weekly beta rhythm

1. Ship one TestFlight build with a clear build note.
2. Recruit 5-10 testers for the build.
3. Review funnel events and qualitative notes together.
4. Choose one primary product bet for the next build.
5. Keep a small changelog: what changed, what metric or quote motivated it, and what result would count as improvement.

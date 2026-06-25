# THREE beta feedback guide

Use this guide when reading tester notes from TestFlight, Play internal testing, or direct conversations. The goal is to separate product insight from general preference.

## What To Capture

- Tester type: fresh, high-intent, skeptical, accessibility, or known collaborator.
- Session count: first session, second/third session, or returning after a gap.
- Outcome: completed, abandoned, exported data, deleted data, turned analytics off, enabled reminder, or shared feedback.
- Exact quote: keep the tester's wording for confusion, trust, delight, or reluctance.
- Matching telemetry: stage reached, completion duration, nudge count, background stage, reminder setting, and Trail review.
- `pnpm analyze:beta-events` signal: threshold flag or aggregate metric that supports or contradicts the quote.
- Product bet: the one change this note argues for, if any.

## Signal Buckets

- Clarity: they can or cannot explain three ideas, one choice, one twist.
- Momentum: they know the next action without reading instructions twice.
- Trust: they understand local answers stay local unless exported.
- Value: they feel the twist changed the choice or revealed a better path.
- Habit: they can imagine returning tomorrow without the app feeling like homework.
- Memory: Trail makes the completed idea feel worth keeping.
- Accessibility: text size, VoiceOver, touch targets, contrast, motion, and interruption recovery hold up.

## Triage Rules

- Fix immediately: tester thinks answers are sent to AI, published, or used for ads.
- Fix immediately: first-session flow blocks completion or loses a draft.
- Investigate this build: repeated backgrounding from the same stage, repeated nudge use before any idea is written, or repeated confusion about "twist".
- Batch later: copy preferences, challenge taste, or feature ideas that do not affect first-session completion or trust.
- Decline for v1: accounts, cloud sync, AI-generated coaching, public sharing, leaderboards, or claims about improving intelligence.

## Weekly Review Template

```text
Build:
Testers:
Completion:
Median first completion time:
Top drop-off stage:
Most common quote:
Trust issues:
Design issues:
One product bet for next build:
Evidence that would prove it worked:
```

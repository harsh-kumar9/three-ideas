# THREE beta build review

Use one copy of this template for each TestFlight or Play internal build. Keep the review short enough to finish in one meeting, but specific enough that the next build has one clear product bet.

## Build

- Build number:
- Platform:
- Date reviewed:
- Release note:
- Main change in this build:
- Quality gates run:
  - `pnpm release:check`
  - `pnpm audit:store-readiness`

## Tester Mix

- Fresh users:
- High-intent users:
- Skeptical users:
- Accessibility pass:
- Total testers who launched:
- Total testers who completed at least one challenge:

## Analytics Health

Confirm before interpreting product behavior:

- `pnpm analyze:beta-events -- path/to/events.ndjson` output is attached or summarized.
- `app_open` is present for the build.
- `challenge_start` is present.
- `stage_transition` is present.
- `challenge_completed` is present for completed sessions.
- `feedback_started` is present when testers use the Settings feedback action.
- No event contains written idea text, final idea text, prompt text, names, emails, contacts, or exported data.
- Analyzer privacy scan has no forbidden property keys.

## Funnel Signals

- First-session completion rate:
- Start to choose conversion:
- Top drop-off stage:
- Median first completion time:
- Sessions using a nudge before three ideas:
- Draft resume rate:
- Next-day open after completion:
- Trail review rate:
- Reminder enabled rate:
- Analytics disabled rate:
- Data export/delete actions:
- Analyzer threshold flags:

Compare against `docs/BETA_LEARNING_PLAN.md` thresholds:

- Investigate if more than 25% start but do not reach choose.
- Investigate if more than 30% background during ideate before choose.
- Investigate if median first completion time is above 5 minutes.
- Investigate if more than 20% use a nudge before writing the first three ideas.

## Qualitative Signals

- Strongest clarity quote:
- Strongest trust quote:
- Strongest value quote:
- Strongest reluctance quote:
- Label, copy, or control confusion:
- Design perception notes:
- Challenge that felt most worth saving:
- Challenge that felt least engaging:

## Risk Review

- Any tester believed answers were sent to AI, published, or used for ads:
- Any draft was lost:
- Any screen clipped, wrapped awkwardly, or felt visually generic:
- Any reminder permission confusion:
- Any accessibility issue:
- Any App Store/TestFlight metadata mismatch:
- Recovery event opened from `docs/RELEASE_RECOVERY_PLAYBOOK.md`:

## Decision

- Ship wider, iterate and keep cohort size, or stop and fix:
- One product bet for the next build:
- Evidence behind the bet:
- Expected metric or quote movement:
- Changes explicitly rejected for v1:
- Owner:
- Target next build date:

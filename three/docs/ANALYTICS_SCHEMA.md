# THREE analytics schema

This schema documents the v1 product-learning events. Analytics are for understanding clarity, friction, trust, and repeat interest during TestFlight and Play internal testing.

Analytics must never include written idea text, final idea text, prompt text, exported data, names, emails, contacts, precise location, advertising IDs, payment data, health data, or public user-generated content.

Setup verification may send one `posthog_smoke_test` event from `pnpm analytics:posthog-smoke:eas` or the lower-level local `pnpm analytics:posthog-smoke` command. That event is not emitted by the app runtime and must not be interpreted as product behavior.

## Shared Properties

Every event is sanitized before it is queued. The analytics client may include:

- `appVersion`
- `platform`
- `schemaVersion`
- `currentStreak`
- `totalCanonicalCompletions`

Allowed event properties:

- `screen`
- `challengeId`
- `challengeSequence`
- `mode`
- `appState`
- `hasActiveDraft`
- `activeDraftStage`
- `activeDraftMode`
- `resetUsed`
- `responseCount`
- `fromStage`
- `toStage`
- `nudgeId`
- `nudgeCount`
- `selectedIdeaIndex`
- `selectedIdeaSource`
- `reasonId`
- `adaptationAction`
- `reflectionSelected`
- `reflectionId`
- `durationMs`
- `currentStreak`
- `totalCanonicalCompletions`
- `setting`
- `enabled`
- `permissionGranted`
- `source`

## Events

### app_open

Purpose: return and habit signal.

Used for: app-open counts, return behavior after completion, and analytics health checks. The app sends this on the first loaded app session and on later foreground returns after a meaningful interval or later UTC day, so beta analysis can estimate return interest without tracking written answers.

### app_backgrounded

Purpose: drop-off context.

Used for: identifying whether users leave during intro, ideate, choose, twist, adapt, reflect, or after completion. Includes active draft stage/mode/challenge ID only, never written answers.

### screen_view

Purpose: navigation and feature visibility.

Used for: confirming Today, Play, Trail, Trail detail, Settings, Privacy, and Support are reached during beta.

### challenge_start

Purpose: activation.

Used for: first-session activation, practice usage, and source attribution from Today, Trail detail, developer browsing, or auto-start.

### draft_resume

Purpose: interruption recovery.

Used for: whether users return to an unfinished path and from which stage.

### draft_reset

Purpose: recovery from early uncertainty.

Used for: whether testers need to clear an unfinished attempt and restart the same scenario. Includes challenge ID, sequence, mode, source, prior stage, and whether the one reset had already been consumed. It never includes written answers.

### nudge_viewed

Purpose: help needed.

Used for: whether a prompt is too hard, especially before users write three ideas.

### stage_transition

Purpose: funnel progression.

Used for: stage-to-stage conversion through ideate, choose, twist, adapt, reflect, and complete.

### choice_locked

Purpose: decision commitment.

Used for: whether people select a path and reason before seeing the twist. Includes whether the locked path came from the user-authored list or an offline AI spark, but never includes written idea text.

### twist_revealed

Purpose: twist engagement.

Used for: whether people reach the core surprise moment.

### adaptation_selected

Purpose: adaptation behavior.

Used for: whether testers keep, change, combine, or create a new idea.

### challenge_completed

Purpose: completion and perceived momentum.

Used for: completion rate, completion duration, nudge count, reflection selection, and adaptation action.

### settings_changed

Purpose: trust and preference.

Used for: analytics, reminders, haptics, reduced motion, and developer-mode toggles.

### reminder_permission_result

Purpose: habit intent and platform friction.

Used for: local reminder opt-in outcome.

### feedback_started

Purpose: qualitative learning.

Used for: whether testers start the privacy-safe beta feedback share flow.

### data_export_started

Purpose: trust and control.

Used for: whether users intentionally start the local data export flow.

### local_data_deleted

Purpose: trust/control and churn signal.

Used for: whether users delete local data. Includes counts and streak context only, never written answers.

## Change Control

Before adding or changing analytics:

1. Add or update the event in `src/analytics/events.ts`.
2. Update this schema.
3. Update `docs/BETA_LEARNING_PLAN.md` if the event changes product-learning interpretation.
4. Update `docs/STORE_RELEASE_PLAN.md` and `docs/PRIVACY_POLICY_DRAFT.md` if disclosure categories change.
5. Add or update tests when privacy, queueing, or event interpretation changes.

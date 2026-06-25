# THREE TestFlight build note template

Use one copy for each TestFlight build before adding testers. Keep the tester-facing text short and concrete; keep analysis and hypotheses in the internal section.

## Build identity

- Build number:
- App version:
- EAS build URL:
- TestFlight build processing date:
- Primary product bet:
- Target cohort:
- Maximum testers for this build:
- Owner:

## Tester-facing beta app description

Three Ideas is a short daily thinking game: write three possible ideas, choose one, then adapt after a twist. We are testing whether the loop feels clear, lightweight, and worth returning to.

## Tester-facing what to test

Complete at least one daily challenge. Try pausing mid-challenge and resuming. Review your completed idea in Trail. Toggle reminders and analytics in Settings. Export data only if you are comfortable sharing the local text export with yourself.

## Tester-facing feedback prompt

Please note where you felt stuck, where labels were unclear, whether the twist changed your thinking, and whether the app felt respectful of your written answers.

Do not include private written answers in TestFlight feedback unless you intentionally want to share them.

## App Review note

Three Ideas is a daily thinking game. The installed app uses the short in-app brand THREE. It has no account, social feed, ads, AI, or paid content. Written answers remain on the device unless the user chooses Settings > Export data. The app collects limited anonymous usage analytics such as stage transitions, challenge IDs, completion timing, and settings toggles; analytics never include written answer text. Local reminders are optional and scheduled on device.

## Internal learning plan

- Primary product question:
- Expected metric movement:
- Expected quote movement:
- Risk to watch:
- Cohort mix:
  - Fresh users:
  - High-intent users:
  - Skeptical users:
  - Accessibility pass:

## Pre-tester evidence

- `pnpm release:check` result:
- `pnpm analytics:posthog-smoke:eas` result:
- `pnpm ios:external-status` result:
- `pnpm ios:testflight:check` result:
- App Store Connect metadata checked:
- Public `/support` URL checked:
- Public `/privacy` URL checked:
- No written-answer text in analytics verification:
- Internal tester checklist owner:

## Post-cohort review

- `pnpm analyze:beta-events -- path/to/events.ndjson` result:
- First-session completion:
- Start-to-choose conversion:
- Median first completion time:
- Top drop-off stage:
- Nudge-before-choose rate:
- Draft resume rate:
- Next-day open after completion:
- Trust/control signals:
- Strongest clarity quote:
- Strongest trust quote:
- Strongest value quote:
- Strongest reluctance quote:
- Decision: widen, iterate, or stop and fix:
- One product bet for next build:

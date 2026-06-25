# THREE release recovery playbook

Use this when a TestFlight, Play internal, or store-candidate build creates a serious product, privacy, analytics, or review risk. The goal is to protect testers first, preserve useful evidence second, and ship the smallest verified fix third.

## Severity levels

- `P0 Privacy`: written answers, exported data, names, contacts, or other forbidden data appears in analytics, logs, screenshots, feedback, support messages, or a third-party service.
- `P0 Data loss`: a tester loses a draft, completed idea, settings, or local data outside the explicit Delete local data action.
- `P1 First-session break`: Today, challenge start, ideation, choice, twist, completion, Trail, Settings, Privacy, or Support cannot complete on a supported iPhone/Android phone.
- `P1 Trust break`: testers believe answers are sent to AI, published, sold, or used for ads; public support/privacy pages are wrong or unreachable.
- `P2 Learning break`: analytics are missing, duplicated, unsafely shaped, or impossible to interpret for the build.
- `P2 Perception break`: two reviewers independently call the build generic, confusing, homework-like, visually broken, or untrustworthy.

## Stop rules

Pause wider testing and do not invite more testers when any of these are true:

- `P0 Privacy` or `P0 Data loss` is suspected.
- `pnpm audit:store-readiness` fails for anything other than already-acknowledged external setup.
- `pnpm analyze:beta-events -- path/to/events.ndjson` finds forbidden property keys.
- First-session completion is below 70% and the cause is a product bug rather than normal early learning.
- More than 25% of starters do not reach `choose` because of copy, UI, or save/resume confusion.
- More than 30% background during `ideate` before `choose` and tester quotes point to hesitation or trust doubt.
- Store metadata, support URL, privacy URL, or App Privacy/Data Safety claims no longer match the binary.

## Immediate triage

1. Freeze the build: stop new invites, pause external rollout, and avoid metadata pushes until the issue is classified.
2. Preserve evidence: build number, platform, device, OS, reproduction steps, screenshots if safe, event export, `pnpm analyze:beta-events` output, tester quote, and whether written answers were exposed.
3. Reproduce locally or on TestFlight/Play internal with the smallest safe scenario. Do not ask testers to send local data exports unless the user explicitly chooses to share them.
4. Classify severity using the levels above.
5. Choose one action: remove the build from testing, ship a hotfix, update public metadata/URLs, or continue testing with a documented known issue.

## Hotfix gate

Before uploading a replacement build:

```bash
pnpm release:check
pnpm audit:store-readiness
pnpm analyze:beta-events -- path/to/events.ndjson
```

Then manually verify the affected flow:

- First launch and Today.
- Start challenge, ideate, choose, reveal twist, adapt, complete.
- Background/resume at the stage involved in the issue.
- Trail and Trail detail.
- Settings privacy controls, feedback, export, delete.
- Public `/privacy` and `/support` routes if metadata or trust was involved.
- Analytics payload shape if telemetry was involved.

For `P0 Privacy`, also confirm no written answer text appears in queued analytics, PostHog export, support text, feedback prompt, or lifecycle/background events before any tester sees the replacement build.

## TestFlight actions

- Internal testing: remove the affected build from the internal group when a P0/P1 issue is confirmed.
- External testing: stop testing for the affected build, submit the replacement build for beta review if needed, and use concise tester notes that name the fixed area without exposing private tester details.
- Keep App Store Connect release mode manual until one clean review cycle passes.

Suggested TestFlight hotfix note:

> Fixes a beta issue in the daily challenge flow. Please retest Today, one full challenge, Trail, Settings privacy controls, and feedback. Written answers should remain local unless you export them.

## Play internal testing actions

- Halt the internal/closed track rollout for P0/P1 issues.
- Upload a new AAB with an incremented version code.
- Keep the old release notes and new release notes in the beta review record.
- Re-run Data Safety consistency checks if analytics, export, delete, support, or privacy behavior changed.

## Communication

Use plain language. Do not over-explain implementation details or imply the app does more than it does.

- Privacy issue: state whether written answers left the device, where they went, what was removed, and what changed.
- Data loss issue: state what data could be affected, whether recovery is possible, and what testers should avoid until the fix.
- Flow issue: state the affected stage and ask testers to retest that path.
- Analytics issue: state that product metrics for the affected build are not decision-grade.

Do not ask testers to email screenshots or exports containing written answers. If a tester voluntarily shares an export, treat it as sensitive and do not paste it into analytics, issue trackers, or LLM prompts.

## Decision record

Add one short entry to the beta build review after every recovery event:

- Build number:
- Severity:
- What stopped:
- Evidence:
- Root cause:
- Fix or mitigation:
- Commands run:
- Manual flows retested:
- Whether analytics for the build are decision-grade:
- Whether support/privacy/store claims changed:
- Next build product bet:

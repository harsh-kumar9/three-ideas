# THREE store privacy declarations

Use this as the working source for App Store App Privacy and Google Play Data Safety. Keep it synchronized with `docs/ANALYTICS_SCHEMA.md`, `docs/PRIVACY_POLICY_DRAFT.md`, and the current app code before every TestFlight, Play internal, or public submission.

## Current v1 data model

THREE is local-first:

- No account.
- No cloud sync.
- No ads.
- No AI calls.
- No remote push-token registration.
- No third-party analytics SDK.
- Written idea text and final idea text stay on device unless the user exports local data.

When analytics is configured and Usage analytics is enabled, the app sends limited product-learning events through the first-party analytics client to PostHog:

- Random app install ID.
- App version, platform, and analytics schema version.
- App opens and screen views.
- Challenge IDs and sequence numbers.
- Stage transitions and draft/background context.
- Nudge counts.
- Selected choice reason ID.
- Adaptation action.
- Completion duration.
- Reminder permission result.
- Settings toggles.
- Feedback prompt started.
- Data export started.
- Local data deleted event.

Analytics never include written idea text, final idea text, prompt text, exported data, names, emails, contacts, precise location, advertising IDs, payment data, health data, or public user-generated content.

## App Store App Privacy

Recommended App Privacy answers for v1:

- Data linked to the user: `No`.
- Data used for tracking: `No`.
- Contact Info: `Not collected`.
- Health and Fitness: `Not collected`.
- Financial Info: `Not collected`.
- Location: `Not collected`.
- Sensitive Info: `Not collected`.
- Contacts: `Not collected`.
- User Content: `Not collected`.
- Browsing History: `Not collected`.
- Search History: `Not collected`.
- Purchases: `Not collected`.
- Diagnostics: `Not collected` for crash/performance diagnostics in v1.
- Identifiers: collected, not linked to identity, used for Analytics and Product Personalization/Product Improvement only if Apple requires a product-improvement purpose selection. Use the random app install ID as the basis.
- Usage Data: collected, not linked to identity, used for Analytics and Product Improvement. Use Product Interaction for app opens, screen views, challenge flow events, settings toggles, feedback started, export started, and local data deletion event.

Do not mark tracking. The app does not share data with advertising networks, data brokers, or cross-app tracking services.

Do not mark User Content for normal analytics. Written answers are stored locally and are not transmitted by analytics. If a future version uploads, syncs, classifies, or analyzes written answers, this declaration must change before release.

## Google Play Data Safety

Recommended Play Data Safety answers for v1:

- Data collected: `Yes`, only when Usage analytics is enabled and analytics env is configured.
- Data shared: `Yes` if Google treats PostHog as a third-party service provider receiving analytics data; otherwise disclose PostHog in the privacy policy and Data Safety service-provider explanation.
- Data encrypted in transit: `Yes`, analytics is sent over HTTPS.
- Users can request data deletion: `No` for previously sent analytics unless a deletion workflow is added. Users can disable future analytics and delete local app data from Settings.
- Data is optional: `Yes` for analytics because users can disable Usage analytics in Settings.

Data types:

- Device or other IDs: random app install ID, used for Analytics.
- App activity: app interactions, in-app navigation, and other user actions such as challenge stage transitions, settings toggles, feedback started, export started, and local data deletion event; used for Analytics and Product Improvement.
- App info and performance: app version, platform, analytics schema version; used for Analytics and Product Improvement.

Not collected:

- Name.
- Email address.
- Phone number.
- Physical address.
- Contacts.
- Precise or approximate location.
- Photos or videos.
- Audio files.
- Files and documents.
- Calendar.
- Health and fitness.
- Financial info.
- Messages.
- Search history.
- Web browsing history.
- Advertising ID.
- Written idea text.
- Final idea text.
- Exported local data.

## Review Guardrails

Before submission:

- Verify `pnpm audit:privacy`, `pnpm audit:analytics-schema`, `pnpm audit:analytics-instrumentation`, and `pnpm audit:store-privacy` pass.
- Verify `docs/PRIVACY_POLICY_DRAFT.md` has final publisher, contact, and effective date.
- Verify public `/privacy` and `/support` URLs are live.
- Verify analytics events from a test build do not contain written answer text.
- Update these declarations before adding crash reporting, cloud sync, remote config, accounts, AI, ads, a third-party analytics SDK, or any upload of written answers.

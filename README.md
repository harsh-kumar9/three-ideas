# Three Ideas

This repository contains `THREE`, a cross-platform Expo app for iOS, Android, and web. The store-facing app name is `Three Ideas`; the in-app brand stays short and memorable as `THREE`.

## Repository Layout

- `three/`: Expo app source, tests, content, release docs, and store metadata.
- `.github/workflows/three-ci.yml`: CI release-candidate gate for pull requests and pushes.

Generated files, local credentials, handoff material, build outputs, and release evidence are intentionally ignored.

## Local Development

```bash
cd three
pnpm install
pnpm start
```

Use Node `20.19.4` or newer and pnpm `11.7.0`.

## Quality Gates

Run the full local release gate before building or submitting:

```bash
cd three
pnpm release:check
```

For iOS/TestFlight readiness:

```bash
cd three
pnpm ios:testflight:check
pnpm ios:external-status
```

The project uses explicit guard flags before cloud upload, web deploy, App Store Connect submission, or metadata push. See `three/README.md` and `three/docs/TESTFLIGHT_READINESS.md`.

## Deployment

- Public support/privacy web routes are deployed with EAS Deploy.
- iOS builds are produced through EAS Build and submitted to App Store Connect with EAS Submit.
- Android/Play internal testing is planned after the iOS loop is stable.

## Privacy Posture

Written answers stay local unless the user exports them. Analytics events intentionally exclude written idea text and final idea text. Real environment files and service credentials should never be committed.

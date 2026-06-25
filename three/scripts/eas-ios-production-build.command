#!/bin/zsh
set -euo pipefail

cd "/Users/harsh/Documents/App dev for creative thinking/three"
export EXPO_NO_TELEMETRY=1
export PATH="/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Preparing THREE production iOS build for TestFlight..."
echo "This should be run only after:"
echo "  1. EAS iOS credentials are configured."
echo "  2. PostHog analytics env vars are configured for production."
echo "  3. Public support/privacy URLs and App Store Connect are ready."
echo "  4. EAS_BUILD_UPLOAD_APPROVED=1 is set for this Terminal session."
echo

pnpm ios:testflight:check
pnpm ios:external-status
node scripts/guard-eas-command.mjs build
pnpm exec expo config --type public
pnpm exec eas env:list --environment production
pnpm exec eas build --platform ios --profile production

echo
echo "EAS iOS production build command finished. You can close this window."
read -r "?Press Return to close..."

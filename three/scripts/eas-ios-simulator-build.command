#!/bin/zsh
set -euo pipefail

cd "/Users/harsh/Documents/App dev for creative thinking/three"
export EXPO_NO_TELEMETRY=1
export PATH="/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Preparing THREE iOS Simulator build..."
echo "This build is for Mac Simulator QA while Apple Developer Program access is pending."
echo "EAS_BUILD_UPLOAD_APPROVED=1 is required because EAS cloud builds upload project source to Expo."
echo

node scripts/guard-eas-command.mjs build
pnpm check
pnpm exec eas build --platform ios --profile ios-simulator

echo
echo "EAS iOS Simulator build command finished. You can close this window."
read -r "?Press Return to close..."

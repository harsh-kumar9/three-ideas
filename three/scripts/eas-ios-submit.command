#!/bin/zsh
set -euo pipefail

cd "/Users/harsh/Documents/App dev for creative thinking/three"
export EXPO_NO_TELEMETRY=1
export PATH="/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Submitting the latest THREE iOS production build to App Store Connect..."
echo "Use this after the EAS production iOS build succeeds."
echo "APP_STORE_CONNECT_READY=1 is required before submission."
echo

node scripts/guard-eas-command.mjs submit:ios
pnpm exec eas submit --platform ios --profile production --latest --non-interactive

echo
echo "EAS iOS submit command finished. You can close this window."
read -r "?Press Return to close..."

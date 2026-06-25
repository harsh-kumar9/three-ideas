#!/bin/zsh
set -euo pipefail

cd "/Users/harsh/Documents/App dev for creative thinking/three"
export EXPO_NO_TELEMETRY=1
export PATH="/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Starting EAS iOS credential setup for THREE..."
echo "Configuring the production profile for TestFlight/App Store builds."
echo "Expected Apple Developer Team ID: 86Y7PX98AJ"
echo "Enter Apple credentials directly in this Terminal window when prompted."
echo
pnpm exec eas credentials:configure-build --platform ios --profile production

echo
echo "EAS iOS credentials command finished. You can close this window."
read -r "?Press Return to close..."

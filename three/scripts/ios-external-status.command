#!/bin/zsh
set -euo pipefail

cd "/Users/harsh/Documents/App dev for creative thinking/three"
export EXPO_NO_TELEMETRY=1
export PATH="/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Checking THREE iOS external readiness..."
echo "This is read-only: no build, deploy, metadata push, or submit."
echo

node scripts/ios-external-status.mjs || true

echo
echo "Status check finished. Any lines starting with block are still required before TestFlight."
read -r "?Press Return to close..."

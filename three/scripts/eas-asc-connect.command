#!/bin/zsh
set -euo pipefail

cd "/Users/harsh/Documents/App dev for creative thinking/three"
export EXPO_NO_TELEMETRY=1
export PATH="/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Connecting THREE to its App Store Connect app record..."
echo "Expected bundle ID: com.creativethinking.three"
echo "Expected Apple Developer Team ID: 86Y7PX98AJ"
echo "APP_STORE_CONNECT_READY=1 is required after creating the app record in App Store Connect."
echo

echo "Current link status:"
pnpm eas:asc:status || true
echo

node scripts/guard-eas-command.mjs asc:connect
pnpm exec eas integrations:asc:connect --bundle-id com.creativethinking.three

echo
echo "Updated link status:"
pnpm eas:asc:status

echo
echo "Run pnpm ios:external-status next. It should report App Store Connect as connected."
read -r "?Press Return to close..."

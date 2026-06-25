#!/bin/zsh
set -euo pipefail

cd "/Users/harsh/Documents/App dev for creative thinking/three"
export EXPO_NO_TELEMETRY=1
export PATH="/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Verify THREE PostHog capture before a TestFlight learning build."
echo "This sends one safe setup event named posthog_smoke_test."
echo "Use the PostHog Project API key that starts with phc_."
echo

if [[ -z "${EXPO_PUBLIC_POSTHOG_API_KEY:-}" ]]; then
  read -rs "posthog_key?PostHog Project API key: "
  echo
  export EXPO_PUBLIC_POSTHOG_API_KEY="$posthog_key"
  unset posthog_key
fi

export EXPO_PUBLIC_POSTHOG_HOST="${EXPO_PUBLIC_POSTHOG_HOST:-https://us.i.posthog.com}"
node scripts/verify-posthog-capture.mjs

echo
echo "If PostHog shows posthog_smoke_test, analytics capture is ready for the TestFlight build."
read -r "?Press Return to close..."

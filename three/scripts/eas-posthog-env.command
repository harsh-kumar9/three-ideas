#!/bin/zsh
set -euo pipefail

cd "/Users/harsh/Documents/App dev for creative thinking/three"
export EXPO_NO_TELEMETRY=1
export PATH="/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Configure THREE PostHog analytics for EAS preview and production."
echo "Use the PostHog Project API key, not a Personal API key."
echo "It should start with phc_."
echo

read -rs "posthog_key?PostHog Project API key: "
echo

if [[ ! "$posthog_key" == phc_* || "$posthog_key" == *your_project_key* ]]; then
  echo "Expected a real PostHog Project API key starting with phc_." >&2
  exit 1
fi

echo "Writing EXPO_PUBLIC_POSTHOG_HOST for preview and production..."
pnpm exec eas env:create \
  --name EXPO_PUBLIC_POSTHOG_HOST \
  --value "https://us.i.posthog.com" \
  --environment preview \
  --visibility plaintext \
  --force \
  --non-interactive
pnpm exec eas env:create \
  --name EXPO_PUBLIC_POSTHOG_HOST \
  --value "https://us.i.posthog.com" \
  --environment production \
  --visibility plaintext \
  --force \
  --non-interactive

echo "Writing EXPO_PUBLIC_POSTHOG_API_KEY for preview and production..."
pnpm exec eas env:create \
  --name EXPO_PUBLIC_POSTHOG_API_KEY \
  --value "$posthog_key" \
  --environment preview \
  --visibility sensitive \
  --force \
  --non-interactive
pnpm exec eas env:create \
  --name EXPO_PUBLIC_POSTHOG_API_KEY \
  --value "$posthog_key" \
  --environment production \
  --visibility sensitive \
  --force \
  --non-interactive

unset posthog_key

echo
echo "Preview EAS env:"
pnpm exec eas env:list --environment preview
echo
echo "Production EAS env:"
pnpm exec eas env:list --environment production
echo
echo "If both environments list EXPO_PUBLIC_POSTHOG_API_KEY, use EAS_POSTHOG_ENV_READY=1 for the next TestFlight check/build session."
read -r "?Press Return to close..."

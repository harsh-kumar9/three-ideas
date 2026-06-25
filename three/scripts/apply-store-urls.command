#!/bin/zsh
set -euo pipefail

cd "/Users/harsh/Documents/App dev for creative thinking/three"
export PATH="/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Apply public support/privacy URLs for App Store metadata."
echo "Use the production URLs after EAS Deploy, including /support and /privacy."
echo

read -r "support_url?Public support URL: "
read -r "privacy_url?Public privacy policy URL: "

node scripts/apply-store-urls.mjs \
  --support-url="$support_url" \
  --privacy-url="$privacy_url"

pnpm audit:store-metadata
pnpm audit:store-readiness || true

echo
echo "URL files updated. Store readiness may still block on PostHog or App Store Connect."
read -r "?Press Return to close..."

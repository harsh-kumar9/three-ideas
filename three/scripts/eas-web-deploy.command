#!/bin/zsh
set -euo pipefail

cd "/Users/harsh/Documents/App dev for creative thinking/three"
export EXPO_NO_TELEMETRY=1
export PATH="/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:/Users/harsh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"

echo "Publishing THREE support/privacy web routes with EAS Deploy..."
echo "This publishes the exported web build publicly."
echo "EAS_WEB_DEPLOY_APPROVED=1 is required for this Terminal session."
echo

pnpm release:check
node scripts/guard-eas-command.mjs deploy:web
pnpm exec eas deploy --prod --export-dir dist --no-source-maps

echo
echo "Open the production deployment and verify:"
echo "  /support"
echo "  /privacy"
echo
echo "Then update docs/STORE_RELEASE_PLAN.md and store.config.json with the final public URLs."
read -r "?Press Return to close..."

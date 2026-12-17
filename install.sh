#!/usr/bin/env bash
set -euo pipefail

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1 || ! command -v npx >/dev/null 2>&1; then
  printf '%s\n' '[Whale Travel] Node.js and npx are required. Install Node.js 24.9 or later, then run this script again.'
  exit 1
fi
if ! node -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit(major>24 || (major===24 && minor>=9) ? 0 : 1)"; then
  printf '%s\n' "[Whale Travel] Node.js $(node --version) is too old. Install Node.js 24.9 or later; your current DSH data has not been changed."
  exit 1
fi

printf '%s\n' '[Whale Travel] Installing or updating Whale Travel. Existing DSH settings are kept.'
node "$(dirname "$0")/install-web.mjs"
printf '%s\n' '[Whale Travel] Install/update complete. Restart DSH to load the new plugin version.'
if [ "${WHALE_TRAVEL_NO_START:-0}" = '1' ]; then
  printf '%s\n' '[Whale Travel] Start DSH Web with: npx -y @deepseek-ai/dsh@0.2.2-rc.5 web'
else
  printf '%s\n' '[Whale Travel] Starting DSH Web...'
  npx -y @deepseek-ai/dsh@0.2.2-rc.5 web
fi

#!/usr/bin/env bash
set -euo pipefail

if ! command -v node >/dev/null 2>&1 || ! command -v npx >/dev/null 2>&1; then
  printf '%s\n' '[Whale Travel] Node.js and npx are required. Install Node.js 24.9 or later, then run this script again.'
  exit 1
fi
if ! node -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit(major>24 || (major===24 && minor>=9) ? 0 : 1)"; then
  printf '%s\n' "[Whale Travel] Node.js $(node --version) is too old. Install Node.js 24.9 or later; your current DSH data has not been changed."
  exit 1
fi

source="${WHALE_TRAVEL_SOURCE:-github:OldManWalk/dsh-whale-town-visitor}"
printf '%s\n' '[Whale Travel] Installing Whale Travel...'
npm exec --yes --package=pnpm --package=@deepseek-ai/dsh -- dsh plugin --profile web add "$source"
printf '%s\n' '[Whale Travel] Installation complete.'
if [ "${WHALE_TRAVEL_NO_START:-0}" = '1' ]; then
  printf '%s\n' '[Whale Travel] Start DSH Web with: npx -y @deepseek-ai/dsh web'
else
  printf '%s\n' '[Whale Travel] Starting DSH Web...'
  npx -y @deepseek-ai/dsh web
fi

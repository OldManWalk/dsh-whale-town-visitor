#!/usr/bin/env bash
set -euo pipefail

if ! command -v npx >/dev/null 2>&1; then
  printf '%s\n' '[Whale Travel] Node.js and npx are required. Install Node.js 24.9 or later, then run this script again.'
  exit 1
fi

printf '%s\n' '[Whale Travel] Installing Whale Travel from GitHub...'
npm exec --yes --package=pnpm --package=@deepseek-ai/dsh -- dsh plugin --profile web add github:OldManWalk/dsh-whale-town-visitor
printf '%s\n' '[Whale Travel] Installation complete. Starting DSH Web...'
npx -y @deepseek-ai/dsh web

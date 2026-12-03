@echo off
setlocal
cd /d "%~dp0"
where npx >nul 2>nul
if errorlevel 1 (
  echo [Whale Travel] Node.js and npx are required. Install Node.js 24.9 or later, then run this file again.
  pause
  exit /b 1
)
echo [Whale Travel] Installing Whale Travel from GitHub...
npm exec --yes --package=pnpm --package=@deepseek-ai/dsh -- dsh plugin --profile web add github:OldManWalk/dsh-whale-town-visitor
if errorlevel 1 (
  echo [Whale Travel] Installation failed. Check your network and DSH version, then try again.
  pause
  exit /b 1
)
echo [Whale Travel] Installation complete. Starting DSH Web...
npx -y @deepseek-ai/dsh web
endlocal

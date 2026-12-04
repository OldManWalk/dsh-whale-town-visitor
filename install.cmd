@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
where npx >nul 2>nul
if errorlevel 1 (
  echo [Whale Travel] Node.js and npx are required. Install Node.js 24.9 or later, then run this file again.
  pause
  exit /b 1
)
node -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit(major>24 || (major===24 && minor>=9) ? 0 : 1)"
if errorlevel 1 (
  echo [Whale Travel] Node.js 24.9 or later is required. Your current DSH data has not been changed.
  pause
  exit /b 1
)
if not defined WHALE_TRAVEL_SOURCE set "WHALE_TRAVEL_SOURCE=github:OldManWalk/dsh-whale-town-visitor"
echo [Whale Travel] Installing or updating Whale Travel. Your existing DSH profile and saved settings are kept.
npm exec --yes --package=pnpm --package=@deepseek-ai/dsh -- dsh plugin --profile web add "%WHALE_TRAVEL_SOURCE%"
if errorlevel 1 (
  echo [Whale Travel] Installation failed. Check your network and DSH version, then try again.
  pause
  exit /b 1
)
echo [Whale Travel] Install/update complete. Restart DSH to load the new plugin version.
if "%WHALE_TRAVEL_NO_START%"=="1" (
  echo [Whale Travel] Start DSH Web with: npx -y @deepseek-ai/dsh web
) else (
  echo [Whale Travel] Starting DSH Web...
  npx -y @deepseek-ai/dsh web
)
endlocal

@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
where node >nul 2>nul || goto missing
where npm >nul 2>nul || goto missing
where npx >nul 2>nul || goto missing
goto check
:missing
(
  echo [Whale Travel] Node.js and npx are required. Install Node.js 24.9 or later, then run this file again.
  if not "%WHALE_TRAVEL_NO_START%"=="1" pause
  exit /b 1
)
:check
node -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit(major>24 || (major===24 && minor>=9) ? 0 : 1)"
if errorlevel 1 (
  echo [Whale Travel] Node.js 24.9 or later is required. Your current DSH data has not been changed.
  if not "%WHALE_TRAVEL_NO_START%"=="1" pause
  exit /b 1
)
echo [Whale Travel] Installing or updating Whale Travel. Existing DSH settings are kept.
node install-web.mjs
if errorlevel 1 (
  echo [Whale Travel] Installation failed. Check your network and DSH version, then try again.
  if not "%WHALE_TRAVEL_NO_START%"=="1" pause
  exit /b 1
)
echo [Whale Travel] Install/update complete. Restart DSH to load the new plugin version.
if "%WHALE_TRAVEL_NO_START%"=="1" (
  echo [Whale Travel] Start DSH Web with: npx -y @deepseek-ai/dsh@0.2.2-rc.5 web
) else (
  echo [Whale Travel] Starting DSH Web...
  call npx -y @deepseek-ai/dsh@0.2.2-rc.5 web
)
endlocal

@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22.15 or later to run contriDeck.
  pause
  exit /b 1
)
where gh >nul 2>&1
if errorlevel 1 (
  echo For personal sign-in install GitHub CLI from https://cli.github.com/ and run gh auth login.
  echo Public profile lookup and demo mode are also available.
)
node desktop.mjs
if errorlevel 1 pause

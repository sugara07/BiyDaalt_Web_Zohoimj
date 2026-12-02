@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where.exe node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22 or newer from https://nodejs.org/ and run Start.bat again.
  if /i not "%~1"=="--no-browser" pause
  exit /b 1
)
node scripts\start-local.cjs %1
if errorlevel 1 (
  if /i not "%~1"=="--no-browser" pause
  exit /b 1
)

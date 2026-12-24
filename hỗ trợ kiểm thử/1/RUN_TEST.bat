@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title SRCWEB V29 - Local QA
where node >nul 2>nul
if errorlevel 1 (
  echo Chua cai Node.js. Tai Node.js LTS tai https://nodejs.org/ va chay lai file nay.
  pause
  exit /b 1
)
node -e "if(!(Number(process.versions.node.split('.')[0]) >= 20))process.exit(1)"
if errorlevel 1 (
  echo Can Node.js 20 tro len.
  pause
  exit /b 1
)
if not exist "node_modules\playwright\package.json" (
  echo Dang cai Playwright. Lan dau can Internet.
  call npm install --no-audit --no-fund
  if errorlevel 1 goto install_error
)
echo Dang kiem tra Chromium...
call npx playwright install chromium
if errorlevel 1 echo Khong tai duoc Chromium. Bo test se thu Chrome/Edge da cai neu co.
node run.mjs
set QA_CODE=%ERRORLEVEL%
echo.
echo Kiem tra thu muc ket-qua trong cung thu muc file nay.
pause
exit /b %QA_CODE%
:install_error
echo Cai dat Playwright that bai. Kiem tra mang roi chay lai.
pause
exit /b 1

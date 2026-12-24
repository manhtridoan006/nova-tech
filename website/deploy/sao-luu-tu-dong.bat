@echo off
setlocal
cd /d "%~dp0.."
rem Set PHP_EXE if PHP lives elsewhere. Task Scheduler must run with authorized account.
if not defined PHP_EXE set "PHP_EXE=C:\xampp\php\php.exe"
if not exist "%PHP_EXE%" (
  echo PHP executable not found. Set PHP_EXE.
  exit /b 1
)
"%PHP_EXE%" "%~dp0sao-luu-he-thong.php" auto
exit /b %errorlevel%

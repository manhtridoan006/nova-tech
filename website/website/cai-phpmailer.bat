@echo off
cd /d "%~dp0"
where composer >nul 2>&1
if errorlevel 1 (
  echo Composer not found. Install Composer for Windows from https://getcomposer.org/download/
  echo Select your XAMPP php.exe during installation, reopen this window and run again.
  pause
  exit /b 1
)
call composer install --no-dev --prefer-dist --no-interaction
if errorlevel 1 (
  echo Installation failed. Check PHP version, Composer and Internet.
  pause
  exit /b 1
)
echo PHPMailer installed. Next configure SMTP credentials outside htdocs.
pause

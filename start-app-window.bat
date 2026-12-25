@echo off
cd /d "%~dp0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":4173 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
if not exist node_modules call npm.cmd install --ignore-scripts

start "Khmer Animator Server" /min node server.js
timeout /t 2 /nobreak >nul

set "APP_URL=http://127.0.0.1:4173"
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
  start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app=%APP_URL% --window-size=1360,860
) else if exist "C:\Program Files\Microsoft\Edge\Application\msedge.exe" (
  start "" "C:\Program Files\Microsoft\Edge\Application\msedge.exe" --app=%APP_URL% --window-size=1360,860
) else if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
  start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app=%APP_URL% --window-size=1360,860
) else (
  start "" %APP_URL%
)

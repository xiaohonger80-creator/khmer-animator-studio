@echo off
cd /d "%~dp0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":4173 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
if not exist "node_modules\electron" (
  echo Installing Electron...
  call npm.cmd install -D electron electron-builder --no-audit --no-fund
)
echo Starting Khmer Animator AI Studio Desktop App...
call npm.cmd run desktop

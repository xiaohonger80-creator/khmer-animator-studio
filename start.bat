@echo off
cd /d "%~dp0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":4173 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
if not exist node_modules call npm install --ignore-scripts
start "" http://localhost:4173
node server.js
pause

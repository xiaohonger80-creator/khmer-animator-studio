@echo off
cd /d "%~dp0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":4173 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
set HOST=127.0.0.1
set PORT=4173
set WEB_CONCURRENCY=8
set STATIC_CACHE_MB=128
set JOB_WORKER=1
set JOB_WORKER_CONCURRENCY=12
set JOB_POLL_MS=80
set TTS_CONCURRENCY=16
set TTS_MEM_CACHE_MB=64
if not exist node_modules call npm.cmd install --ignore-scripts
echo ============================================================
echo   Khmer Animator AI Studio (Multi-Core Cluster + Cloud TTS)
echo   Shared SQLite WAL DB + Google Gemini AI Studio TTS Mode
echo ============================================================
start "" http://localhost:4173
node cluster-server.js
pause

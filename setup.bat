@echo off
cd /d "%~dp0"
echo ============================================================
echo   Khmer Animator AI Studio - First-Time Setup Checker
echo ============================================================
echo.

echo [1/4] Checking Node.js...
where node >nul 2>&1
if errorlevel 1 (
  echo   [MISSING] Install Node.js 22+ from https://nodejs.org/
) else (
  for /f "delims=" %%v in ('node -v') do echo   [OK] Node.js %%v
)

echo [2/4] Checking Python ^& edge-tts...
where python >nul 2>&1
if errorlevel 1 (
  echo   [MISSING] Install Python from https://www.python.org/downloads/
) else (
  for /f "delims=" %%v in ('python --version 2^>^&1') do echo   [OK] %%v
  python -c "import edge_tts; print('  [OK] edge-tts', edge_tts.__version__)" 2>nul
  if errorlevel 1 (
    echo   [INSTALLING] Installing edge-tts...
    python -m pip install -U edge-tts
  )
)

echo [3/4] Checking FFmpeg...
where ffmpeg >nul 2>&1
if errorlevel 1 (
  echo   [MISSING] Install FFmpeg and add it to PATH (https://ffmpeg.org/)
) else (
  echo   [OK] FFmpeg found
)

echo [4/4] Installing npm dependencies...
if not exist "node_modules" (
  call npm.cmd install --ignore-scripts --no-audit --no-fund
) else (
  echo   [OK] node_modules already present
)

echo.
set "SC="
set /p "SC=Create Desktop Shortcut now? [y/N]: "
if /i "%SC%"=="y" call "%~dp0create-shortcut.bat"

echo.
echo Setup check complete! Run start-app-window.bat or start-cluster.bat to launch.
pause

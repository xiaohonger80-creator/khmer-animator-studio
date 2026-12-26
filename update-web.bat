@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [1/3] Pulling latest Khmer Animator AI Studio from GitHub...
git pull --ff-only
if errorlevel 1 (
  echo [ERROR] git pull failed. Check your connection or local edits.
  pause
  exit /b 1
)
echo [2/3] Syncing dependencies...
call npm.cmd install --omit=dev --ignore-scripts
if errorlevel 1 exit /b 1
echo [3/3] Checking Python runtime & desktop shell (pywebview)...
python -m pip install -r python-app\requirements.txt --quiet >nul 2>&1
python -m pip install "pywebview>=5.0" "pystray>=0.19" "Pillow>=10.0" --quiet >nul 2>&1
echo.
echo Update complete! Restart Web (start.bat / start-cluster.bat) or Python App (start-python-app.bat).
pause


@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
cd /d "%~dp0"

set "REPO_URL=https://github.com/xiaohonger80-creator/khmer-animator-studio.git"
set "GIT_CMD=git"

where git >nul 2>&1
if errorlevel 1 (
  if exist "C:\Program Files\Git\cmd\git.exe" (
    set "GIT_CMD=C:\Program Files\Git\cmd\git.exe"
  ) else if exist "C:\Program Files (x86)\Git\cmd\git.exe" (
    set "GIT_CMD=C:\Program Files (x86)\Git\cmd\git.exe"
  ) else if exist "%LOCALAPPDATA%\Programs\Git\cmd\git.exe" (
    set "GIT_CMD=%LOCALAPPDATA%\Programs\Git\cmd\git.exe"
  ) else (
    echo [ERROR] Git is not installed or not in PATH.
    echo Please install Git for Windows: https://git-scm.com/download/win
    pause
    exit /b 1
  )
)

echo ============================================================
echo   Khmer Animator AI Studio - Push & Release to GitHub
echo   Repo: %REPO_URL%
echo ============================================================
echo.

if not exist ".git" (
  echo [1/5] Initializing git repository...
  "%GIT_CMD%" init
  "%GIT_CMD%" branch -M main
  "%GIT_CMD%" remote add origin "%REPO_URL%"
) else (
  "%GIT_CMD%" remote set-url origin "%REPO_URL%" >nul 2>&1
  if errorlevel 1 "%GIT_CMD%" remote add origin "%REPO_URL%"
)

for /f "delims=" %%v in ('node -e "console.log(require('./package.json').version)"') do set "CUR_VER=%%v"
echo Current version: v%CUR_VER%
echo.
set "BUMP="
set /p "BUMP=Version bump [Enter/p=patch auto +0.0.1 / m=minor / M=major / s=skip]: "
if "%BUMP%"=="" set "BUMP=p"
set "NEW_TAG="
if /i "%BUMP%"=="p" (
  call npm.cmd version patch --no-git-tag-version
) else if /i "%BUMP%"=="m" (
  call npm.cmd version minor --no-git-tag-version
) else if /i "%BUMP%"=="M" (
  call npm.cmd version major --no-git-tag-version
) else if /i not "%BUMP%"=="s" (
  call npm.cmd version patch --no-git-tag-version
)

for /f "delims=" %%v in ('node -e "console.log(require('./package.json').version)"') do set "NEW_VER=%%v"
if not "%NEW_VER%"=="%CUR_VER%" (
  set "NEW_TAG=v%NEW_VER%"
  echo Version bumped: v%CUR_VER% -^> !NEW_TAG!
)

echo.
set "MSG="
set /p "MSG=Commit message (Enter for default): "
if "%MSG%"=="" set "MSG=Update Khmer Animator AI Studio v%NEW_VER%"

echo.
echo [2/6] Running automated unit tests before commit/push...
node --test tests/core.test.mjs
if errorlevel 1 (
  echo [ERROR] Tests failed! Fix errors before pushing to GitHub.
  pause
  exit /b 1
)

echo [3/6] Checking Git user identity...
"%GIT_CMD%" config user.name >nul 2>&1
if errorlevel 1 (
  set "GNAME="
  set /p "GNAME=Enter your Git name (e.g. xiaohonger80-creator): "
  if "!GNAME!"=="" set "GNAME=xiaohonger80-creator"
  "%GIT_CMD%" config user.name "!GNAME!"
)
"%GIT_CMD%" config user.email >nul 2>&1
if errorlevel 1 (
  set "GEMAIL="
  set /p "GEMAIL=Enter your Git email (e.g. you@users.noreply.github.com): "
  if "!GEMAIL!"=="" set "GEMAIL=xiaohonger80-creator@users.noreply.github.com"
  "%GIT_CMD%" config user.email "!GEMAIL!"
)

echo [4/6] Staging files ^& safety-checking for secrets...
"%GIT_CMD%" add -A
"%GIT_CMD%" diff --cached --name-only | findstr /I /R "\.env$ private.*\.pem$ cloud_gpu_config\.json$ local-khmer-voice-clone khmer-multi-voice-tts" >nul 2>&1
if not errorlevel 1 (
  echo [ERROR] Secret or private folder detected in staged files! Unstaging to protect your data.
  "%GIT_CMD%" reset
  pause
  exit /b 1
)
"%GIT_CMD%" commit -m "%MSG%"
if errorlevel 1 (
  "%GIT_CMD%" rev-parse --verify HEAD >nul 2>&1
  if errorlevel 1 (
    echo [ERROR] Commit failed and no commits exist yet. Check the error message above.
    pause
    exit /b 1
  )
  echo [INFO] Nothing new to commit; using existing commit.
)
"%GIT_CMD%" branch -M main

if defined NEW_TAG (
  echo [5/6] Creating annotated release tag !NEW_TAG!...
  "%GIT_CMD%" tag -a -f "!NEW_TAG!" -m "Release !NEW_TAG!"
)

echo [6/6] Pushing to GitHub...
"%GIT_CMD%" push -u origin main
if errorlevel 1 (
  echo.
  echo [WARN] Push failed. Check your GitHub login/token or remote branch state.
  pause
  exit /b 1
)

if defined NEW_TAG (
  "%GIT_CMD%" push origin "!NEW_TAG!" --force
  echo.
  echo ============================================================
  echo   Released !NEW_TAG! to GitHub!
  echo   GitHub Actions will build Web + Python App
  echo   and publish latest.json + SHA256SUMS.txt on Releases.
  echo ============================================================
) else (
  echo.
  echo ============================================================
  echo   Push complete! (v%NEW_VER%)
  echo ============================================================
)
pause

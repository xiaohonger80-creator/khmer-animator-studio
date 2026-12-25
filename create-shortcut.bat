@echo off
cd /d "%~dp0"
set "TARGET=%~dp0start-app-window.bat"
set "DESKTOP=%USERPROFILE%\Desktop\Khmer Animator AI Studio.lnk"

echo Creating Desktop Shortcut...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%DESKTOP%'); $s.TargetPath = '%TARGET%'; $s.WorkingDirectory = '%~dp0'; $s.Description = 'Khmer Animator AI Studio'; $s.Save()"
if errorlevel 1 (
  echo [ERROR] Failed to create shortcut.
) else (
  echo [OK] Shortcut created on Desktop: Khmer Animator AI Studio
)
pause

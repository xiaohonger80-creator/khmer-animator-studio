@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONUTF8=1

if not exist node_modules call npm.cmd install --ignore-scripts

echo Starting Khmer Animator AI Studio (Python Desktop App)...
python python-app\app.py

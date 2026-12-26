#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

echo "[1/3] Pulling latest Khmer Animator AI Studio from GitHub..."
git pull --ff-only

echo "[2/3] Syncing Node dependencies..."
npm install --omit=dev --ignore-scripts

echo "[3/3] Checking Python runtime (optional)..."
python3 -m pip install -r python-app/requirements.txt --quiet >/dev/null 2>&1 || true

echo "Update complete! Restart server.js / cluster-server.js / PM2 / Docker."

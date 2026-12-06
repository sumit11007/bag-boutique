#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "Starting HisabEasy backend on :8000"
cd "$ROOT/backend"
PYTHONPATH=. uvicorn app.main:app --reload --host 127.0.0.1 --port 8000 &
BACK_PID=$!

echo "Starting frontend on :5173"
cd "$ROOT/frontend"
npm run dev &
FRONT_PID=$!

trap 'kill $BACK_PID $FRONT_PID 2>/dev/null' EXIT
wait
#!/usr/bin/env bash
# Start Sneha's Bag Boutique locally (API + Vite dev server).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
API_PORT="${API_PORT:-8001}"
WEB_PORT="${WEB_PORT:-5173}"
API_HOST="${API_HOST:-127.0.0.1}"
WEB_HOST="${WEB_HOST:-127.0.0.1}"

PIDS=()

stop_all() {
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
  fuser -k "${API_PORT}/tcp" 2>/dev/null || true
  fuser -k "${WEB_PORT}/tcp" 2>/dev/null || true
}

trap stop_all EXIT INT TERM

echo "==> Freeing ports ${API_PORT} and ${WEB_PORT} if busy..."
fuser -k "${API_PORT}/tcp" 2>/dev/null || true
fuser -k "${WEB_PORT}/tcp" 2>/dev/null || true
sleep 1

if [[ ! -f "${ROOT}/.env" ]]; then
  echo "Note: no .env found — copy .env.example to .env for OpenAI AI features."
fi

echo "==> Starting API on http://${API_HOST}:${API_PORT} ..."
(
  cd "${ROOT}/backend"
  export PYTHONPATH=.
  if [[ -d .venv ]]; then
    # shellcheck source=/dev/null
    source .venv/bin/activate
  fi
  exec python3 -m uvicorn app.main:app --reload --host "$API_HOST" --port "$API_PORT"
) &
PIDS+=($!)

echo "==> Starting storefront on http://${WEB_HOST}:${WEB_PORT} ..."
(
  cd "${ROOT}/frontend"
  if [[ ! -d node_modules ]]; then
    echo "==> Installing frontend dependencies (first run)..."
    npm install
  fi
  exec npm run dev -- --host "$WEB_HOST" --port "$WEB_PORT"
) &
PIDS+=($!)

sleep 2
if curl -sf "http://${API_HOST}:${API_PORT}/health" >/dev/null; then
  echo "==> API health: OK"
else
  echo "==> API may still be starting — check backend logs above."
fi

echo ""
echo "  Shop:   http://${WEB_HOST}:${WEB_PORT}"
echo "  Admin:  http://${WEB_HOST}:${WEB_PORT}/admin/login"
echo "  API:    http://${API_HOST}:${API_PORT}/docs"
echo ""
echo "Press Ctrl+C to stop both servers."

wait -n
stop_all
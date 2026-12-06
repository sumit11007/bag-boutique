#!/usr/bin/env bash
# Run the boutique in Docker on a custom host port (default 3000).
# Usage: ./docker-run-port.sh [PORT]
# Example: ./docker-run-port.sh 3000
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

PORT="${1:-${HTTP_PORT:-3000}}"

if ! [[ "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "Invalid port: $PORT (use 1–65535)"
  exit 1
fi

export HTTP_PORT="$PORT"

if [[ ! -f .env ]]; then
  echo "Tip: copy .env.example to .env for OpenAI admin features."
fi

echo "==> Starting Docker on port ${PORT}..."
docker compose up --build -d
sleep 3

if curl -sf "http://127.0.0.1:${PORT}/health" >/dev/null; then
  echo "API health: OK"
else
  echo "API may still be starting — run: HTTP_PORT=${PORT} docker compose logs -f"
fi

echo ""
echo "  Shop:   http://127.0.0.1:${PORT}"
echo "  Admin:  http://127.0.0.1:${PORT}/admin/login  (admin / admin@123)"
echo ""
echo "Stop:    HTTP_PORT=${PORT} docker compose down"
echo "Logs:    docker compose logs -f"
#!/usr/bin/env bash
# Build and run Sneha's Bag Boutique with Docker (shop + API).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

PORT="${HTTP_PORT:-8080}"

if [[ ! -f .env ]]; then
  echo "Tip: copy .env.example to .env for OpenAI admin features."
fi

docker compose up --build -d
sleep 3

if curl -sf "http://127.0.0.1:${PORT}/health" >/dev/null; then
  echo "API health: OK"
else
  echo "API may still be starting — run: docker compose logs -f api"
fi

echo ""
echo "  Shop:   http://127.0.0.1:${PORT}"
echo "  Admin:  http://127.0.0.1:${PORT}/admin/login  (admin / admin@123)"
echo ""
echo "Logs:    docker compose logs -f"
echo "Stop:    docker compose down"
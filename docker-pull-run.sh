#!/usr/bin/env bash
# Backend: run published images (no build on server).
# Requires: Docker, this repo (for compose + .env.example), and pull access to GHCR if images are private.
#
# Usage:
#   cp .env.example .env && nano .env
#   ./docker-pull-run.sh [PORT]     # default HTTP 8080
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

PORT="${1:-${HTTP_PORT:-8080}}"
export HTTP_PORT="$PORT"

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.registry.yml}"

if [[ ! -f .env ]]; then
  echo "Missing .env — run: cp .env.example .env && nano .env"
  exit 1
fi

if [[ ! -f "$COMPOSE_FILE" ]]; then
  echo "Missing $COMPOSE_FILE"
  exit 1
fi

echo "==> Pulling images..."
docker compose -f "$COMPOSE_FILE" pull

echo "==> Starting on port ${PORT}..."
docker compose -f "$COMPOSE_FILE" up -d
sleep 3

if curl -sf "http://127.0.0.1:${PORT}/health" >/dev/null; then
  echo "Health: OK"
else
  echo "Health check failed — logs: docker compose -f ${COMPOSE_FILE} logs -f"
  exit 1
fi

echo ""
echo "  Shop:   http://127.0.0.1:${PORT}"
echo "  Admin:  http://127.0.0.1:${PORT}/admin/login"
echo ""
echo "Stop: HTTP_PORT=${PORT} docker compose -f ${COMPOSE_FILE} down"
#!/usr/bin/env bash
# Maintainer: build and push API + shop images to GitHub Container Registry (GHCR).
#
# Prerequisites:
#   echo YOUR_GITHUB_PAT | docker login ghcr.io -u YOUR_GITHUB_USERNAME --password-stdin
#   PAT needs packages: write
#
# Usage:
#   ./docker-publish.sh           # tag latest
#   ./docker-publish.sh v1.0.0    # tag v1.0.0 and latest
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

OWNER="${GHCR_OWNER:-sam11007}"
REGISTRY="${REGISTRY:-ghcr.io}"
TAG="${1:-latest}"

API_IMAGE="${REGISTRY}/${OWNER}/bag-boutique-api"
SHOP_IMAGE="${REGISTRY}/${OWNER}/bag-boutique-shop"

echo "==> Building..."
docker compose build

API_LOCAL=$(docker compose images -q api | head -1)
SHOP_LOCAL=$(docker compose images -q shop | head -1)
if [[ -z "$API_LOCAL" || -z "$SHOP_LOCAL" ]]; then
  echo "Build failed or images not found — run from repo root with docker-compose.yml present."
  exit 1
fi

echo "==> Tagging ${TAG}..."
docker tag "$API_LOCAL" "${API_IMAGE}:${TAG}"
docker tag "$SHOP_LOCAL" "${SHOP_IMAGE}:${TAG}"

if [[ "$TAG" != "latest" ]]; then
  docker tag "${API_IMAGE}:${TAG}" "${API_IMAGE}:latest"
  docker tag "${SHOP_IMAGE}:${TAG}" "${SHOP_IMAGE}:latest"
fi

echo "==> Pushing..."
docker push "${API_IMAGE}:${TAG}"
docker push "${SHOP_IMAGE}:${TAG}"
if [[ "$TAG" != "latest" ]]; then
  docker push "${API_IMAGE}:latest"
  docker push "${SHOP_IMAGE}:latest"
fi

echo ""
echo "Backend can run:"
echo "  export API_IMAGE=${API_IMAGE}:${TAG}"
echo "  export SHOP_IMAGE=${SHOP_IMAGE}:${TAG}"
echo "  ./docker-pull-run.sh"
echo ""
echo "Or set defaults in docker-compose.registry.yml after images are public."
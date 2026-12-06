#!/bin/sh
set -e

PERSIST="${PERSIST_DIR:-/data}"
mkdir -p "$PERSIST/uploads/products" "$PERSIST/uploads/banners" "$PERSIST/uploads/temp"

export DATABASE_URL="${DATABASE_URL:-sqlite:////data/hisab_easy.db}"

if [ ! -L /app/uploads ] && [ ! -d /app/uploads ]; then
  ln -sfn "$PERSIST/uploads" /app/uploads
elif [ -d /app/uploads ] && [ ! -L /app/uploads ]; then
  rm -rf /app/uploads
  ln -sfn "$PERSIST/uploads" /app/uploads
fi

if [ ! -f "$PERSIST/hisab_easy.db" ]; then
  echo "==> First run: seeding boutique database..."
  python seed_boutique.py
fi

exec python -m uvicorn app.main:app --host 0.0.0.0 --port 8001
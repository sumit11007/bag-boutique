# Sharing Docker with the backend team

Three ways to hand off the app so backend can run it reliably. Pick one.

---

## What the backend always needs

| Item | Notes |
|------|--------|
| **Docker** + **Compose v2** | `docker compose version` |
| **`.env`** on the server | Copy from `.env.example`; set `SECRET_KEY` (required), `OPENAI_API_KEY` (optional) |
| **Port** | Default `8080` via `HTTP_PORT` |
| **Persistent volume** | `boutique_data` — SQLite + uploads; do not delete with `down -v` in production |

**Docs:** [AWS_DOCKER.md](AWS_DOCKER.md) for EC2 + HTTPS.

---

## Option A — Git clone + build on server (simplest)

No registry. Backend builds from `Dockerfile`s (same as local dev).

```bash
git clone https://github.com/sam11007/bag-boutique.git
cd bag-boutique
cp .env.example .env
nano .env

./docker-run.sh
# or: HTTP_PORT=8080 docker compose up -d --build
```

**Pros:** No image hosting, always matches `main`.  
**Cons:** Server needs build tools/network; first build is slower.

---

## Option B — Pre-built images (recommended for handoff)

You **publish** images once; backend **pulls** and runs — no compile on AWS.

### Maintainer (you) — publish to GHCR

1. Create a GitHub **Personal Access Token** with `write:packages`.
2. Log in:

```bash
echo "$GHCR_TOKEN" | docker login ghcr.io -u YOUR_GITHUB_USER --password-stdin
```

3. Build and push:

```bash
./docker-publish.sh        # pushes :latest
./docker-publish.sh v1.0.0   # version tag + latest
```

4. On GitHub: **Packages** → set package visibility to **Public** (or grant backend read access).

Images:

- `ghcr.io/sam11007/bag-boutique-api:latest`
- `ghcr.io/sam11007/bag-boutique-shop:latest`

### Backend — pull and run

```bash
git clone https://github.com/sam11007/bag-boutique.git
cd bag-boutique
cp .env.example .env
nano .env

chmod +x docker-pull-run.sh
./docker-pull-run.sh 8080
```

Uses `docker-compose.registry.yml` only (no `build`).

**Private packages:** backend logs in to GHCR with a read token before `docker pull`.

**Pin a version:**

```bash
export API_IMAGE=ghcr.io/sam11007/bag-boutique-api:v1.0.0
export SHOP_IMAGE=ghcr.io/sam11007/bag-boutique-shop:v1.0.0
./docker-pull-run.sh
```

---

## Option C — Offline tarball (no registry)

Use when the server cannot reach GHCR/Docker Hub.

**On your machine (after `docker compose build`):**

```bash
docker save inventory-management-api:latest inventory-management-shop:latest \
  | gzip > bag-boutique-images.tar.gz
scp bag-boutique-images.tar.gz backend@server:/tmp/
```

**On the server:**

```bash
docker load < /tmp/bag-boutique-images.tar.gz
# Tag loaded images to match docker-compose.registry.yml names:
docker tag inventory-management-api ghcr.io/sam11007/bag-boutique-api:latest
docker tag inventory-management-shop ghcr.io/sam11007/bag-boutique-shop:latest
cd bag-boutique && ./docker-pull-run.sh
```

---

## Handoff checklist (send to backend)

1. Repo: `https://github.com/sam11007/bag-boutique`
2. Runbook: `deploy/AWS_DOCKER.md`
3. This file: `deploy/SHARE_CONTAINERS.md`
4. Env template: `.env.example` (they create `.env` on server only)
5. If using Option B: image names + tag, and whether packages are public
6. Default admin: `admin` / `admin@123` at `/admin/login` — **must change** in production
7. Health check: `curl http://HOST:PORT/health`

---

## Scripts summary

| Script | Who | Purpose |
|--------|-----|---------|
| `docker-run.sh` | Dev / build deploy | Build + run on port 8080 |
| `docker-run-port.sh` | Dev | Build + run on custom port |
| `docker-publish.sh` | Maintainer | Build + push to GHCR |
| `docker-pull-run.sh` | **Backend** | Pull + run (no build) |

---

## Common issues

| Problem | Fix |
|---------|-----|
| `pull access denied` | `docker login ghcr.io` or make package public |
| `no matching manifest` | Run `./docker-publish.sh` first; check image name/tag |
| Health fails after pull | `docker compose -f docker-compose.registry.yml logs api` |
| Empty shop after deploy | First start seeds DB; wait ~30s and retry `/health` |
| Wrong architecture | Build images on `linux/amd64` for EC2: `docker buildx build --platform linux/amd64` if publishing from Apple Silicon |
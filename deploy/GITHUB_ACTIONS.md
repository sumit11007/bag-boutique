# GitHub Actions (CI / publish / deploy)

This project uses **SQLite** in Docker (not Postgres). Workflows match `docker-compose.yml`: **api** + **shop**, with **healthchecks** and `depends_on: service_healthy`.

## Workflows

| File | Trigger | Purpose |
|------|---------|---------|
| [.github/workflows/ci.yml](../.github/workflows/ci.yml) | PR + push `main` | Build compose, wait for healthy containers, curl `/health` |
| [.github/workflows/docker-publish.yml](../.github/workflows/docker-publish.yml) | push `main`, tags `v*` | Push `bag-boutique-api` + `bag-boutique-shop` to **GHCR** |
| [.github/workflows/deploy.yml](../.github/workflows/deploy.yml) | After publish succeeds | Optional SSH deploy (pull `latest` on server) |

## Repository secrets

Set under **Settings → Secrets and variables → Actions**.

### Required for realistic CI (you said these are added)

| Secret | Used in | Notes |
|--------|---------|--------|
| `SECRET_KEY` | CI `.env`, production | Long random string; JWT signing |
| `OPENAI_API_KEY` | CI `.env`, production | Optional for CI; required for admin AI live |

### Optional app config

| Secret | Notes |
|--------|--------|
| `OPENAI_MODEL` | Default `gpt-4o-mini` in CI if unset |
| `OPENAI_IMAGE_MODEL` | Default `gpt-image-1` |
| `OPENAI_ENHANCE_PRODUCT_IMAGES` | CI defaults to `false` |
| `CORS_ORIGINS` | Only if shop and API are on different domains |

### Optional deploy (EC2 / VPS)

| Secret | Notes |
|--------|--------|
| `DEPLOY_HOST` | Server IP or hostname |
| `DEPLOY_SSH_KEY` | Private key (PEM contents) |
| `DEPLOY_USER` | Default `ubuntu` |
| `DEPLOY_SSH_PORT` | Default `22` |
| `DEPLOY_PATH` | Default `/opt/bag-boutique` |
| `DEPLOY_HTTP_PORT` | Host port for compose (default `8080`) |
| `GHCR_READ_TOKEN` | PAT with `read:packages` if images are **private** |

If `DEPLOY_HOST` / `DEPLOY_SSH_KEY` are missing, **deploy is skipped** (publish still runs).

`GITHUB_TOKEN` is automatic — used to push packages; enable **Workflow permissions → Read and write** for packages if publish fails.

## Backend on server (first time)

```bash
sudo mkdir -p /opt/bag-boutique && sudo chown ubuntu:ubuntu /opt/bag-boutique
cd /opt/bag-boutique
git clone https://github.com/sam11007/bag-boutique.git .
cp .env.example .env && nano .env
```

After the first **Publish Docker images** run, either:

```bash
./docker-pull-run.sh 8080
```

or let **Deploy** workflow update the host on each `main` push.

## Images

- `ghcr.io/sam11007/bag-boutique-api:latest` (and `:main`, commit SHA, semver tags)
- `ghcr.io/sam11007/bag-boutique-shop:latest`

Make packages **public** under GitHub **Packages**, or use `GHCR_READ_TOKEN` on the server and in deploy.

## Manual run

**Actions** → **Publish Docker images** or **Deploy** → **Run workflow**.
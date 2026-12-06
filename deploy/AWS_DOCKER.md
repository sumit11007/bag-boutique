# AWS deployment guide (Docker) — backend team

This document explains how to deploy **Sneha's Bag Boutique** (`bag-boutique`) on **Amazon EC2** using the project's **Docker Compose** stack. One EC2 instance runs both the **FastAPI API** and the **React storefront** (nginx proxies `/api`, `/uploads`, and `/health`).

**Repository:** `https://github.com/sam11007/bag-boutique`  
**Related:** [DOCKER.md](DOCKER.md) (local Docker), [SHARE_CONTAINERS.md](SHARE_CONTAINERS.md) (publish/pull images for backend), [SPLIT_HOSTING.md](SPLIT_HOSTING.md) (static shop on Hostinger + API only).

---

## Architecture

```text
Internet (HTTPS)
    │
    ▼
┌─────────────────────────────────────┐
│  EC2 (Ubuntu)                        │
│  Optional: Caddy on :443 → :8080     │
│                                      │
│  docker compose                      │
│    shop (nginx) ──► api (FastAPI)    │
│    volume: boutique_data (SQLite +   │
│            product/banner uploads)     │
└─────────────────────────────────────┘
```

| Container | Image built from | Exposed to host |
|-----------|------------------|-----------------|
| `api` | `backend/Dockerfile` | Internal only (`8001`) |
| `shop` | `frontend/Dockerfile` | `${HTTP_PORT}:80` (default `8080`) |

Browsers use a **single origin** (your domain). You normally **do not** set `VITE_API_URL` for this layout.

---

## Prerequisites

| Item | Notes |
|------|--------|
| AWS account | Enable **billing alerts** (see end of doc) |
| EC2 key pair | `.pem` for SSH |
| Domain (recommended) | A record → EC2 public IP |
| GitHub access | Clone `bag-boutique` on the server |
| Secrets | `SECRET_KEY`, optional `OPENAI_API_KEY` (never commit `.env`) |

**Suggested instance (new accounts):**

- **Type:** `t3.micro` or `t2.micro` (Free Tier eligible, 12 months for new accounts)
- **OS:** Ubuntu Server **22.04 LTS**
- **Region:** `ap-south-1` (Mumbai) or nearest to users
- **Storage:** 20–30 GiB gp3 (SQLite + uploads grow over time)
- **RAM:** 1 GiB minimum; 2 GiB if you enable OpenAI image edits often

---

## 1. Create EC2 and security group

1. **EC2 → Launch instance**
   - Name: `bag-boutique-prod`
   - AMI: Ubuntu 22.04
   - Key pair: create or select
   - Security group **inbound rules:**

   | Type | Port | Source | Purpose |
   |------|------|--------|---------|
   | SSH | 22 | Your office IP / VPN | Admin access (avoid `0.0.0.0/0` if possible) |
   | HTTP | 80 | `0.0.0.0/0` | Site (+ Let's Encrypt HTTP challenge) |
   | HTTPS | 443 | `0.0.0.0/0` | Site (if using Caddy on host) |

2. **Allocate Elastic IP** (optional but recommended) and associate with the instance so the public IP does not change on stop/start.

3. **DNS:** Create an **A record** `yourdomain.com` (and `www` if needed) pointing to the Elastic IP or instance public IP.

---

## 2. Connect and install Docker

```bash
ssh -i /path/to/key.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker ubuntu
# Log out and SSH back in so group membership applies
docker --version
docker compose version
```

---

## 3. Clone application and configure environment

```bash
sudo mkdir -p /opt/bag-boutique
sudo chown ubuntu:ubuntu /opt/bag-boutique
cd /opt/bag-boutique

git clone https://github.com/sam11007/bag-boutique.git .
cp .env.example .env
chmod 600 .env
nano .env
```

### Required `.env` values (production)

| Variable | Example | Purpose |
|----------|---------|---------|
| `SECRET_KEY` | long random string (32+ chars) | JWT / session signing |
| `OPENAI_API_KEY` | `sk-...` | Admin AI (optional; omit or leave placeholder to disable) |
| `OPENAI_ENHANCE_PRODUCT_IMAGES` | `true` / `false` | Background edit on product photos |

**Do not** commit `.env`. Compose sets `DATABASE_URL=sqlite:////data/hisab_easy.db` inside the `api` service (persistent Docker volume).

For **same-origin Docker deploy**, you usually **do not** need `CORS_ORIGINS` in `.env`. Add it only if you later split the shop to another domain:

```env
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

Generate a secret:

```bash
openssl rand -hex 32
```

---

## 4. Build and start containers

Use host port **8080** internally; put **HTTPS on the host** (step 5) so Caddy owns ports 80/443.

```bash
cd /opt/bag-boutique
HTTP_PORT=8080 docker compose up -d --build
```

Verify:

```bash
curl -s http://127.0.0.1:8080/health
# {"status":"ok","app":"Sneha's Bag Boutique"}

docker compose ps
docker compose logs -f --tail=50
```

**First boot:** the API seeds SQLite if the volume is empty. Default store admin: **`admin` / `admin@123`** at `https://yourdomain.com/admin/login` — change password in **Admin → Settings** immediately.

Helper scripts (optional on server):

```bash
./docker-run.sh           # port 8080
./docker-run-port.sh 3000 # custom local/dev port
```

---

## 5. HTTPS with Caddy (recommended)

Install Caddy on the **host** (not in Compose) so certificates auto-renew.

```bash
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install -y caddy
```

Create `/etc/caddy/Caddyfile`:

```text
yourdomain.com, www.yourdomain.com {
    reverse_proxy 127.0.0.1:8080
}
```

```bash
sudo systemctl reload caddy
```

Test: `https://yourdomain.com/health` and open the shop in a browser.

---

## 6. Run on boot

Docker Compose `restart: unless-stopped` restarts containers after reboot **if Docker is enabled**:

```bash
sudo systemctl enable docker
```

After reboot, confirm:

```bash
cd /opt/bag-boutique
docker compose ps
```

---

## 7. Deploy updates (backend team runbook)

```bash
cd /opt/bag-boutique
git fetch origin
git checkout main
git pull origin main

HTTP_PORT=8080 docker compose up -d --build
docker compose logs -f api --tail=100
```

**Before major releases:** back up data (section 8).  
**Migrations:** API runs schema migrations on startup (`db_migrate.py`).

---

## 8. Backups (SQLite + uploads)

Data lives in Docker volume `boutique_data` (name may be `bag-boutique_boutique_data` depending on install folder — check with `docker volume ls`).

```bash
VOL=$(docker volume ls -q | grep boutique_data | head -1)
docker run --rm \
  -v "${VOL}:/data:ro" \
  -v "$HOME/backups:/backup" \
  alpine tar czf "/backup/boutique-$(date +%F-%H%M).tar.gz" -C /data .
```

Copy archives off EC2 (S3, workstation) regularly. **Restore:** stop compose, extract into a new volume or `/data` mount, start compose.

---

## 9. Operations checklist

| Check | Command / URL |
|-------|----------------|
| API health | `curl -s https://yourdomain.com/health` |
| Container status | `docker compose ps` |
| API logs | `docker compose logs -f api` |
| Shop/nginx logs | `docker compose logs -f shop` |
| Disk usage | `df -h` and `docker system df` |
| Admin login | `https://yourdomain.com/admin/login` (not linked from public header) |

---

## 10. Troubleshooting

| Symptom | Likely cause | Fix |
|---------|----------------|-----|
| `502` from Caddy | Compose not running | `docker compose up -d`; check `127.0.0.1:8080/health` |
| Site loads, API 404 | Wrong proxy path | Shop nginx must proxy `/api/` — use stock `docker-compose` + `frontend/deploy/nginx-frontend.conf` |
| Upload fails | Body size limit | nginx sets `client_max_body_size 20M` in frontend image |
| AI features off | OpenAI key / credits | Set `OPENAI_API_KEY` in `.env`, restart: `docker compose up -d` |
| Out of memory on t3.micro | Low RAM | Add swap or upgrade to `t3.small`; set `OPENAI_ENHANCE_PRODUCT_IMAGES=false` |
| Port 80 in use | Caddy + compose both on 80 | Keep compose on `HTTP_PORT=8080` only |
| Data wiped accidentally | `docker compose down -v` | Restore from backup; never use `-v` in production without intent |

---

## 11. AWS cost and safety

| Item | Guidance |
|------|-----------|
| Free Tier | One `t3.micro`/`t2.micro` often free **12 months** for new accounts (verify in **Billing → Free Tier**) |
| After Free Tier | ~USD 8–15/month for one micro instance + small EBS |
| Alerts | **Billing → Budgets** → email at USD 5–10 |
| SSH | Restrict port 22 to known IPs |
| Secrets | Rotate `SECRET_KEY` and admin passwords if `.env` was ever exposed |

Docker on AWS is **not** automatically free; you pay for **EC2 + disk + (optional) Elastic IP** when not covered by Free Tier.

---

## 12. API-only on AWS (advanced)

If frontend is hosted elsewhere (e.g. Hostinger), do **not** run the `shop` service. See [SPLIT_HOSTING.md](SPLIT_HOSTING.md): expose API on 443, set `CORS_ORIGINS` and build frontend with `VITE_API_URL`. You can add a `docker-compose.api.yml` override later if the team wants API-only containers.

---

## Quick reference

```bash
# Install path
/opt/bag-boutique

# Start / rebuild
HTTP_PORT=8080 docker compose up -d --build

# Stop (keep data)
HTTP_PORT=8080 docker compose down

# Never in prod without backup:
# docker compose down -v
```

**Contacts in app (seed data):** business details are in SQLite; update via admin or DB backup procedures as agreed with product owner.
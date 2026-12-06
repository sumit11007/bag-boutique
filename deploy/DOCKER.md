# Docker (local + generic VM)

**AWS EC2 (backend team):** use the full runbook **[AWS_DOCKER.md](AWS_DOCKER.md)** — security groups, `.env`, Caddy HTTPS, backups, and releases.

Docker does **not** make cloud hosting free — it makes the **same app** easy to run on a free-tier VM (AWS EC2, Oracle Always Free, etc.).

## What you get

| Service | Role |
|---------|------|
| **api** | FastAPI on port 8001 (internal) |
| **shop** | nginx serves React build + proxies `/api`, `/uploads`, `/health` |
| **boutique_data** | SQLite DB + product/banner uploads (persistent volume) |

The browser only talks to **one URL** (port 80/443), so you usually **do not** need `VITE_API_URL` or split CORS for this layout.

## Local try

```bash
cp .env.example .env    # optional: OpenAI key
docker compose up --build
```

Open **http://localhost:8080** — admin: **http://localhost:8080/admin/login** (`admin` / `admin@123`).

Stop: `docker compose down` (data kept in volume). Wipe data: `docker compose down -v`.

## Production on a small VM (AWS / Oracle / Hetzner)

1. Create **Ubuntu 22.04** VM (1–2 GB RAM), open ports **22**, **80**, **443**.
2. Install Docker:

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker "$USER"
# log out and back in
```

3. Clone the repo, add secrets:

```bash
git clone https://github.com/YOU/bag-boutique.git
cd bag-boutique
cp .env.example .env
nano .env   # SECRET_KEY, OPENAI_API_KEY
```

4. Run on port 80:

```bash
HTTP_PORT=80 docker compose up -d --build
```

5. **HTTPS** (recommended): put **Caddy** or **nginx** on the host in front of `localhost:80`, or use a compose override with certbot. Simplest: install Caddy on the VM and reverse-proxy to `127.0.0.1:8080` if you keep `HTTP_PORT=8080`.

Example Caddyfile:

```text
yourdomain.com {
    reverse_proxy localhost:8080
}
```

6. **Backups** — archive the Docker volume data:

```bash
docker run --rm -v bag-boutique_boutique_data:/data -v "$PWD":/backup alpine \
  tar czf /backup/boutique-backup.tar.gz -C /data .
```

(Volume name may be `inventory-management_boutique_data` depending on folder name; check with `docker volume ls`.)

## Split hosting still works

If the shop stays on Hostinger and only the API is on a VPS, **do not** use this compose stack for the shop — follow [SPLIT_HOSTING.md](SPLIT_HOSTING.md) instead. You can still run **only the api** image with a published port and `CORS_ORIGINS`.

## Cost reminder

| Item | Free? |
|------|--------|
| Docker software | Yes |
| Oracle Always Free VM / AWS EC2 Free Tier | Limited time / caps |
| Domain + DNS | Paid |
| OpenAI (admin AI) | Paid (usage) |

Set a **billing alarm** on AWS; Oracle Always Free has no card charge if you stay in Always Free shapes only.
# Split hosting: Hostinger Premium (shop) + VPS (API)

Shop = static files from `frontend/dist` on [Hostinger Premium](https://www.hostinger.com/in/pricing).  
API = FastAPI on a small VPS (Hetzner, DigitalOcean, or Hostinger VPS).

---

## Overview

```
Customer browser
    → https://yourdomain.com          (Hostinger — HTML/JS/CSS only)
    → https://api.yourdomain.com/api  (VPS — FastAPI, SQLite, uploads)
```

Admin: `https://yourdomain.com/admin/login` (same static build; API calls go to `api.` subdomain).

---

## Part 1 — VPS (API server)

### 1. Create server

- Ubuntu 22.04+, 1 GB RAM minimum (2 GB nicer).
- Point DNS: **`api.yourdomain.com`** → VPS IP (A record).

### 2. Install app

```bash
sudo apt update && sudo apt install -y python3 python3-venv python3-pip nginx certbot python3-certbot-nginx git
sudo mkdir -p /var/www/boutique
sudo chown $USER:$USER /var/www/boutique
cd /var/www/boutique
git clone YOUR_REPO_URL .
# or upload project with scp/rsync
```

### 3. Backend env

```bash
cd /var/www/boutique
cp .env.example .env
nano .env
```

Set at least:

```env
SECRET_KEY=long-random-string
OPENAI_API_KEY=sk-...
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
DATABASE_URL=sqlite:////var/www/boutique/backend/hisab_easy.db
```

### 4. Run API with systemd

```bash
cd /var/www/boutique/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
PYTHONPATH=. python3 seed_boutique.py   # first time only
```

Create `/etc/systemd/system/boutique-api.service`:

```ini
[Unit]
Description=Sneha Bag Boutique API
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/boutique/backend
Environment=PYTHONPATH=/var/www/boutique/backend
EnvironmentFile=/var/www/boutique/.env
ExecStart=/var/www/boutique/backend/.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo chown -R www-data:www-data /var/www/boutique/backend/uploads /var/www/boutique/backend/hisab_easy.db
sudo systemctl daemon-reload
sudo systemctl enable --now boutique-api
```

### 5. Nginx + HTTPS on API

```nginx
# /etc/nginx/sites-available/boutique-api
server {
    server_name api.yourdomain.com;
    client_max_body_size 20M;

    location / {
        proxy_pass http://127.0.0.1:8001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/boutique-api /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d api.yourdomain.com
```

Test: `curl https://api.yourdomain.com/health`

### 6. Backups (important)

SQLite + images live on the VPS:

```bash
# cron example — daily backup
tar czf ~/backup-boutique-$(date +%F).tar.gz \
  /var/www/boutique/backend/hisab_easy.db \
  /var/www/boutique/backend/uploads
```

---

## Part 2 — Hostinger Premium (shop frontend)

### 1. Build on your computer

```bash
cd frontend
cp .env.example .env.production
```

Edit `.env.production`:

```env
VITE_API_URL=https://api.yourdomain.com
```

Build (Vite loads `.env.production` when NODE_ENV=production):

```bash
npm install
npm run build
```

Or one line:

```bash
VITE_API_URL=https://api.yourdomain.com npm run build
```

Output folder: **`frontend/dist/`** (includes `.htaccess` for SPA routes).

### 2. Upload to Hostinger

1. hPanel → **Websites** → your site → **File Manager** (or FTP).
2. Open **`public_html`** (or domain root).
3. Delete default `index.php` if present.
4. Upload **all files inside `dist/`** (not the `dist` folder itself):
   - `index.html`
   - `assets/`
   - `.htaccess`
   - `banners/` if present in dist

### 3. Domain SSL

Enable **SSL** in hPanel for `yourdomain.com` and `www`.

### 4. Test

- Open `https://yourdomain.com` — shop loads.
- Open DevTools → Network — API calls go to `https://api.yourdomain.com/api/...`
- Admin: `https://yourdomain.com/admin/login` (username `admin`; not linked in header by design).

---

## Part 3 — Checklist

| Item | Where |
|------|--------|
| `VITE_API_URL` | Build-time in `frontend` |
| `CORS_ORIGINS` | VPS `.env` — must match shop URL(s) |
| `OPENAI_API_KEY` | VPS `.env` only |
| Product images | Served from `https://api.yourdomain.com/uploads/...` |
| Change admin password | `/admin/settings` after go-live |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| CORS error in browser | Add exact shop URL (with `https://`) to `CORS_ORIGINS`, restart API |
| 404 on `/shop` refresh | Upload `.htaccess` from `frontend/public/` |
| Images broken | `VITE_API_URL` set at **build** time; rebuild and re-upload `dist` |
| Login works locally, not live | API URL wrong or CORS missing |

---

## Fly.io instead of VPS (short)

Use a Fly app with a **volume** mounted at `/data` for `hisab_easy.db` and `uploads/`. Set `DATABASE_URL` and same `CORS_ORIGINS`. Point `api.yourdomain.com` to Fly. Hostinger steps for `dist` stay the same.
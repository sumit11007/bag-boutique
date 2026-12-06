# Sneha's Bag Boutique (`bag-boutique`)

GitHub repository name: **`bag-boutique`**

E-commerce storefront for bags with **guest checkout**, **customer accounts**, **store admin**, and **super admin**.

## Features

- Public home page with **carousel banners** (offers, product ads), contact details, featured products
- Shop: grid/list, search, category & price filters, product details
- Cart + checkout (address on the go, COD or mock online pay)
- Optional customer register/login
- Admin: products (auto **bag codes** e.g. `SBB-…`), **AI chat** to add products from photo + plain language, **home banners carousel**, orders, profit dashboard, offline sales
- Super admin: list/create/deactivate store admins

## Environment (OpenAI)

Copy `.env.example` to `.env` in the **project root** (already gitignored):

```bash
cp .env.example .env
# Edit .env and set OPENAI_API_KEY=sk-...
```

The API reads this for admin **AI add** (product names from photos + your message) and to **replace photo backgrounds** with a cream/blush boutique studio look (`gpt-image-1` image edit). Without a key, the assistant still parses buy/sell prices locally but won't use GPT for naming or backgrounds.

Set `OPENAI_ENHANCE_PRODUCT_IMAGES=false` to skip background edits while keeping chat naming.

## Run locally

**One command (API on 8001 + shop on 5173):**

```bash
./run.sh
```

Or manually:

```bash
# 1. Backend
cd backend
pip install --break-system-packages -r requirements.txt   # or use Python 3.11–3.13 venv
PYTHONPATH=. python3 seed_boutique.py                    # fresh DB + demo data
PYTHONPATH=. uvicorn app.main:app --reload --port 8001

# 2. Frontend
cd frontend
npm install
npm run dev
```

Open **http://127.0.0.1:5173** (API proxied to **8001**).

## Admin access

Store admin login is at **`/admin/login`** (not linked from the public shop header).

| Role | Username | Default password |
|------|----------|------------------|
| Store admin | `admin` | `admin@123` |

Change the password under **Admin → Settings** after first login. Existing demo DBs are migrated from `sneha@example.com` to `admin` on API startup.

Super admin (optional): `super@example.com` / `super1234` at `/super`.

## Docker (local, AWS, or Oracle)

```bash
cp .env.example .env   # optional: OpenAI key
./docker-run.sh              # port 8080
./docker-run-port.sh 3000    # custom port (default 3000 if no arg)
# or: HTTP_PORT=3000 docker compose up --build -d
```

Shop at **http://localhost:8080** — API and uploads are proxied on the same host (no `VITE_API_URL` needed). Stop: `docker compose down`.

| Doc | Audience |
|-----|----------|
| [deploy/DOCKER.md](deploy/DOCKER.md) | Local Docker + generic VM |
| [deploy/AWS_DOCKER.md](deploy/AWS_DOCKER.md) | **Backend team — EC2 + Docker + HTTPS** |
| [deploy/SHARE_CONTAINERS.md](deploy/SHARE_CONTAINERS.md) | **Share images / pull & run for backend** |
| [deploy/GITHUB_ACTIONS.md](deploy/GITHUB_ACTIONS.md) | **CI, GHCR publish, optional SSH deploy** |

## Production (Hostinger + VPS)

See **[deploy/SPLIT_HOSTING.md](deploy/SPLIT_HOSTING.md)** for Hostinger Premium static shop + API on a VPS (`VITE_API_URL` + `CORS_ORIGINS`).

Customers: register at `/account/register` or checkout as guest.

## Routes

| URL | Purpose |
|-----|---------|
| `/` | Home + banner |
| `/shop` | Catalog |
| `/admin` | Store admin (after login at `/admin/login`) |
| `/super` | Super admin panel |

## Stack

FastAPI · SQLite · React · TypeScript · Tailwind CSS
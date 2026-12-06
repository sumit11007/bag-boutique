# Push to GitHub as `bag-boutique`

The project is a git repo on branch `main`. **`.env` is not committed** (only `.env.example`).

## 1. Create the repo on GitHub

1. Open [github.com/new](https://github.com/new)
2. Repository name: **`bag-boutique`**
3. **Private** recommended (shop + admin code)
4. Do **not** add README, .gitignore, or license (already in the project)
5. Create repository

## 2. Push from your machine

Replace `YOUR_GITHUB_USERNAME`:

```bash
cd /path/to/inventory-management
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/bag-boutique.git
git push -u origin main
```

SSH:

```bash
git remote add origin git@github.com:YOUR_GITHUB_USERNAME/bag-boutique.git
git push -u origin main
```

## 3. After push

- Clone on VPS: `git clone https://github.com/YOUR_GITHUB_USERNAME/bag-boutique.git`
- On server: copy `.env.example` → `.env` and set secrets there (never commit `.env`)
- Deploy: see [SPLIT_HOSTING.md](SPLIT_HOSTING.md)

## If `gh` is installed

```bash
gh repo create bag-boutique --private --source=. --remote=origin --push
```
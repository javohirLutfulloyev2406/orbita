# ORBITA — VPS Deployment Guide

ORBITA is a static React/Vite app (localStorage-only, no backend). It is served by its
own Nginx container, fully isolated from the existing **ZarFlow** stack on the same VPS.

- Container name: `orbita-web`
- Host port: `8081` → container port `80`
- Network: `orbita-net` (separate from ZarFlow's network)
- Ports 80 / 443 / 8080 / 5432 are never touched.

## 0. Prerequisite: SSH access to the VPS

Before any of this can run, you need SSH access as `ubuntu@79.76.117.34`.
See "Authorizing a new SSH key" below if you're getting `Permission denied (publickey)`.

## 1. First-time setup on the VPS

```bash
ssh ubuntu@79.76.117.34

# Check port 8081 is free (should print nothing)
sudo ss -ltnp | grep ':8081' || echo "8081 is free"

# Clone the repo (use your actual GitHub URL)
git clone https://github.com/javohirLutfulloyev2406/orbita.git ~/orbita
cd ~/orbita

# Build and start, in the background
docker compose build
docker compose up -d

# Confirm it's running and doesn't touch ZarFlow
docker ps --format '{{.Names}}\t{{.Ports}}'
```

You should see `orbita-web` on `0.0.0.0:8081->80/tcp`, alongside the untouched
`zarflow-web-1`, `zarflow-backend-1`, `zarflow-postgres-1` containers.

## 2. Verify

```bash
curl -I http://127.0.0.1:8081/
curl -s http://127.0.0.1:8081/ | head -20
```

From your own machine: open `http://79.76.117.34:8081` in a browser.

## 3. Updating after a GitHub push

### Option A — manual (always works)

```bash
ssh ubuntu@79.76.117.34
cd ~/orbita
git pull
docker compose build --pull
docker compose up -d
docker image prune -f
```

### Option B — automatic via GitHub Actions

This repo includes `.github/workflows/deploy.yml`, which SSHes into the VPS and
runs the same steps on every push to `main`.

To enable it, add these repository secrets (GitHub → Settings → Secrets and
variables → Actions → New repository secret):

| Secret         | Value                                      |
|----------------|---------------------------------------------|
| `VPS_HOST`     | `79.76.117.34`                               |
| `VPS_USER`     | `ubuntu`                                     |
| `VPS_PORT`     | `22`                                         |
| `VPS_SSH_KEY`  | Private key of a **dedicated deploy keypair** (see below) |

**Do not reuse your personal `id_ed25519`/`id_rsa` key for this.** Generate a
separate deploy keypair, add its public half to the VPS's
`~/.ssh/authorized_keys`, and paste the private half into `VPS_SSH_KEY`. That
way CI access can be revoked independently of your personal login.

```bash
# on your own machine, not on the VPS
ssh-keygen -t ed25519 -f ./orbita_deploy_key -N "" -C "orbita-ci-deploy"
# copy orbita_deploy_key.pub to the VPS's authorized_keys (see below)
# paste the contents of orbita_deploy_key (private) into the VPS_SSH_KEY secret
# then delete both local files
```

## 4. Rollback

```bash
cd ~/orbita
git log --oneline -5      # pick a commit to roll back to
git reset --hard <commit>
docker compose build --pull
docker compose up -d
```

## 5. Safety notes

- `docker-compose.yml` here defines its own `orbita-net` network and only the
  `orbita-web` container — it never references or depends on ZarFlow's compose
  project, containers, or network.
- Nothing in this stack touches ports 80, 443, 8080, or 5432.
- No command in this guide stops, restarts, or recreates any `zarflow-*` container.

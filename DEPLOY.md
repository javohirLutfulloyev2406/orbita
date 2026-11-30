# ORBITA — Deployment Guide

ORBITA is now a full-stack app: React/Vite frontend (Nginx), a Java 21 / Spring
Boot REST API, and its own PostgreSQL database — three containers, fully
isolated from the existing **ZarFlow** stack on the same VPS.

| Container         | Host port | Notes                                   |
|-------------------|-----------|------------------------------------------|
| `orbita-web`      | `8081`    | Nginx — serves the SPA, proxies `/api/`  |
| `orbita-backend`  | *(none)*  | Spring Boot API — reachable only from `orbita-web` over `orbita-net` |
| `orbita-postgres` | *(none)*  | Postgres 16 — reachable only from `orbita-backend`, own named volume |

Network: `orbita-net` (separate from ZarFlow's network). Ports 80 / 443 / 8080 / 5432
on the host are never touched — `orbita-backend` and `orbita-postgres` publish no
host port at all.

> **Status: this architecture has been built and verified locally (`docker compose build`,
> `mvn verify`, manual smoke test) but has NOT been deployed to the VPS yet.**
> See "Next deploy to the VPS" at the bottom for what that will involve.

## 0. Required environment variables

Copy `.env.example` to `.env` (same folder as `docker-compose.yml`) and fill in real
values. **`.env` must never be committed.**

| Variable | Used by | How to generate |
|---|---|---|
| `POSTGRES_DB` | postgres, backend | default `orbita` is fine |
| `POSTGRES_USER` | postgres, backend | pick anything |
| `POSTGRES_PASSWORD` | postgres, backend | `openssl rand -hex 24` |
| `ORBITA_INTERNAL_API_KEY` | backend, web | `openssl rand -hex 32` |
| `ORBITA_DEMO_EMAIL` | backend | default `demo@orbita.local` is fine |
| `ORBITA_DEMO_PASSWORD` | backend | any strong password |
| `ORBITA_DEMO_DISPLAY_NAME` | backend | optional, e.g. `Demo` |
| `ORBITA_BASIC_AUTH_USER` | web | pick anything, e.g. `orbita` |
| `ORBITA_BASIC_AUTH_HASH` | web | `openssl passwd -apr1 'choose-a-password'` — **the hash, not the raw password, and double every `$` as `$$`** (docker compose otherwise tries to interpolate it as its own variable syntax) |

## 1. Why there's both an internal key AND Basic Auth (read this once)

Real per-user login (Spring Security + JWT) is planned for the **next** phase. Until
then, two separate things protect the API so it is never an open, unauthenticated
endpoint on the public internet:

1. **`ORBITA_BASIC_AUTH_USER` / `ORBITA_BASIC_AUTH_HASH`** — a real HTTP Basic Auth
   prompt at the Nginx edge, in front of `/api/`. The browser asks for this once and
   caches it; this is the thing that actually stops an anonymous internet visitor.
2. **`ORBITA_INTERNAL_API_KEY`** — a second, separate secret that only `orbita-web`
   and `orbita-backend` know. Nginx attaches it to every request it proxies to the
   backend; the backend rejects anything without it. This is never sent to the
   browser and exists so the backend (which has no host port at all) still enforces
   real Spring Security authentication rather than trusting the network boundary alone.

Both pieces are needed. Removing either one would make this a bypass, which the
backend is explicitly built not to be.

## 2. Local development

```bash
# 1. Start just the database, for local backend development
docker compose up -d orbita-postgres

# 2. Run the backend directly (needs Java 21 + Maven; or use the Dockerfile)
cd backend
SPRING_PROFILES_ACTIVE=dev \
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/orbita \
ORBITA_DEMO_PASSWORD=dev-password \
mvn spring-boot:run

# 3. Run the frontend dev server (proxies /api to the backend — see vite.config.ts)
cd ..
npm run dev
```

Open `http://localhost:5173`. No Nginx/Basic Auth in this mode — the Vite dev
server stands in for it and only listens on localhost.

### Running the backend's test suite

```bash
cd backend
mvn verify
```

This runs unit tests, `@WebMvcTest` controller tests, and Testcontainers-backed
integration tests (spins up real, throwaway Postgres containers — Docker must be
running). `mvn package` (what the Dockerfile uses) only runs the fast unit/API
tests; the Testcontainers tests are named `*IT` and only run under `verify`.

## 3. Building and running the full stack locally

```bash
cp .env.example .env   # then fill in real values, see section 0
docker compose build
docker compose up -d
docker compose ps
```

Verify:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8081/          # 200
curl -u "$ORBITA_BASIC_AUTH_USER:<password>" http://localhost:8081/api/tasks   # []
curl http://localhost:8081/api/tasks                                     # 401 (no Basic Auth)
```

## 4. Next deploy to the VPS (not done yet)

When you're ready to actually deploy this to `79.76.117.34`:

```bash
ssh ubuntu@79.76.117.34
cd ~/orbita
git pull
# Create/update .env on the server — it is NOT in git, this step is manual
nano .env   # paste real values, see section 0
sudo docker compose build --pull
sudo docker compose up -d
sudo docker compose ps   # confirm orbita-postgres and orbita-backend are healthy
```

Confirm ZarFlow is untouched exactly as before (`zarflow-web-1`, `zarflow-backend-1`,
`zarflow-postgres-1` still `Up`), then check `http://79.76.117.34:8081` from a browser
— it will now prompt for the Basic Auth credentials before showing the API-backed app.

**`.github/workflows/deploy.yml` will need a `.env` file already present on the
server** (same manual step as above, done once) before automatic deploys can
run `docker compose up -d` successfully — the workflow itself doesn't create secrets.

### Rollback

```bash
cd ~/orbita
git log --oneline -5
git reset --hard <commit>
sudo docker compose build --pull
sudo docker compose up -d
```

## 5. Migrating data from an older, local-only install

If you (or someone) ran ORBITA before this backend existed, their data is sitting in
that browser's `localStorage`, not in Postgres. No automatic detection/migration is
built for this on purpose — a silent, automatic "found old data, importing it now"
step is exactly the kind of surprise this app's own design avoids elsewhere (see
"No silent changes" in the Architecture section of the README). Instead, reuse the
existing, explicit flow:

1. On the **old** build (still backed by localStorage): **Settings → Export backup**.
2. On the **new**, backend-connected build: **Settings → Import backup**, pick that file.
   This asks for confirmation before replacing anything, exactly like it always has.

## 6. Safety notes

- `docker-compose.yml` defines its own `orbita-net` network; `orbita-backend` and
  `orbita-postgres` publish **no host port** — only `orbita-web` does (`8081`, unchanged).
- Nothing in this stack touches ports 80, 443, 8080, or 5432 on the host.
- `orbita-postgres` is a completely separate PostgreSQL instance and volume from
  ZarFlow's — no shared database, no shared credentials.
- No command in this guide stops, restarts, or recreates any `zarflow-*` container.

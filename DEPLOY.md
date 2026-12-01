# ORBITA — Deployment Guide

ORBITA is a full-stack app: React/Vite frontend (Nginx), a Java 21 / Spring
Boot REST API, and its own PostgreSQL database — three containers, fully
isolated from the existing **ZarFlow** stack on the same VPS. Authentication
is Google Sign-In (OIDC) — every account is a real, individual Google-linked
account; there is no username/password system.

| Container         | Host port | Notes                                   |
|-------------------|-----------|------------------------------------------|
| `orbita-web`      | `8081`    | Nginx — serves the SPA, proxies `/api/`, `/oauth2/`, `/login/` |
| `orbita-backend`  | *(none)*  | Spring Boot API — reachable only from `orbita-web` over `orbita-net` |
| `orbita-postgres` | *(none)*  | Postgres 16 — reachable only from `orbita-backend`, own named volume |

Network: `orbita-net` (separate from ZarFlow's network). Ports 80 / 443 / 8080 / 5432
on the host are never touched — `orbita-backend` and `orbita-postgres` publish no
host port at all.

> **Status: built and verified locally (`docker compose build`, `mvn verify`,
> manual smoke test) but NOT deployed to the VPS yet.** See "Next deploy to
> the VPS" below for what that will involve.

## 0. Required environment variables

Copy `.env.example` to `.env` (same folder as `docker-compose.yml`) and fill in real
values. **`.env` must never be committed.**

| Variable | Used by | How to generate |
|---|---|---|
| `POSTGRES_DB` | postgres, backend | default `orbita` is fine |
| `POSTGRES_USER` | postgres, backend | pick anything |
| `POSTGRES_PASSWORD` | postgres, backend | `openssl rand -hex 24` |
| `GOOGLE_CLIENT_ID` | backend | from Google Cloud Console — see section 1 |
| `GOOGLE_CLIENT_SECRET` | backend | from Google Cloud Console — see section 1. **Never put this in frontend code or commit it.** |
| `ORBITA_COOKIE_SECURE` | backend | leave unset (defaults to `true`) once behind HTTPS; set to `false` only while genuinely HTTP-only — see section 2 |

## 1. Google Cloud Console setup (exact steps)

You need one OAuth 2.0 Client ID per environment that has a different origin
(e.g. one for `http://localhost:8081` while developing, one for your real
production domain). You can also register both origins/redirect URIs on the
**same** client if you prefer managing only one.

1. Go to <https://console.cloud.google.com/> and sign in.
2. Create a project (or pick an existing one) from the project selector at the top.
3. In the left menu: **APIs & Services → OAuth consent screen**.
   - **User type:** `External` (unless you have a Google Workspace org and want
     to restrict sign-in to it, in which case `Internal`).
   - Fill in **App name** (e.g. `ORBITA`), **User support email**, and
     **Developer contact information**. Save and continue through the Scopes
     step without adding anything extra — this app only needs the default
     `openid`, `profile`, `email` scopes, which don't require Google's
     sensitive-scope verification process.
   - On **Test users** (while the app's Publishing status is "Testing"), add
     your own Google account(s) — only these accounts can sign in until you
     publish the app. Click **Publish App** later to allow any Google account.
4. **APIs & Services → Credentials → + Create Credentials → OAuth client ID**.
   - **Application type:** `Web application`.
   - **Name:** anything, e.g. `ORBITA web`.
   - **Authorized JavaScript origins** — add the origin only (scheme + host +
     port, no path, no trailing slash):
     - `http://localhost:8081` (local Docker testing)
     - `https://your-real-domain.com` (production)
   - **Authorized redirect URIs** — add the exact callback path Spring
     Security listens on (`/login/oauth2/code/google`):
     - `http://localhost:8081/login/oauth2/code/google`
     - `https://your-real-domain.com/login/oauth2/code/google`
   - Click **Create**.
5. Copy the **Client ID** and **Client secret** shown in the dialog. Put them
   in `.env` as `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`. The secret is a
   backend-only environment variable — it is never sent to, or readable by,
   the browser.

If you ever change domains, go back to the client's **Edit** page and add the
new origin/redirect URI — you don't need a new client.

## 2. How authentication actually works here

- **Sign-in:** the frontend's "Continue with Google" button is a full-page
  redirect to `/oauth2/authorization/google` (not a fetch call). Spring
  Security's OAuth2 client handles the whole exchange with Google and lands
  back on `/login/oauth2/code/google`.
- **Identity:** accounts are keyed by Google's verified `sub` claim (the
  subject), never by email — see `GoogleOidcUserService`. First sign-in
  creates a new, **empty** account (no demo data is ever auto-attached);
  returning sign-ins resolve to the same account and refresh its
  email/name/picture from Google.
- **Session:** a standard server-side session, via an `HttpOnly`,
  `SameSite=Lax` cookie. In the `prod` profile the cookie is also marked
  `Secure` by default — see "HTTPS and the session cookie" just below.
  There is no JWT or token stored in `localStorage` anywhere in the frontend.
- **CSRF:** a non-`HttpOnly` `XSRF-TOKEN` cookie is set on every API response;
  the frontend reads it and echoes it back as an `X-XSRF-TOKEN` header on
  every mutating request (`src/services/storage.ts`). This only works
  because the frontend and API are same-origin (both behind Nginx on the
  same port) — see `nginx.conf`.
- **Authorization:** every domain endpoint resolves the current user from the
  session (`@AuthenticationPrincipal OrbitaUserDetails`, never a client-sent
  `userId`) and every repository query is scoped to that id
  (`AbstractCrudService`/`UserScopedRepository`) — one account can never read,
  update, or delete another's data. Unauthenticated or expired-session
  requests to any `/api/**` endpoint get a `401 application/json` response,
  not a redirect — the frontend treats that as "please sign in again."

### HTTPS and the session cookie

A `Secure` cookie is **silently dropped by the browser** if it's delivered over
plain HTTP — not rejected with an error, just never stored. If this deployment
is only reachable over `http://` (no domain, no TLS yet — e.g. the current
`http://79.76.117.34:8081` setup), leaving the cookie `Secure` means sign-in
*appears* to succeed (Google redirects back fine) but the browser throws the
session cookie away, so the very next request looks unauthenticated again.

- **Set `ORBITA_COOKIE_SECURE=false`** in `.env` for a deployment that's
  genuinely HTTP-only. This is a real trade-off, not a free lunch: the session
  cookie (and the CSRF cookie) travel in the clear and are interceptable on
  the network, same as any other plaintext HTTP traffic.
- **The moment you put a domain + TLS in front of this** (e.g. a reverse proxy
  terminating HTTPS, or Nginx extended with a certificate), remove
  `ORBITA_COOKIE_SECURE` from `.env` (or set it to `true`) and redeploy —
  don't leave it on `false` any longer than necessary.

## 3. Local development

```bash
# 1. Start just the database, for local backend development
docker compose up -d orbita-postgres

# 2. Run the backend directly (needs Java 21 + Maven; or use the Dockerfile).
#    Without real Google credentials the app still starts (dev profile uses
#    placeholders) but clicking "Continue with Google" will fail at Google's
#    side — set real values below to actually test sign-in locally.
cd backend
SPRING_PROFILES_ACTIVE=dev \
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/orbita \
GOOGLE_CLIENT_ID=<your dev client id> \
GOOGLE_CLIENT_SECRET=<your dev client secret> \
mvn spring-boot:run

# 3. Run the frontend dev server (proxies /api, /oauth2, /login to the backend
#    — see vite.config.ts, including the one-time CSRF-cookie nudge)
cd ..
npm run dev
```

Open `http://localhost:5173`. Google's authorized redirect URI must match
where the backend is actually reachable — for the dev server's proxy setup
that's still `http://localhost:8080/login/oauth2/code/google` (the backend's
own port), so register that redirect URI too if you test sign-in this way;
testing against the full Docker stack on `:8081` (section 4) is closer to
production and only needs the `:8081` URI from section 1.

### Running the backend's test suite

```bash
cd backend
mvn verify
```

Runs unit tests (incl. `GoogleOidcUserService`'s find-or-create logic),
`@WebMvcTest` controller tests (incl. that `/api/**` rejects unauthenticated
and expired-session requests, and that logout requires a valid CSRF token —
using Spring Security Test's `oidcLogin()` support), and Testcontainers
integration tests against real Postgres. `mvn package` (what the Dockerfile
uses) only runs the fast unit/API tests; the Testcontainers ones are named
`*IT` and only run under `verify`.

## 4. Building and running the full stack locally

```bash
cp .env.example .env   # then fill in real values, see sections 0-1
docker compose build
docker compose up -d
docker compose ps
```

Verify:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8081/        # 200 (SPA)
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8081/api/auth/me  # 401 (no session)
```

Signing in has to happen in an actual browser (it's a real redirect dance
with Google) — open `http://localhost:8081`, which redirects you to
`/login`, click **Continue with Google**, and you should land back on the
Dashboard signed in.

## 5. Next deploy to the VPS (not done yet)

When you're ready to actually deploy this to `79.76.117.34`:

```bash
ssh ubuntu@79.76.117.34
cd ~/orbita
git pull
# Create/update .env on the server — it is NOT in git, this step is manual
nano .env   # paste real values, see sections 0-1
sudo docker compose build --pull
sudo docker compose up -d
sudo docker compose ps   # confirm orbita-postgres and orbita-backend are healthy
```

Before this works, make sure:
- Google Cloud Console has `https://<your-domain>` as an authorized origin and
  `https://<your-domain>/login/oauth2/code/google` as an authorized redirect URI.
- The server is actually reachable over **HTTPS** at that domain (the `prod`
  profile marks the session cookie `Secure`, so it won't be sent over plain
  HTTP — put a TLS-terminating reverse proxy or load balancer in front of
  `orbita-web`, or extend `nginx.conf` with your own certificate, before
  relying on this in production).

Confirm ZarFlow is untouched exactly as before (`zarflow-web-1`, `zarflow-backend-1`,
`zarflow-postgres-1` still `Up`), then sign in from a browser at your domain.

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

## 6. Migrating data from an older, local-only install

If you (or someone) used ORBITA before accounts existed, their data is sitting
in that browser's `localStorage`, not tied to any account. After signing in
for the first time, if ORBITA finds that kind of leftover data **and** the new
account is still empty, it shows a one-time banner offering to import it —
accepting or dismissing it is remembered per account+browser, so it's never
asked again (`src/features/onboarding/LocalDataImportBanner.tsx`). This never
runs automatically without asking, and never overwrites an account that
already has data of its own.

The original manual path (**Settings → Export backup** on one install,
**Settings → Import backup** on another) still works too, e.g. to move data
between two different accounts or devices.

## 7. Safety notes

- `docker-compose.yml` defines its own `orbita-net` network; `orbita-backend` and
  `orbita-postgres` publish **no host port** — only `orbita-web` does (`8081`, unchanged).
- Nothing in this stack touches ports 80, 443, 8080, or 5432 on the host.
- `orbita-postgres` is a completely separate PostgreSQL instance and volume from
  ZarFlow's — no shared database, no shared credentials.
- No command in this guide stops, restarts, or recreates any `zarflow-*` container.
- `GOOGLE_CLIENT_SECRET` lives only in the backend container's environment —
  it is never referenced by, or shipped to, the frontend bundle.

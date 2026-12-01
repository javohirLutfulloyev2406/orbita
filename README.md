# ORBITA

**Your Life. Your Direction.**

ORBITA is a personal life management system. It is not just a to-do list: it connects what you want to achieve this year with what you do today, and helps you look back on it.

It is built around four pillars:

| Pillar | Where it lives in the app |
|---|---|
| **Plan** — decide what matters | Planning (day / week / month / year), Goals, All tasks |
| **Act** — execute and record | My Day, Activities, Inbox |
| **Track** — see progress and consistency | Habits, Analytics |
| **Reflect** — learn from each day | Journal (entries, daily reflections, life memories) |

This is the first release: a local-first web app that runs entirely in your browser. There is no server, no account and no login. Your data never leaves your device.

---

## Contents

1. [Quick start (Windows 11)](#quick-start-windows-11)
2. [Features and modules](#features-and-modules)
3. [Tech stack](#tech-stack)
4. [Prerequisites](#prerequisites)
5. [Installation](#installation)
6. [Running locally](#running-locally)
7. [Building and previewing the production version](#building-and-previewing-the-production-version)
8. [Installing ORBITA as an app (PWA)](#installing-orbita-as-an-app-pwa)
9. [Where your data is stored](#where-your-data-is-stored)
10. [Resetting demo data](#resetting-demo-data)
11. [Project structure](#project-structure)
12. [Architecture](#architecture)
13. [Backend](#backend)
14. [Known limitations](#known-limitations)
15. [Troubleshooting](#troubleshooting)

---

## Quick start (Windows 11)

1. Install **Node.js 20 LTS** from <https://nodejs.org> (the default installer options are fine).
2. Extract the ORBITA ZIP, for example to `C:\Projects\orbita`.
3. Open **Command Prompt** (or Windows Terminal) and run:

```bat
cd C:\Projects\orbita
npm install
npm run dev
```

4. Open **<http://localhost:5173>** in Google Chrome.

If port 5173 is busy, Vite automatically picks the next free port and prints the exact URL in the terminal (for example `http://localhost:5174`). Use the URL it prints.

To stop the server, press `Ctrl + C` in the terminal.

---

## Features and modules

On the very first launch ORBITA creates realistic demo data so you can see how everything fits together. All demo data is editable and deletable, and every number in the app (percentages, streaks, charts) is calculated from the data, never hardcoded.

### Dashboard
The command center. A greeting based on the time of day, today's date, a short context-aware message, and today's progress drawn as an orbit ring (for example *38% — 3/8 tasks*). It also shows:
- **Main focus** ("eat that frog") with Start / Pause / Complete.
- **Quick actions:** Add task, Create goal, Write journal, Log habit, Add activity, Quick capture.
- **Today's plan** with checkboxes, category, priority, time and estimate; open tasks are listed first.
- **Habits today** with one-tap check-in.
- **This week:** a completion chart from Monday to Sunday.
- **Goals:** this month's goals and a preview of the year.
- **Bonus activities, Tomorrow's plan, and the latest Journal entry.**

The welcome area adapts to the time of day: *review today's plan* in the morning, *open My Day* during the day, and *reflect on today / plan tomorrow* in the evening.

### My Day
The daily workspace:
- Progress, and the main focus (choose or change it from today's tasks).
- Tasks grouped into **Morning, Afternoon, Evening, Anytime**. Each group has an inline "type and press Enter" quick-add.
- Completed tasks, collapsible.
- **From earlier days:** open tasks from previous days, with *Move all to today* or a per-task move. Nothing is moved automatically.
- Habits, bonus activities, the daily reflection, and a Tomorrow shortcut. In the evening you also get *Move unfinished to tomorrow* (with confirmation).

### Planning
- **Day:** plan any date. Navigate between days, add tasks per time block, carry over open tasks from the previous day, and pull tasks in from the unscheduled list. For past days you can review the original plan, including tasks that were *moved away* and where they went.
- **Week:** navigate between weeks and see the week's completion %. Add weekly goals, and add tasks to the week's list. Assign a task to a day by **drag-and-drop** (desktop), the *Assign…* dropdown, or the calendar button. Each of the 7 days has its own column with quick-add.
- **Month:** a calendar with per-day progress and main focus, a task list for the selected day, the top three monthly goals, milestones due this month (toggle them directly), important upcoming tasks, and month progress.
- **Year:** a strategic roadmap. Each yearly goal appears as a bar across the 12 months, with milestone markers (click to complete), the monthly/weekly goals that feed it, a "today" line, and a summary of the life areas your goals point toward.

### Goals
Yearly, monthly and weekly goals, each with a title, description, category, start and target date, priority, status (*Not started, In progress, Completed, On hold, Cancelled*), progress, milestones and related tasks. Monthly and weekly goals can roll up into a yearly goal. Progress is calculated from milestones when a goal has them, and set manually when it doesn't. You can filter by type, status and life area. The detail panel shows milestones, supporting goals and linked tasks.

### Habits
Create, edit, archive (history is kept), restore and delete habits. Habits can be **daily** or **N times per week** (for example *Exercise 3× per week*). Each habit shows a check-in strip for the current week, its count for the week against the target, a streak (days for daily habits, weeks-meeting-target for weekly ones), its consistency over the last 4 weeks, and an 18-week **calendar heatmap** (click any past day to log or unlog it). The language is neutral throughout: no "missed" or "broken streak" messages.

### Journal
- **Daily journal:** free-form writing in a distraction-free editor, with title, date, category and tags.
- **Daily reflection:** mood (emoji), energy level 1–5, biggest achievement, what could be better, what I learned, and tomorrow's focus. There is one reflection per day; saving again updates it.
- **Life memories:** important events with title, description, date, category, tags and an optional photo. The photo is compressed and stored locally.
- **Timeline:** entries grouped by month. You can search, filter by type, category, tag and date range, and use a mini-calendar (dots mark days with entries; click a day to filter). Open, edit and delete entries in a reader panel.

Journal text is never shown in analytics.

### Activities
These record useful things you did outside the plan: title, description, date, category and optional duration. They are grouped by day, with search, category and period filters and weekly totals. **Activities never affect planned-task completion.**

### Analytics
Completion % for today, this week and this month; bonus activities; and habit consistency. It also shows a planned vs completed vs bonus chart (7 / 30 / 90 days; the 90-day view is bucketed by week), the weekly chart, planned tasks by life area, consistency per habit, and goal progress.

### Inbox / Quick capture
Capture anything in a few seconds: a task idea, a thought, an idea, something to remember or a future project. Quick capture is available from the sidebar, the dashboard, the mobile **+** button, or **Alt + N** anywhere. Later, turn each item into a **Task, Goal, Journal entry or Activity** (a pre-filled form opens), mark it as handled, or delete it. Sorted items can be restored to the Inbox or cleared.

### All tasks
Every task, grouped into *Earlier / Today / Tomorrow / Upcoming / No date*, with Open / Completed / All views, search, and category and priority filters.

### Settings
Everything is saved locally:
- **Profile:** display name.
- **Theme:** Light, Dark or Match system.
- **Language:** English for now; the setting is structured for more languages later.
- **Week start day, date format and time format** (24h/12h).
- **Prompt preferences:** the morning planning prompt, evening reflection prompt, open-task reminders, habit check-ins, and when "evening" starts.
- **Defaults for new tasks:** time of day, category and estimate.
- **Install-as-app** button.
- **Data:** export backup (JSON), import backup, reset to demo data, clear all data, and storage usage.

### Across the whole app
- **Search** (top bar, or **Ctrl + K**) across tasks, goals, habits, journal, activities and inbox.
- **Notifications** (bell icon): in-app prompts calculated when you open ORBITA. These cover open tasks from earlier days, choosing a main focus, the evening reflection, planning tomorrow, habits left and Inbox items. They are not push notifications.
- **Light and dark themes** that persist after a refresh.
- **Responsive layout:**
  - **Desktop:** a sidebar grouped by the four pillars.
  - **Mobile:** a bottom navigation bar (Home, My Day, Planning, Journal, More), a floating **+** button for adding anything, a "More" sheet, and bottom-sheet forms.
- **No dead buttons:** every visible control does something real.

---

## Tech stack

| Area | Choice |
|---|---|
| UI | React 18 + TypeScript 5 (strict mode, no `any` in app code) |
| Build tool | Vite 5 |
| Styling | Tailwind CSS 3 with a CSS-variable design-token system (light and dark) |
| Components | Custom component library in `src/components/ui` (Button, Card, Modal, Drawer, Dropdown, Tabs, Calendar, Toasts, Confirm dialog, Empty states, Progress…) |
| Icons | Lucide React |
| Routing | React Router 6 |
| Charts | Recharts |
| Font | Inter (self-hosted via `@fontsource-variable/inter`, so it works offline) |
| Persistence | REST API (business data) via a repository/service layer; `localStorage` only for UI preferences (theme, etc.) |
| Backend | Java 21, Spring Boot 3.3, Spring Data JPA, Spring Security, Flyway — see `backend/` and [DEPLOY.md](./DEPLOY.md) |
| Authentication | Google Sign-In (OIDC) via Spring Security's OAuth2 client; server-side session cookie, cookie-based CSRF |
| Database | PostgreSQL 16, its own Docker volume, never shared with other apps on the same host |
| PWA | Web App Manifest + hand-written service worker |

**Note on shadcn/ui:** the brief allowed "shadcn/ui where appropriate." Rather than pulling in Radix UI and the shadcn CLI, the UI kit is written in the same style (Tailwind + `clsx` + `tailwind-merge`, composable primitives). This keeps the dependency list short. You can adopt shadcn/ui components later without conflicts.

---

## Prerequisites

| Software | Version | Notes |
|---|---|---|
| **Node.js** | 18.18 or newer (**20 LTS recommended**) | <https://nodejs.org>, which includes npm |
| **npm** | 9 or newer | installed with Node.js |
| **Google Chrome** | recent version | any modern Chromium browser also works |

Check your versions:

```bat
node -v
npm -v
```

For **frontend-only** work (UI, pages, components) you only need Node — `npm run dev`
proxies API calls to whatever backend is configured in `vite.config.ts`. To run the
**full stack** locally (frontend + API + database), you'll also need Java 21,
Maven, and Docker — see [DEPLOY.md](./DEPLOY.md).

---

## Installation

```bat
cd C:\Projects\orbita
npm install
```

This downloads the dependencies listed in `package.json`, using the exact versions locked in `package-lock.json`, into a `node_modules` folder. It takes 1–2 minutes the first time and needs an internet connection only for this step.

---

## Running locally

```bat
npm run dev
```

Open **<http://localhost:5173>** in Chrome.

The dev server reloads automatically when you change source files. It deliberately does **not** run the service worker, so you always see fresh code.

Other useful commands:

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server at <http://localhost:5173> |
| `npm run typecheck` | Run the TypeScript type check only |
| `npm run build` | Type-check, then create the optimized production build in `dist/` |
| `npm run preview` | Serve the production build at <http://localhost:4173> |

---

## Building and previewing the production version

```bat
npm run build
npm run preview
```

Open **<http://localhost:4173>** in Chrome.

`npm run build` first runs the TypeScript compiler (the build fails if there are type errors), then bundles the app into `dist/`. The `dist/` folder is a fully static website, so you can host it on any static host (Netlify, Vercel, GitHub Pages, Nginx, IIS…). If you host it in a sub-folder or on a server without a single-page-app fallback, configure the server to serve `index.html` for unknown paths.

---

## Installing ORBITA as an app (PWA)

The service worker is active only in the **production build**, so install from the preview server:

1. Run `npm run build`, then `npm run preview`.
2. Open <http://localhost:4173> in Chrome.
3. Install it in one of these ways:
   - Click the **install icon** at the right end of the address bar.
   - Open the Chrome menu **⋮ → Cast, save and share → Install page as app**.
   - Go to **Settings → Install app → Install ORBITA** inside the app.
4. ORBITA opens in its own window and appears in the Start menu. You can pin it to the taskbar.

On **Android Chrome**, open the deployed URL and choose **Add to Home screen** / **Install app**. Installing on a phone requires serving the app over HTTPS from a real host (or opening it on the same machine via `localhost`).

**About the installed app:**
- Installing takes a snapshot of how to load the app. It still needs the preview server (or a hosted copy) to be reachable the first time.
- After that, the app shell is cached, so ORBITA opens and works offline.
- Your data is always local in any case.

Important: an installed app at `localhost:4173` uses that address's own storage. See the next section.

---

## Where your data is stored

**Business data** (tasks, plan items, goals, milestones, habits, habit logs, journal,
reflections, activities, inbox) is persisted through the REST API into **PostgreSQL**
— see `backend/` and [DEPLOY.md](./DEPLOY.md) for the schema and how to run it.

**UI preferences only** stay in your browser's `localStorage`:

| Key | Contents |
|---|---|
| `orbita:settings` | Display name, theme, date/time format, notification toggles, defaults |
| `orbita:importHandled:<userId>` | Marker meaning "the one-time local-data import was already offered/handled for this account on this browser" |

You can see these in Chrome under **DevTools (F12) → Application → Local Storage**.
Business data is visible instead via the API, e.g. `GET /api/tasks`.

Things to know:
- **Every sign-in is a real, individual account**, identified by your Google
  account (see "Backend" below) — nobody shares another person's data.
- A brand-new account always starts **empty** — demo data is never attached
  automatically; use **Settings → Your data → Reset to demo data** if you want it.
- **Settings → Export backup / Import backup** still work exactly as before — they
  read/write through the API instead of localStorage, so a backup moves data
  between *accounts* (or devices), not just between browser profiles.

---

## Resetting demo data

Go to **Settings → Your data**:
- **Reset to demo data:** replaces everything with fresh sample data (dated relative to today).
- **Clear all data:** deletes everything for a completely clean start.

Both ask for confirmation. There's no automatic reset — a cleared or new account
simply stays empty until you choose one of these.

---

## Project structure

```
orbita/
├─ index.html                  App shell; applies the saved theme before first paint (no flash)
├─ package.json                Scripts and dependencies
├─ package-lock.json           Exact dependency versions (includes Windows binaries)
├─ vite.config.ts              Vite config: "@" path alias, ports, vendor chunk splitting
├─ tailwind.config.js          Design tokens mapped to CSS variables
├─ postcss.config.js
├─ tsconfig.json               Strict TypeScript
├─ public/
│  ├─ manifest.webmanifest     PWA manifest (name, icons, standalone, theme color, shortcuts)
│  ├─ sw.js                    Service worker (app-shell + asset caching)
│  └─ icons/                   App icons: 192, 512, maskable 512, Apple touch, SVG
└─ src/
   ├─ main.tsx                 Entry point: fonts, styles, service worker registration
   ├─ app/
   │  ├─ App.tsx               Provider tree
   │  ├─ router/               Route table (all pages)
   │  ├─ providers/            UIProvider (toasts, confirm), FormsProvider (global create/edit forms)
   │  └─ registerSW.ts         Registers the service worker in production only
   ├─ components/
   │  ├─ layout/               AppLayout, Sidebar, Topbar, MobileNav
   │  ├─ ui/                   Reusable primitives (Button, Card, Field, Overlay, Dropdown, Tabs, Progress, MonthCalendar, Misc)
   │  └─ shared/               Domain components (TaskItem, GoalCard, HabitRow, ActivityItem, QuickAdd, RescheduleMenu, WeekBars, pickers, Logo)
   ├─ features/                One folder per module: pages plus their forms
   │  ├─ auth/                 LoginPage, GoogleIcon
   │  ├─ onboarding/           LocalDataImportBanner (one-time legacy-data import prompt)
   │  ├─ dashboard/  myday/  planning/  tasks/  goals/  habits/
   │  ├─ journal/  activities/  analytics/  inbox/  settings/  search/
   ├─ services/                Persistence and domain logic (no React)
   │  ├─ storage.ts            Repository interface + LocalRepository (localStorage) + RestRepository (API, active) + CSRF-aware fetch
   │  ├─ repositories.ts       The ONE place that chooses the storage implementation
   │  ├─ legacyLocalData.ts    Reads pre-backend localStorage data for the import banner
   │  ├─ taskService.ts  planningService.ts  goalService.ts  habitService.ts
   │  ├─ journalService.ts (journal + reflections)  activityService.ts  inboxService.ts
   │  ├─ settingsService.ts  dataService.ts (load / export / import / reset)
   │  └─ seed.ts               Demo data generator (explicit "Reset to demo data" only)
   ├─ store/                   AuthProvider (session), DataProvider (app state + actions), SettingsProvider (settings + theme)
   ├─ hooks/                   useToday, useFormat, useNotifications, useThemeColors, useInstallPrompt
   ├─ types/                   All data models (Task, PlanItem, Goal, Habit, JournalEntry, …)
   ├─ utils/                   Dates, metrics (progress, streaks, consistency), ids, image compression
   ├─ constants/               Categories, priorities, time blocks, moods, statuses, navigation
   └─ styles/index.css         Tailwind layers and light/dark design tokens

backend/                       Spring Boot REST API — see "Backend" below and DEPLOY.md
├─ pom.xml
├─ Dockerfile
└─ src/main/java/uz/orbita/backend/
   ├─ common/                  BaseEntity, AbstractCrudService (generic CRUD + patch-merge), exception handling
   ├─ security/                OrbitaUserDetails (OidcUser wrapper), GoogleOidcUserService (find-or-create by Google sub)
   ├─ config/                  SecurityConfig (OAuth2 login, session, CSRF)
   └─ domain/                  One package per module: task, planitem, goal, milestone, habit,
                                habitlog, journal, reflection, activity, inbox, user, auth (/api/auth/me,
                                logout), data (bulk replace-all)
```

---

## Architecture

### Layers

```
Pages & components (features/*, components/*)
        │  call actions, read state
        ▼
Store (store/DataProvider.tsx)
        │  calls services; after each change, re-reads only the collections it touched
        ▼
Domain services (services/*Service.ts)
        │  business rules: move-with-history, main-focus rules, cascades, one reflection per day…
        ▼
Repository interface (services/storage.ts)
        │
        ▼
RestRepository (Spring Boot API, backend/)   ← active
LocalRepository (localStorage)               ← still in storage.ts, unused by default
```

UI components never touch the network or `localStorage` directly — only `RestRepository`
does, behind the exact same `Repository<T>` interface `LocalRepository` always implemented.
Switching from one to the other (`src/services/repositories.ts`) required no changes to
any page, domain service, or component.

### Key domain decisions

- **A task is separate from its placement in a day.**
  - A `Task` is *what* to do.
  - A `PlanItem` is *when*: `taskId` + `date` + times + order.
  - Moving a task marks the old `PlanItem` as `MOVED` (with `movedTo`) and creates a new `ACTIVE` one (with `movedFrom`). The original plan is never destroyed; Daily Planning shows "Originally planned here" for past days.
- **The main focus belongs to the day, not the task**, so it is stored on `PlanItem.isMainFocus`. `Task.isMainFocus` is kept in sync as a convenience mirror. Each day can have at most one main focus.
- **Progress** = completed planned tasks ÷ planned tasks for the period (cancelled and archived tasks are excluded). Bonus activities are never counted.
- **Goal progress** comes from milestones when the goal has them; otherwise from the manual value.
- **Habit logs** are one record per habit per day; un-logging deletes the record.
- **No silent changes:** overdue and unfinished tasks are only moved when you press a button.

---

## Backend

**Java 21, Spring Boot 3.3, Spring Security, Spring Data JPA, PostgreSQL 16, Flyway** — lives
in `backend/`. Full setup, environment variables, and deployment are in [DEPLOY.md](./DEPLOY.md);
this section covers how it's put together.

- **Schema:** one Flyway migration per module (`backend/src/main/resources/db/migration`,
  `V1`–`V7`), with a `users` table (keyed by Google's verified `sub`, never email —
  see Authentication below) and a `user_id` column on every other table, enforcing
  real multi-user isolation at the database level.
  `goal.parent_goal_id`, `task.goal_id`, `plan_item.task_id`, `goal_milestone.goal_id`,
  and `habit_log.habit_id` are `DEFERRABLE INITIALLY DEFERRED` foreign keys, which is
  what lets `POST /api/data/replace-all` (backing demo-reset/clear-all/import) safely
  wipe and reinsert all 10 tables in one transaction regardless of insert order.
- **Generic CRUD layer:** `common/AbstractCrudService<T>` mirrors `LocalRepository<T>`
  on the frontend — `list/get/create/createMany/update/remove/replaceAll`, all scoped
  to the authenticated user (`findByIdAndUserId`, never a raw `findById`). `update`
  applies a true partial merge (Jackson `readerForUpdating` on the managed entity) so
  a `PATCH` with just `{ "title": "..." }` touches only that field, matching the
  frontend's `Partial<T>` semantics exactly. Each of the 10 modules is a thin
  entity + repository + DTO + mapper + controller on top of this.
- **REST surface:** `GET/POST /api/{resource}`, `GET/PATCH/DELETE /api/{resource}/{id}`,
  `POST /api/{resource}/batch`, `PUT /api/{resource}` (replace-all for that resource),
  for `tasks, plan-items, goals, milestones, habits, habit-logs, journal, reflections,
  activities, inbox`, plus `POST /api/data/replace-all` for the bulk case above.
- **Authentication:** Google Sign-In (OpenID Connect) via Spring Security's OAuth2
  client — see "How authentication actually works here" in [DEPLOY.md](./DEPLOY.md)
  for the full picture, and section 1 there for exact Google Cloud Console setup
  steps. In short: `GoogleOidcUserService` resolves accounts by Google's verified
  `sub` claim (never email), creating a new empty account on first sign-in and
  matching the same account on every return. Sessions are a server-side, `HttpOnly`,
  `SameSite=Lax` cookie (`Secure` in production) — there is no token or password in
  `localStorage` anywhere. CSRF is a cookie-based token the frontend echoes back as
  a header on mutating requests (`src/services/storage.ts`). Every domain endpoint
  resolves the current user from the session, never from anything the client sends,
  so one account can never read, write, or delete another's data.
- **Testing:** `cd backend && mvn verify` runs unit tests (service logic, and
  `GoogleOidcUserService`'s find-or-create/returning-user logic), `@WebMvcTest`
  controller tests (unauthenticated/expired-session requests rejected, CSRF enforced
  on logout, an authenticated request resolves to the right user — using Spring
  Security Test's `oidcLogin()` support), and Testcontainers-backed integration tests
  against real PostgreSQL (schema/cascade/unique-constraint behavior, cross-user
  isolation, and the `replace-all` atomicity above). `mvn package` (what the Docker
  build runs) only runs the fast tests — the Testcontainers ones are named `*IT` and
  need a Docker daemon, so they're reserved for `mvn verify` / CI.

---

## Known limitations

- **Google accounts only.** Sign-in is Google OIDC; there's no username/password
  system and no other identity providers yet (see "Backend" above).
- **Prompts are in-app, not push.** The morning, evening and habit prompts appear when you open ORBITA; they don't pop up while it's closed.
- **Drag-and-drop on Weekly Planning works with a mouse only.** On touch screens, use the *Assign…* dropdown or the calendar button (same result).
- **English only.** The language setting is in place, but no other languages yet.
- **Offline support covers the app shell only** (production build): the static shell
  opens offline after the first visit, but business data (tasks, goals, etc.) needs
  the API reachable — there is no offline queue/background sync yet.
- **Search uses simple substring matching** — no fuzzy search.
- **Not in this release, by design (per the MVP scope):** AI features, natural-language input, real multi-user authentication, payments, push notifications, Google Calendar, Pomodoro and time tracking, finance management.
- **The charts library (Recharts) is the largest download** (about 106 KB gzipped). It is split into its own cached chunk.

---

## Troubleshooting

**PowerShell says "running scripts is disabled on this system" when running `npm`.**
Use **Command Prompt** instead, or run `npm.cmd install` / `npm.cmd run dev`. Alternatively, allow local scripts once (as your user):

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

**`'npm' is not recognized`.** Node.js isn't installed or the terminal was opened before installing it. Install Node.js 20 LTS, then open a **new** terminal.

**Port already in use.** Vite picks the next free port and prints the URL; use that one. You can also choose a port: `npm run dev -- --port 3000`.

**I don't see my data.** Check you're on the same address as before: dev (`:5173`) and preview / installed app (`:4173`) have separate storage.

**The app looks outdated after rebuilding (preview / installed app).** The service worker serves the cached version first. Reload once more, or in DevTools → Application → Service Workers, click **Update** / **Unregister**.

**Start completely fresh.** Use **Settings → Clear all data**, or delete the `node_modules` folder and run `npm install` again if dependencies are broken.

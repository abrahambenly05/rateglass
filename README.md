# RateGlass

[![CI](https://github.com/abrahambenly05/rateglass/actions/workflows/ci.yml/badge.svg)](https://github.com/abrahambenly05/rateglass/actions/workflows/ci.yml)

**Exchange rates, crystal clear.**

RateGlass is an Exchange Rate & Currency Conversion Dashboard. It collects daily reference rates from the European Central Bank (ECB) and Bank Indonesia (BI), stores their history, and presents them through a clean web dashboard with a converter, historical charts, a currency list, and personal features such as favorites and rate alerts.

> **Status:** ✅ Version 1.0.0, live at [rateglass.vercel.app](https://rateglass.vercel.app)

> **Note:** RateGlass shows **reference rates** for information only. They are not the rates offered by banks or money changers, and the app never handles payments or transactions.

---

## Live Demo

- **Dashboard:** [rateglass.vercel.app](https://rateglass.vercel.app)
- **API docs:** [rateglass-api.vercel.app/docs](https://rateglass-api.vercel.app/docs)

The demo uses public reference rates only. After a period without visitors, the first request may take a few seconds while the backend starts.

On Lighthouse (mobile), the public pages score 100 for Accessibility, Best Practices, and SEO. For Performance, the home, converter, currencies, and about pages score 98 to 99, the compare page 95, and the rate detail page 93. Performance scores vary slightly from run to run.

---

## Features

- **Latest rates**: daily reference rates for 20 currencies against IDR, with daily change
- **Currency converter**: convert between any two currencies, or to several currencies at once
- **Rate detail**: historical chart (1W, 1M, 3M, 6M, 1Y, All) with high, low, and average
- **CSV export**: download the rate history of any currency, source, and time range as a CSV file
- **Currencies list**: search, filter by region, and sort by rate or daily change; a rate the source has not updated yet shows the date it is from
- **Two sources**: switch between Bank Indonesia and ECB reference rates on every page; when you are signed in, the converter, currencies list, and rate detail page start on your default source
- **Accounts**: register and sign in with email and password
- **Favorites**: save the currency pairs you follow and see them on your dashboard
- **Provider comparison**: ECB vs Bank Indonesia rates side by side, with a chart and a table
- **Rate alerts**: get notified when a rate goes above or below your target, checked after every sync
- **Notifications**: in-app notifications with an unread badge in the navigation bar
- **Profile and settings**: update your name and email, choose a default rate source, change your password, or delete your account
- **Admin panel**: overview, sync logs, manual sync, and currency management
- **Scheduled sync**: rates and alerts are updated automatically twice every weekday
- **Dark mode**: follows the system setting and remembers your choice
- **About and FAQ**: where the data comes from, how the sync works, and answers to common questions

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Recharts, Fontsource (self-hosted font) |
| Backend | FastAPI, SQLAlchemy 2.0, Alembic, Pydantic, httpx, APScheduler |
| Database | PostgreSQL 16 |
| Auth | JWT (PyJWT), bcrypt |
| Data source | [Frankfurter API](https://frankfurter.dev) (ECB and Bank Indonesia reference rates) |
| Testing | Pytest, Vitest, React Testing Library, Playwright, axe-core |
| Code quality | Ruff (backend), ESLint and Prettier (frontend) |
| DevOps | Docker, Docker Compose, GitHub Actions |
| Hosting | Vercel (frontend, backend, and cron jobs), Neon (PostgreSQL) |

---

## Architecture

```
Scheduler (Vercel Cron in production, APScheduler locally)
        │
        ▼
Frankfurter API ──► Sync job ──► PostgreSQL ──► FastAPI ──► React dashboard
                       │                        (REST API)
                       └──► Alert checker ──► Notifications
```

The frontend never calls the external API directly. A backend job fetches the rates and stores them, so the dashboard keeps working even if the external source is temporarily unavailable. After each sync, the alert checker compares active alerts with the latest rates and creates a notification for every alert that reaches its target. The sync runs on a schedule (Vercel Cron Jobs in production, with GitHub Actions as a backup, or inside the API process when running locally), can be started by an admin from the admin panel, or can be run by hand from the command line. Only one sync runs at a time.

---

## Project Structure

```
rateglass/
├── .github/dependabot.yml    # weekly dependency update pull requests
├── .github/workflows/        # CI on every push, and the backup rate sync
├── backend/
│   ├── vercel.json           # Vercel Cron Jobs for the rate sync
│   ├── alembic/              # database migrations
│   ├── tests/                # Pytest API and scheduler tests
│   └── app/
│       ├── api/routes/       # API endpoints
│       ├── core/             # configuration and security
│       ├── db/               # database connection and seed data
│       ├── jobs/             # rate sync, alert checker, and scheduler
│       ├── models/           # SQLAlchemy models
│       ├── schemas/          # Pydantic schemas
│       └── services/         # external API clients and notifications
├── frontend/
│   ├── vercel.json           # sends every route to index.html on Vercel
│   ├── e2e/                  # Playwright end-to-end tests, with the API mocked
│   ├── public/               # static files served as they are, such as robots.txt
│   └── src/
│       ├── components/       # layout, UI, and page components
│       ├── context/          # authentication state
│       ├── hooks/            # TanStack Query hooks
│       ├── lib/              # API client, types, and helpers
│       ├── pages/            # route pages, each loaded on demand
│       └── test/             # Vitest setup (tests live next to their files)
├── docker-compose.yml
└── .env.example
```

---

## Getting Started

### Prerequisites

- Python 3.12
- Node.js 24
- Docker Desktop
- Git

### 1. Clone the repository

```bash
git clone https://github.com/abrahambenly05/rateglass.git
cd rateglass
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

Open `.env` and replace every `change-me` value. The password in `POSTGRES_PASSWORD` and in `DATABASE_URL` must match.

### 3. Start the database

```bash
docker compose up -d
docker compose ps
```

PostgreSQL runs on `localhost:5434`.

### 4. Set up the backend

```bash
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
# For tests and linting, install requirements-dev.txt instead
python -m alembic upgrade head
python -m app.db.seed
```

### 5. Load exchange rates

```bash
# Rates from the last 14 days (also checks rate alerts)
python -m app.jobs.sync

# Optional: historical rates since 2024
python -m app.jobs.sync --from 2024-01-01

# Optional: check rate alerts only
python -m app.jobs.alerts
```

### 6. Run the backend

```bash
python -m uvicorn app.main:app --reload
```

The API docs are available at `http://localhost:8000/docs`.

To keep the rates up to date automatically, set `SCHEDULER_ENABLED=true` in `.env` (see [Scheduled Sync](#scheduled-sync)). Run the API with a single worker so that only one scheduler is active.

### 7. Run the frontend

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

The dashboard is available at `http://localhost:5173`. The frontend uses `http://localhost:8000` as the API URL by default; set `VITE_API_URL` to change it.

### 8. Make yourself an admin (optional)

Register an account in the dashboard, then mark it as an admin in the database:

```bash
docker compose exec db psql -U rateglass -d rateglass -c "UPDATE users SET is_admin = true WHERE email = 'you@example.com';"
```

Sign out and sign in again to see the admin panel.

---

## Scheduled Sync

When `SCHEDULER_ENABLED=true`, the API syncs every provider and then checks rate alerts on the schedule below. This is meant for running the API on your own machine or on a server that stays on. In production, Vercel Cron Jobs run the same schedule instead (see [Deployment](#deployment)).

| Variable | Default | Description |
|---|---|---|
| `SCHEDULER_ENABLED` | `false` | Turns the scheduler on |
| `SYNC_CRON` | `30 12,23 * * mon-fri` | When to sync, in crontab format (minute, hour, day, month, day of week) |
| `SYNC_TIMEZONE` | `Asia/Jakarta` | Time zone used to read `SYNC_CRON` |

The default runs at 12:30 and 23:30 WIB on weekdays: after Bank Indonesia publishes its rates in the morning, and after the ECB publishes in the afternoon, Central European Time. Neither source publishes on weekends. If the server is asleep at sync time, the sync runs once when it wakes up, within one hour.

Every sync reads the last 14 days, not only the newest date. If a source publishes several days late, or a scheduled sync does not run, the missing days are saved by the next sync. Rates that are already stored are updated, not duplicated.

---

## Deployment

| Part | Platform | Settings |
|---|---|---|
| Frontend | Vercel | Root directory `frontend`, Vite preset |
| Backend | Vercel (Python runtime) | Root directory `backend`, FastAPI preset, function region Singapore (`sin1`) |
| Database | Neon (PostgreSQL 16) | Singapore region, close to the backend |
| Scheduled sync | Vercel Cron Jobs (GitHub Actions as a backup) | [`backend/vercel.json`](backend/vercel.json), [`.github/workflows/sync.yml`](.github/workflows/sync.yml) |

### Backend environment variables

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon connection string. `postgres://` and `postgresql://` URLs are switched to the psycopg driver automatically |
| `SECRET_KEY` | A long random string, for example from `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `SCHEDULER_ENABLED` | `false`. Serverless functions do not stay running, so Vercel Cron Jobs run the schedule |
| `FRONTEND_ORIGIN` | The frontend URL, without a trailing slash (used for CORS) |
| `CRON_SECRET` | A long random string, different from `SECRET_KEY`. Vercel sends it to `/cron/sync`, and the endpoint is off when it is empty |

On Vercel, the admin panel's **Run sync now** finishes the sync inside the request, so the button waits until both providers are done, for up to 5 minutes.

The public rate endpoints (`/currencies`, `/rates/latest`, and `/rates/history`) send `Cache-Control: public, max-age=0, s-maxage=300, stale-while-revalidate=600`. Vercel's CDN can then answer them for a few minutes without running the function. Requests from signed-in users carry an `Authorization` header and are never cached, and error responses are not cached either. After a sync, visitors who are not signed in can see the previous rates for up to about 15 minutes.

### Frontend environment variables

| Variable | Value |
|---|---|
| `VITE_API_URL` | The backend URL, without a trailing slash |

`VITE_API_URL` is built into the JavaScript, so redeploy the frontend after changing it. `vercel.json` sends every route to `index.html`, so pages such as `/converter` also work after a refresh.

### Database migrations

Vercel does not run migrations. Run them from your machine, with `DATABASE_URL` set to the Neon connection string for the current terminal only:

```bash
cd backend
# PowerShell: $env:DATABASE_URL = "<neon-connection-string>"
# macOS/Linux: export DATABASE_URL="<neon-connection-string>"
python -m alembic upgrade head

# First deployment only
python -m app.db.seed
python -m app.jobs.sync --from 2024-01-01
```

Remove the variable afterwards (PowerShell: `Remove-Item env:DATABASE_URL`, macOS/Linux: `unset DATABASE_URL`) so that local commands use `.env` again. To make an account an admin in production, run the `UPDATE users` query from step 8 in the Neon SQL Editor.

### Scheduled sync

Vercel Cron Jobs call `GET /cron/sync` at 12:30 and 23:30 WIB on weekdays (`30 5 * * 1-5` and `30 16 * * 1-5`, in UTC), as set in `backend/vercel.json`. On the Hobby plan each job runs once a day and may start up to an hour late. The endpoint only runs when the request carries `CRON_SECRET`, and it skips the run if another sync is still going. A sync that started more than 15 minutes ago and never finished, for example because the function was stopped, no longer counts as running, and the next sync marks it as failed with the message "Stopped before finishing".

Vercel stops a function after 300 seconds on the Hobby plan, so a sync gives each provider at most 90 seconds to ask for rates. When a provider reaches that limit, the rates it already returned are saved, the sync log lists the currencies that were not requested, and the sync continues with the next provider. The next sync fills in the missing rates, because it reads the last 14 days. A sync started from the command line has no time limit.

A request that times out or gets a server error is tried once more after a second. If a currency still fails, or the reply cannot be read, such as an error page instead of JSON or a rate of zero, only that currency is skipped, and the sync log lists it. Any other error, such as a database error, marks that provider's sync as failed with the type of error in the sync log, none of its rates from that run are saved, and the sync continues with the next provider. If the rate alerts cannot be checked after the sync, the saved rates and the sync status stay as they are, and the sync log shows "Alert check failed" with the type of error.

The **Sync rates** GitHub Actions workflow runs the same schedule as a backup. It needs one repository secret, `DATABASE_URL`, set to the Neon connection string, and can also be started by hand from the **Actions** tab. It runs the sync from the command line, so the 90-second limit does not apply. The run turns red when a provider's sync or the alert check failed; a partial sync, where only some currencies are missing, stays green. GitHub only runs scheduled workflows from the default branch, and its scheduled runs often start several hours late. Running the sync twice is safe, because rates that are already stored are updated, not duplicated.

---

## Maintenance

RateGlass keeps running on its own. These are the things to look at from time to time:

- **Dependency updates**: Dependabot opens its pull requests on Mondays. Merge minor and patch updates when all checks pass, and read the release notes of major updates first. Merge security fixes as soon as possible.
- **Sync logs**: the admin panel lists every sync. A failed sync, or a red **Sync rates** run on GitHub Actions, shows the type of error in its message.
- **Rates published very late**: a sync finds rates up to 14 days back. For older dates, set `DATABASE_URL` for the current terminal as described in [Database migrations](#database-migrations), then run `python -m app.jobs.sync --from <date>` from the `backend` folder.
- **Backup sync**: GitHub turns off scheduled workflows in a public repository after 60 days without activity. Turn **Sync rates** on again from the **Actions** tab. Vercel Cron Jobs are not affected.

---

## Running Tests

### Backend

The backend tests use a separate database, `rateglass_test`, and never touch the development data. Create it once:

```bash
docker compose exec db createdb -U rateglass rateglass_test
```

Then, from the `backend` folder with `requirements-dev.txt` installed:

```bash
ruff check .
ruff format --check .
pytest
```

The tests do not call the Frankfurter API, and the scheduler is always off while they run.

### Frontend

From the `frontend` folder:

```bash
npm run lint
npm run format:check
npm test
npm run build
```

Run `npm run format` to fix the formatting. Prettier uses 100-character lines, set in `.prettierrc.json`.

### End-to-end tests

The Playwright tests open the app in Chromium and use it like a visitor would. On the public pages, they read the latest rates, convert amounts, swap currencies, and switch the rate source. On a phone-sized screen, they check that the home and compare charts load only when they scroll into view, and that the rate detail page asks the API for each piece of data once. They also download the rate detail page's CSV export and compare its file name and content with the data the page received, and check that the currencies list marks a rate that is older than the others. On the signed-in pages, they check that signed-out visitors are sent to the login page, create an account and land on the dashboard, reject an email that is already registered, sign in with a dummy account, reject a wrong password, save a currency pair from the rate detail page and see it on the dashboard, remove it again, switch the default rate source in the settings and see the dashboard follow it, open the converter, currencies list, and rate detail page on the default source without fetching Bank Indonesia rates first, keep the source named in a link, change the password so that only the new one signs in, reject a wrong current password, delete the account and sign out, create, edit, re-arm, and delete rate alerts, and mark notifications as read one at a time or all at once, checking that the unread badge in the navigation bar updates. On the admin panel, they check that a regular account sees no admin data and never asks the API for it, and that an admin sees the overview, can filter the sync logs by provider, can run a sync and see its result, gets a message when another sync is already running, and can pause a currency and track it again. An accessibility test scans twelve pages with axe-core in both light and dark mode, and fails on any WCAG 2.1 A or AA violation: the seven public pages (home, converter, currencies, rate detail, compare, about, and login), and the dashboard, alerts, notifications, settings, and admin pages, signed in and filled with dummy data. The tests answer every API request with dummy data, so they need neither the backend nor the database. From the `frontend` folder, install the browser once, then run the tests:

```bash
npx playwright install chromium
npm run test:e2e
```

Playwright starts the dev server on port 5174 by itself. Run `npm run test:e2e:ui` to watch each step in the browser.

### Continuous Integration

GitHub Actions runs the same checks on every push and pull request, in three jobs: Ruff and Pytest (with a PostgreSQL service) for the backend; ESLint, Prettier, Vitest, and the production build for the frontend; and the Playwright end-to-end tests. When an end-to-end test fails, its HTML report is uploaded with the run.

The `main` branch is protected: changes reach it only through pull requests, and all three CI jobs must pass before a pull request can be merged. CodeQL also scans the code for security issues on every push and pull request.

Dependabot checks the npm, pip, and GitHub Actions dependencies every Monday and opens one pull request per ecosystem for minor and patch updates. Major updates come as separate pull requests, because they may need code changes. Security fixes are opened as soon as an advisory is published.

---

## API Endpoints

### Public

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | API health check |
| GET | `/health/db` | Database health check |
| GET | `/currencies` | List of supported currencies |
| GET | `/rates/latest?provider=BI` | Latest rates against IDR, with daily change |
| GET | `/rates/history?base=USD&quote=IDR&provider=BI&start=&end=` | Historical rates and statistics (last 30 days by default) |

`provider` accepts `BI` or `ECB`.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create an account and return an access token |
| POST | `/auth/login` | Sign in and return an access token |
| GET | `/auth/me` | Current user |
| PATCH | `/auth/me` | Update name, email, or default rate source |
| POST | `/auth/me/password` | Change password |
| DELETE | `/auth/me` | Delete the account and all of its data |

### User features

| Method | Endpoint | Description |
|---|---|---|
| GET | `/favorites` | List saved currency pairs |
| POST | `/favorites` | Save a currency pair |
| DELETE | `/favorites/{id}` | Remove a saved pair |
| GET | `/alerts` | List rate alerts |
| POST | `/alerts` | Create a rate alert |
| PATCH | `/alerts/{id}` | Update or re-arm an alert |
| DELETE | `/alerts/{id}` | Delete an alert |
| GET | `/notifications` | List the latest notifications |
| GET | `/notifications/unread-count` | Number of unread notifications |
| POST | `/notifications/{id}/read` | Mark a notification as read |
| POST | `/notifications/read-all` | Mark all notifications as read |

Endpoints under `/auth/me`, `/favorites`, `/alerts`, and `/notifications` require an `Authorization: Bearer <token>` header.

### Admin

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/overview` | Last sync, provider status, and totals |
| GET | `/admin/sync-logs?provider=&limit=` | Recent sync logs |
| POST | `/admin/sync` | Run a sync and return when it finishes (409 if one is already running) |
| GET | `/admin/currencies` | Every currency, with the sources that publish it |
| PATCH | `/admin/currencies/{code}` | Show or hide a currency |

Admin endpoints require a token from an admin account.

### Internal

| Method | Endpoint | Description |
|---|---|---|
| GET | `/cron/sync` | Run a sync for Vercel Cron Jobs (skipped if one is already running) |

This endpoint requires an `Authorization: Bearer <CRON_SECRET>` header and is not listed in the API docs.

---

## Roadmap

- [x] **Setup**: repository, folder structure, environment config, PostgreSQL via Docker
- [x] **Phase 1: Foundation & Data Pipeline**: database models, Frankfurter client, sync job, historical backfill, rates endpoints
- [x] **Phase 2: Public Dashboard**: Home, Converter, Rate Detail, Currencies, 404
- [x] **Phase 3: User Features**: authentication, favorites, rate alerts, notifications, profile and settings
- [x] **Phase 4: Polish, Testing & Deployment**
  - [x] Provider comparison and admin panel
  - [x] Responsive layout, decimal input, and dark mode
  - [x] API error documentation
  - [x] Backend tests (Pytest) and frontend tests (Vitest)
  - [x] Linting with Ruff and CI with GitHub Actions
  - [x] Scheduled sync
  - [x] About and FAQ
  - [x] Deployment (Vercel, Neon, and GitHub Actions)
- [x] **After launch**
  - [x] CSV export of rate history
  - [x] Prettier and ESLint checks in CI
  - [x] Code splitting: each page loads on demand
  - [x] On-time scheduled sync with Vercel Cron Jobs
  - [x] Lighthouse audit: self-hosted font, meta description, robots.txt, and WCAG AA color contrast
  - [x] Dependabot updates and branch protection on `main`
  - [x] A browser tab title for every page
  - [x] CodeQL code scanning and Dependabot security updates
  - [x] End-to-end tests with Playwright, run in CI
  - [x] Rate sync reads the last 7 days, so a late or missed day is filled in
  - [x] No layout shift from the footer, and the home chart loads only when it scrolls into view
  - [x] Charts on the rate detail and compare pages load after the page content, not before it
  - [x] The rate detail page starts loading its data while its code downloads
  - [x] End-to-end tests check that the charts load when they scroll into view
  - [x] Public rate endpoints are cached on Vercel's CDN for a few minutes
  - [x] The API client uses the browser's fetch instead of Axios, so every page downloads about 21 kB less (gzip)
  - [x] An end-to-end test checks that the CSV export downloads the selected range
  - [x] End-to-end tests check that marking notifications as read updates the unread badge
  - [x] Automated WCAG 2.1 AA checks with axe-core in light and dark mode, and fixes for the contrast and label issues they found
  - [x] End-to-end tests check that saving and removing a favorite updates the dashboard
  - [x] An end-to-end test checks that changing the default rate source in the settings updates the dashboard
  - [x] End-to-end tests check that creating an account opens the dashboard and that a registered email is rejected
  - [x] End-to-end tests check that only admins can see the admin panel
  - [x] End-to-end tests check that changing the password and deleting the account work from start to finish
  - [x] The currencies list shows the date of a rate that is older than the others, for days when a source skips a currency
  - [x] Accessibility checks also cover the signed-in pages, with fixes for the contrast of green badges and for a link and a button whose names did not match their visible text
  - [x] The converter and currencies list start on the signed-in user's default rate source, unless the link names another one
  - [x] End-to-end tests check that editing an alert and re-arming a triggered one work from start to finish
  - [x] A sync that stops before it finishes is marked as failed by the next sync, instead of showing as running forever
  - [x] The rate detail page also starts on the signed-in user's default rate source, and still loads its data early for visitors and for links that name a source
  - [x] A slow source can no longer use up the whole sync: each provider has a time limit, and the rates that arrived in time are saved
  - [x] A reply that cannot be read skips only that currency, instead of stopping the whole sync
  - [x] An unexpected error fails only that provider's sync and is recorded in the sync log, and the backup sync on GitHub Actions turns red when a provider's sync failed
  - [x] A rate of zero or less is rejected, and a failed alert check is shown in the sync log and turns the backup sync red
  - [x] The admin panel waits for as long as a sync can take, instead of giving up after 2 minutes, and end-to-end tests cover running a sync and pausing a currency
  - [x] Rate sync reads the last 14 days instead of 7, so rates that a source publishes more than a week late are still filled in
  - [x] Version 1.0.0, with a maintenance guide

---

## Data Source

Exchange rates are provided by the [Frankfurter API](https://frankfurter.dev), which serves reference rates published by the European Central Bank and Bank Indonesia. Each source publishes once per working day; weekends and holidays show the last published rate. Bank Indonesia history is available from 2024. Not every currency is published by both sources: Bank Indonesia does not publish INR, and the ECB does not publish SAR.

---

## License

This project is licensed under the [MIT License](LICENSE).
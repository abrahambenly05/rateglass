# RateGlass

**Exchange rates, crystal clear.**

RateGlass is an Exchange Rate & Currency Conversion Dashboard. It collects daily reference rates from the European Central Bank (ECB) and Bank Indonesia (BI), stores their history, and presents them through a clean web dashboard with a converter, historical charts, a currency list, and personal features such as favorites and rate alerts.

> **Status:** 🚧 In development (Phase 4: Polish, Testing & Deployment)

> **Note:** RateGlass shows **reference rates** for information only. They are not the rates offered by banks or money changers, and the app never handles payments or transactions.

---

## Features

### Available

- **Latest rates**: daily reference rates for 20 currencies against IDR, with daily change
- **Currency converter**: convert between any two currencies, or to several currencies at once
- **Rate detail**: historical chart (1W, 1M, 3M, 6M, 1Y, All) with high, low, and average
- **Currencies list**: search, filter by region, and sort by rate or daily change
- **Two sources**: switch between Bank Indonesia and ECB reference rates on every page
- **Accounts**: register and sign in with email and password
- **Favorites**: save the currency pairs you follow and see them on your dashboard
- **Rate alerts**: get notified when a rate goes above or below your target, checked after every sync
- **Notifications**: in-app notifications with an unread badge in the navigation bar
- **Profile and settings**: update your name and email, choose a default rate source, change your password, or delete your account

### Planned

- **Provider comparison**: ECB vs Bank Indonesia rates side by side
- **Admin panel**: sync logs, manual sync, and currency management
- **Scheduled sync**, **CSV export**, and **dark mode**

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Axios, Recharts |
| Backend | FastAPI, SQLAlchemy 2.0, Alembic, Pydantic, httpx |
| Database | PostgreSQL 16 |
| Auth | JWT (PyJWT), bcrypt |
| Data source | [Frankfurter API](https://frankfurter.dev) (ECB and Bank Indonesia reference rates) |
| Testing (planned) | Pytest, Vitest |
| DevOps | Docker, Docker Compose, GitHub Actions (planned) |

---

## Architecture

```
Frankfurter API ──► Sync job ──► PostgreSQL ──► FastAPI ──► React dashboard
                       │                        (REST API)
                       └──► Alert checker ──► Notifications
```

The frontend never calls the external API directly. A backend job fetches the rates and stores them, so the dashboard keeps working even if the external source is temporarily unavailable. After each sync, the alert checker compares active alerts with the latest rates and creates a notification for every alert that reaches its target. For now the sync job is run manually; a daily schedule is planned for Phase 4.

---

## Project Structure

```
rateglass/
├── backend/
│   ├── alembic/              # database migrations
│   └── app/
│       ├── api/routes/       # API endpoints
│       ├── core/             # configuration and security
│       ├── db/               # database connection and seed data
│       ├── jobs/             # rate sync and alert checker
│       ├── models/           # SQLAlchemy models
│       ├── schemas/          # Pydantic schemas
│       └── services/         # external API clients and notifications
├── frontend/
│   └── src/
│       ├── components/       # layout, UI, and page components
│       ├── context/          # authentication state
│       ├── hooks/            # TanStack Query hooks
│       ├── lib/              # API client, types, and helpers
│       └── pages/            # route pages
├── docker-compose.yml
└── .env.example
```

---

## Getting Started

### Prerequisites

- Python 3.12
- Node.js (LTS)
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
python -m alembic upgrade head
python -m app.db.seed
```

### 5. Load exchange rates

```bash
# Latest rates (also checks rate alerts)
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

### 7. Run the frontend

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

The dashboard is available at `http://localhost:5173`. The frontend uses `http://localhost:8000` as the API URL by default; set `VITE_API_URL` to change it.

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

---

## Roadmap

- [x] **Setup**: repository, folder structure, environment config, PostgreSQL via Docker
- [x] **Phase 1: Foundation & Data Pipeline**: database models, Frankfurter client, sync job, historical backfill, rates endpoints
- [x] **Phase 2: Public Dashboard**: Home, Converter, Rate Detail, Currencies, 404
- [x] **Phase 3: User Features**: authentication, favorites, rate alerts, notifications, profile and settings
- [ ] **Phase 4: Polish, Testing & Deployment**: provider comparison, admin panel, about and FAQ, scheduled sync, tests, CI, deployment

---

## Data Source

Exchange rates are provided by the [Frankfurter API](https://frankfurter.dev), which serves reference rates published by the European Central Bank and Bank Indonesia. Rates are updated once per working day; weekends and holidays show the last published rate. Bank Indonesia history is available from 2024. Not every currency is published by both sources: Bank Indonesia does not publish INR, and the ECB does not publish SAR.

---

## License

This project is licensed under the [MIT License](LICENSE).
# RateGlass

**Exchange rates, crystal clear.**

RateGlass is an Exchange Rate & Currency Conversion Dashboard. It collects daily reference rates from the European Central Bank (ECB) and Bank Indonesia (BI), stores their history, and presents them through a clean web dashboard with a converter, historical charts, and a currency list.

> **Status:** 🚧 In development (Phase 3: User Features)

> **Note:** RateGlass shows **reference rates** for information only. They are not the rates offered by banks or money changers, and the app never handles payments or transactions.

---

## Features

### Available

- **Latest rates**: daily reference rates for 20 currencies against IDR, with daily change
- **Currency converter**: convert between any two currencies, or to several currencies at once
- **Rate detail**: historical chart (1W, 1M, 3M, 6M, 1Y, All) with high, low, and average
- **Currencies list**: search, filter by region, and sort by rate or daily change
- **Two sources**: switch between Bank Indonesia and ECB reference rates on every page

### Planned

- **Favorites**: save the currency pairs you follow
- **Rate alerts**: get notified when a rate goes above or below your target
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
| Auth (planned) | JWT, bcrypt |
| Data source | [Frankfurter API](https://frankfurter.dev) (ECB and Bank Indonesia reference rates) |
| Testing (planned) | Pytest, Vitest |
| DevOps | Docker, Docker Compose, GitHub Actions (planned) |

---

## Architecture

```
Frankfurter API ──► Sync job ──► PostgreSQL ──► FastAPI ──► React dashboard
                                                (REST API)
```

The frontend never calls the external API directly. A backend job fetches the rates and stores them, so the dashboard keeps working even if the external source is temporarily unavailable. For now the sync job is run manually; a daily schedule is planned for Phase 4.

---

## Project Structure

```
rateglass/
├── backend/
│   ├── alembic/              # database migrations
│   └── app/
│       ├── api/routes/       # API endpoints
│       ├── core/             # configuration
│       ├── db/               # database connection and seed data
│       ├── jobs/             # rate sync job
│       ├── models/           # SQLAlchemy models
│       ├── schemas/          # Pydantic schemas
│       └── services/         # external API clients
├── frontend/
│   └── src/
│       ├── components/       # layout, UI, and page components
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
# Latest rates
python -m app.jobs.sync

# Optional: historical rates since 2024
python -m app.jobs.sync --from 2024-01-01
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

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | API health check |
| GET | `/health/db` | Database health check |
| GET | `/currencies` | List of supported currencies |
| GET | `/rates/latest?provider=BI` | Latest rates against IDR, with daily change |
| GET | `/rates/history?base=USD&quote=IDR&provider=BI&start=&end=` | Historical rates and statistics (last 30 days by default) |

`provider` accepts `BI` or `ECB`.

---

## Roadmap

- [x] **Setup**: repository, folder structure, environment config, PostgreSQL via Docker
- [x] **Phase 1: Foundation & Data Pipeline**: database models, Frankfurter client, sync job, historical backfill, rates endpoints
- [x] **Phase 2: Public Dashboard**: Home, Converter, Rate Detail, Currencies, 404
- [ ] **Phase 3: User Features**: authentication, favorites, rate alerts, notifications, profile and settings
- [ ] **Phase 4: Polish, Testing & Deployment**: provider comparison, admin panel, about and FAQ, scheduled sync, tests, CI, deployment

---

## Data Source

Exchange rates are provided by the [Frankfurter API](https://frankfurter.dev), which serves reference rates published by the European Central Bank and Bank Indonesia. Rates are updated once per working day; weekends and holidays show the last published rate. Bank Indonesia history is available from 2024. Not every currency is published by both sources: Bank Indonesia does not publish INR, and the ECB does not publish SAR.

---

## License

This project is licensed under the [MIT License](LICENSE).
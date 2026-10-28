# RateGlass

**Exchange rates, crystal clear.**

RateGlass is an Exchange Rate & Currency Conversion Dashboard. It collects daily reference rates from the European Central Bank (ECB) and Bank Indonesia (BI), stores their history, and presents them through a clean web dashboard with a converter, historical charts, and rate alerts.

> **Status:** 🚧 In development (Phase 1: Foundation & Data Pipeline)

> **Note:** RateGlass shows **reference rates** for information only. They are not the rates offered by banks or money changers, and the app never handles payments or transactions.

---

## Features

### Planned

- **Latest rates**: daily reference rates for major currencies against IDR
- **Currency converter**: instant conversion, including to several currencies at once
- **Historical charts**: 1W, 1M, 3M, 1Y, 5Y, and 10Y ranges with high, low, and average
- **Provider comparison**: ECB vs Bank Indonesia rates side by side
- **Favorites**: save the currency pairs you follow
- **Rate alerts**: get notified when a rate goes above or below your target
- **Admin panel**: sync logs, manual sync, and currency management
- **CSV export** and **dark mode**

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, TanStack Query, Recharts |
| Backend | FastAPI, SQLAlchemy 2.0, Alembic, Pydantic, httpx, APScheduler |
| Database | PostgreSQL 16 |
| Auth | JWT, bcrypt |
| Data source | [Frankfurter API](https://frankfurter.dev) (ECB and Bank Indonesia reference rates) |
| Testing | Pytest, Vitest |
| DevOps | Docker, Docker Compose, GitHub Actions |

---

## Architecture

```
Frankfurter API ──► Scheduled sync job ──► PostgreSQL ──► FastAPI ──► React dashboard
                    (daily, APScheduler)                  (REST API)
```

The frontend never calls the external API directly. A backend job fetches rates once a day and stores them, so the dashboard keeps working even if the external source is temporarily unavailable.

---

## Project Structure

```
rateglass/
├── backend/
│   ├── app/
│   │   ├── api/routes/   # API endpoints
│   │   ├── core/         # configuration and security
│   │   ├── db/           # database connection
│   │   ├── jobs/         # scheduled sync jobs
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   └── services/     # external API clients
│   └── tests/
├── frontend/             # added in Phase 2
├── docker-compose.yml
└── .env.example
```

---

## Getting Started

### Prerequisites

- Python 3.11+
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

### 4. Run the backend

```bash
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API docs are available at `http://localhost:8000/docs`.

---

## Roadmap

- [x] **Setup**: repository, folder structure, environment config, PostgreSQL via Docker
- [ ] **Phase 1: Foundation & Data Pipeline**: database models, Frankfurter client, daily sync job, historical backfill, rates endpoints
- [ ] **Phase 2: Public Dashboard**: Home, Converter, Rate Detail, Currencies, 404
- [ ] **Phase 3: User Features**: authentication, favorites, rate alerts, notifications, profile and settings
- [ ] **Phase 4: Polish, Testing & Deployment**: provider comparison, admin panel, about and FAQ, tests, CI, deployment

---

## Data Source

Exchange rates are provided by the [Frankfurter API](https://frankfurter.dev), which serves reference rates published by the European Central Bank and Bank Indonesia. Rates are updated once per working day; weekends and holidays show the last published rate.

---

## License

This project is licensed under the [MIT License](LICENSE).
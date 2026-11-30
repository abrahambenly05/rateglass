import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.deps import DbSession
from app.api.responses import error_responses
from app.api.routes import admin, alerts, auth, cron, currencies, favorites, notifications, rates
from app.core.config import settings
from app.jobs.scheduler import create_scheduler

# Show the app's own INFO logs (sync results, scheduler) next to Uvicorn logs.
logging.basicConfig(level=logging.INFO, format="%(levelname)s:     %(name)s - %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    scheduler = create_scheduler() if settings.scheduler_enabled else None
    if scheduler is not None:
        scheduler.start()
        logger.info("Rate sync scheduled: %s (%s)", settings.sync_cron, settings.sync_timezone)
    yield
    if scheduler is not None:
        scheduler.shutdown(wait=False)


app = FastAPI(
    title="RateGlass API",
    description="Exchange rates, crystal clear.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin.router)
app.include_router(cron.router)
app.include_router(rates.router)
app.include_router(currencies.router)
app.include_router(auth.router)
app.include_router(favorites.router)
app.include_router(alerts.router)
app.include_router(notifications.router)


@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}


@app.get(
    "/health/db",
    tags=["health"],
    responses=error_responses({503: "Database is unreachable"}),
)
def database_health_check(db: DbSession):
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=503, detail="Database is unreachable") from exc
    return {"status": "ok", "database": "connected"}

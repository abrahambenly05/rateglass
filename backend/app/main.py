from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.deps import DbSession
from app.api.routes import admin, alerts, auth, currencies, favorites, notifications, rates

app = FastAPI(
    title="RateGlass API",
    description="Exchange rates, crystal clear.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin.router)
app.include_router(rates.router)
app.include_router(currencies.router)
app.include_router(auth.router)
app.include_router(favorites.router)
app.include_router(alerts.router)
app.include_router(notifications.router)

@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}

@app.get("/health/db", tags=["health"])
def database_health_check(db: DbSession):
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=503, detail="Database is unreachable") from exc
    return {"status": "ok", "database": "connected"}
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import AdminUser, DbSession
from app.api.responses import ADMIN_ONLY, error_responses
from app.jobs.sync import QUOTE_CURRENCY, run_sync
from app.models import Alert, Currency, ExchangeRate, Provider, SyncLog, User
from app.schemas.admin import (
    AdminCurrencyOut,
    AdminOverview,
    CurrencyUpdate,
    ProviderHealth,
    SyncLogOut,
    SyncStarted,
)

router = APIRouter(prefix="/admin", tags=["admin"], responses=error_responses(ADMIN_ONLY))

# A "running" log older than this is treated as a crashed sync, not a running one.
SYNC_TIMEOUT = timedelta(minutes=15)


def _count(db: Session, stmt) -> int:
    return db.scalar(stmt) or 0


def _latest_log(db: Session, provider_code: str | None = None) -> SyncLog | None:
    stmt = select(SyncLog).order_by(SyncLog.started_at.desc(), SyncLog.id.desc()).limit(1)
    if provider_code is not None:
        stmt = stmt.where(SyncLog.provider_code == provider_code)
    return db.scalar(stmt)


def _providers_for(db: Session, code: str) -> list[str]:
    stmt = (
        select(ExchangeRate.provider_code)
        .where(ExchangeRate.base == code)
        .distinct()
        .order_by(ExchangeRate.provider_code)
    )
    return list(db.scalars(stmt).all())


@router.get("/overview", response_model=AdminOverview)
def get_overview(db: DbSession, _: AdminUser) -> AdminOverview:
    providers = db.scalars(select(Provider).order_by(Provider.code)).all()
    health = []
    for provider in providers:
        log = _latest_log(db, provider.code)
        health.append(
            ProviderHealth(
                code=provider.code,
                name=provider.name,
                last_status=log.status if log else None,
                last_finished_at=log.finished_at if log else None,
            )
        )

    last_sync = _latest_log(db)
    return AdminOverview(
        last_sync=SyncLogOut.model_validate(last_sync) if last_sync else None,
        providers=health,
        rates_stored=_count(db, select(func.count()).select_from(ExchangeRate)),
        active_alerts=_count(
            db, select(func.count()).select_from(Alert).where(Alert.triggered_at.is_(None))
        ),
        users=_count(db, select(func.count()).select_from(User)),
    )


@router.get("/sync-logs", response_model=list[SyncLogOut])
def list_sync_logs(
    db: DbSession,
    _: AdminUser,
    provider: Annotated[str | None, Query(max_length=10)] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> list[SyncLog]:
    stmt = select(SyncLog).order_by(SyncLog.started_at.desc(), SyncLog.id.desc()).limit(limit)
    if provider is not None:
        stmt = stmt.where(SyncLog.provider_code == provider.upper())
    return list(db.scalars(stmt).all())


@router.post(
    "/sync",
    response_model=SyncStarted,
    status_code=status.HTTP_202_ACCEPTED,
    responses=error_responses({409: "A sync is already running."}),
)
def start_sync(db: DbSession, _: AdminUser, background_tasks: BackgroundTasks) -> SyncStarted:
    cutoff = datetime.now(timezone.utc) - SYNC_TIMEOUT
    running = db.scalar(
        select(SyncLog.id)
        .where(SyncLog.status == "running", SyncLog.started_at >= cutoff)
        .limit(1)
    )
    if running is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A sync is already running.",
        )

    # The sync calls the external API for every currency, so it runs after the response.
    background_tasks.add_task(run_sync)
    return SyncStarted(detail="Sync started.")


@router.get("/currencies", response_model=list[AdminCurrencyOut])
def list_currencies(db: DbSession, _: AdminUser) -> list[AdminCurrencyOut]:
    currencies = db.scalars(select(Currency).order_by(Currency.code)).all()

    providers_by_code: dict[str, list[str]] = {}
    pairs = db.execute(
        select(ExchangeRate.base, ExchangeRate.provider_code)
        .distinct()
        .order_by(ExchangeRate.base, ExchangeRate.provider_code)
    ).all()
    for base, provider_code in pairs:
        providers_by_code.setdefault(base, []).append(provider_code)

    return [
        AdminCurrencyOut(
            code=currency.code,
            name=currency.name,
            is_active=currency.is_active,
            providers=providers_by_code.get(currency.code, []),
        )
        for currency in currencies
    ]


@router.patch(
    "/currencies/{code}", 
    response_model=AdminCurrencyOut,
    responses=error_responses(
        {404: "Currency not found.", 400: "The home currency cannot be hidden."}
    ),
)
def update_currency(
    code: str, payload: CurrencyUpdate, db: DbSession, _: AdminUser
) -> AdminCurrencyOut:
    currency = db.scalar(select(Currency).where(Currency.code == code.upper()))
    if currency is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Currency not found.")
    if currency.code == QUOTE_CURRENCY and not payload.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The home currency cannot be hidden.",
        )

    currency.is_active = payload.is_active
    db.commit()
    return AdminCurrencyOut(
        code=currency.code,
        name=currency.name,
        is_active=currency.is_active,
        providers=_providers_for(db, currency.code),
    )
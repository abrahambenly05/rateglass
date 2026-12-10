from datetime import date, timedelta
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.cache import cache_publicly
from app.api.deps import DbSession
from app.api.responses import error_responses
from app.models import ExchangeRate, Provider
from app.schemas.rate import (
    HistoryPoint,
    HistoryStats,
    LatestRate,
    LatestRatesResponse,
    RateHistoryResponse,
)

router = APIRouter(prefix="/rates", tags=["rates"], dependencies=[Depends(cache_publicly)])

CurrencyCode = Annotated[str, Query(min_length=3, max_length=3, pattern="^[A-Za-z]{3}$")]
ProviderCode = Annotated[str, Query(min_length=2, max_length=10, pattern="^[A-Za-z]+$")]

EIGHT_PLACES = Decimal("0.00000001")
DEFAULT_HISTORY_DAYS = 30


def _ensure_provider(db: Session, provider: str) -> str:
    code = provider.upper()
    if db.get(Provider, code) is None:
        raise HTTPException(status_code=404, detail=f"Provider '{code}' not found")
    return code


def _percent_change(new: Decimal, old: Decimal | None) -> float | None:
    if old is None or old == 0:
        return None
    return round(float((new - old) / old * 100), 4)


@router.get(
    "/latest",
    response_model=LatestRatesResponse,
    responses=error_responses({404: "Provider 'XYZ' not found"}),
)
def get_latest_rates(
    db: DbSession,
    provider: ProviderCode = "BI",
    quote: CurrencyCode = "IDR",
):
    """Latest rate for every currency against the quote currency.
    Each rate includes the change from the previous published day.
    """
    provider_code = _ensure_provider(db, provider)
    quote = quote.upper()

    ranked = (
        select(
            ExchangeRate.base,
            ExchangeRate.rate,
            ExchangeRate.rate_date,
            func.row_number()
            .over(partition_by=ExchangeRate.base, order_by=ExchangeRate.rate_date.desc())
            .label("rn"),
        )
        .where(ExchangeRate.provider_code == provider_code, ExchangeRate.quote == quote)
        .subquery()
    )
    rows = db.execute(
        select(ranked).where(ranked.c.rn <= 2).order_by(ranked.c.base, ranked.c.rn)
    ).all()

    by_base: dict[str, list] = {}
    for row in rows:
        by_base.setdefault(row.base, []).append(row)

    rates: list[LatestRate] = []
    for base, items in by_base.items():
        latest = items[0]
        previous = items[1] if len(items) > 1 else None
        previous_rate = previous.rate if previous else None
        rates.append(
            LatestRate(
                provider=provider_code,
                base=base,
                quote=quote,
                rate=latest.rate,
                rate_date=latest.rate_date,
                previous_rate=previous_rate,
                change=latest.rate - previous_rate if previous_rate is not None else None,
                change_percent=_percent_change(latest.rate, previous_rate),
            )
        )

    return LatestRatesResponse(provider=provider_code, quote=quote, rates=rates)


@router.get(
    "/history",
    response_model=RateHistoryResponse,
    responses=error_responses(
        {
            404: [
                "Provider 'XYZ' not found",
                "No USD/IDR rates from BI between 2026-01-01 and 2026-01-31",
            ]
        }
    ),
)
def get_rate_history(
    db: DbSession,
    base: CurrencyCode,
    quote: CurrencyCode = "IDR",
    provider: ProviderCode = "BI",
    start: date | None = None,
    end: date | None = None,
):
    """Daily rates for one currency pair within a date range (default: last 30 days)."""
    provider_code = _ensure_provider(db, provider)
    base, quote = base.upper(), quote.upper()
    end = end or date.today()
    start = start or end - timedelta(days=DEFAULT_HISTORY_DAYS)

    if start > end:
        raise HTTPException(status_code=422, detail="'start' must be on or before 'end'")

    rows = db.execute(
        select(ExchangeRate.rate_date, ExchangeRate.rate)
        .where(
            ExchangeRate.provider_code == provider_code,
            ExchangeRate.base == base,
            ExchangeRate.quote == quote,
            ExchangeRate.rate_date.between(start, end),
        )
        .order_by(ExchangeRate.rate_date)
    ).all()

    if not rows:
        raise HTTPException(
            status_code=404,
            detail=f"No {base}/{quote} rates from {provider_code} between {start} and {end}",
        )

    values = [row.rate for row in rows]
    first, last = values[0], values[-1]
    stats = HistoryStats(
        high=max(values),
        low=min(values),
        average=(sum(values) / len(values)).quantize(EIGHT_PLACES),
        change=last - first,
        change_percent=_percent_change(last, first),
    )

    return RateHistoryResponse(
        provider=provider_code,
        base=base,
        quote=quote,
        start=start,
        end=end,
        points=[HistoryPoint(rate_date=row.rate_date, rate=row.rate) for row in rows],
        stats=stats,
    )

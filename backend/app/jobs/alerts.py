import logging
from datetime import date, datetime, timezone
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.models import Alert, ExchangeRate, Provider
from app.services.notifications import add_notification, format_rate

logger = logging.getLogger(__name__)

HOME_CURRENCY = "IDR"
EIGHT_PLACES = Decimal("0.00000001")

LatestRate = dict[str, tuple[Decimal, date]]

def _latest_rates(db: Session, provider_code: str) -> LatestRate:
    """Latest rate against IDR for every currency published by one provider."""
    ranked = (
        select (
            ExchangeRate.base,
            ExchangeRate.rate,
            ExchangeRate.rate_date,
            func.row_number()
            .over(partition_by=ExchangeRate.base, order_by=ExchangeRate.rate_date.desc())
            .label("rn"),
        )
        .where(
            ExchangeRate.provider_code == provider_code,
            ExchangeRate.quote == HOME_CURRENCY,
        )
        .subquery()
    )
    rows = db.execute(
        select(ranked.c.base, ranked.c.rate, ranked.c.rate_date).where(ranked.c.rn == 1)
    ).all()
    return {row.base: (row.rate, row.rate_date) for row in rows}

def _pair_rate(base: str, quote: str, latest: LatestRate) -> tuple[Decimal, date] | None:
    """Rate for any pair, calculated through IDR. Returns None if a currency is not published."""
    
    def lookup(code: str) -> tuple[Decimal, date | None] | None:
        if code == HOME_CURRENCY:
            return Decimal(1), None
        return latest.get(code)
    
    base_rate = lookup(base)
    quote_rate = lookup(quote)
    if base_rate is None or quote_rate is None:
        return None
    
    rate = (base_rate[0] / quote_rate[0]).quantize(EIGHT_PLACES)
    rate_date = max(d for d in (base_rate[1], quote_rate[1]) if d is not None)
    return rate, rate_date

def _is_met(direction: str, current: Decimal, target: Decimal) -> bool:
    return current >= target if direction == "above" else current <= target

def check_alerts(db: Session) -> tuple[int, int]:
    """Check every alert that is still watching. Returns (checked, triggered)."""
    alerts = db.scalars(select(Alert).where(Alert.triggered_at.is_(None))).all()
    if not alerts:
        return 0, 0
    
    provider_names = {code: name for code, name in db.execute(select(Provider.code, Provider.name))}
    latest_by_provider: dict[str, LatestRate] = {}
    now = datetime.now(timezone.utc)
    triggered = 0
    
    for alert in alerts:
        if alert.provider not in latest_by_provider:
            latest_by_provider[alert.provider] = _latest_rates(db, alert.provider)
            
        pair = _pair_rate(alert.base, alert.quote, latest_by_provider[alert.provider])
        if pair is None:
            continue
        
        current, rate_date = pair
        if not _is_met(alert.direction, current, alert.target_rate):
            continue
        
        alert.triggered_at = now
        alert.triggered_rate = current
        
        provider_name = provider_names.get(alert.provider, alert.provider)
        published = f"{rate_date.day} {rate_date:%b %Y}"
        add_notification(
            db,
            alert.user_id,
            title=(
                f"{alert.base} / {alert.quote} went {alert.direction} "
                f"{format_rate(alert.target_rate)}"
            ),
            body=f"The {provider_name} reference rate on {published} is {format_rate(current)}.",
            link=(
                f"/rates/{alert.base.lower()}" if alert.quote == HOME_CURRENCY else "/alerts"   
            ),
        )
        triggered += 1
        
    db.commit()
    return len(alerts), triggered

def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    with SessionLocal() as db:
        checked, triggered = check_alerts(db)
    print(f"Alerts checked: {checked}, triggered: {triggered}.")
    
if __name__ == "__main__":
    main()
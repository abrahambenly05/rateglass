import argparse
import logging
import sys
from collections.abc import Sequence
from datetime import UTC, date, datetime, timedelta
from time import monotonic

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.jobs.alerts import check_alerts
from app.models import Currency, ExchangeRate, Provider, SyncLog
from app.services.frankfurter import (
    FrankfurterClient,
    FrankfurterError,
    FrankfurterUnsupportedError,
    RateRecord,
)

logger = logging.getLogger(__name__)

QUOTE_CURRENCY = "IDR"
CHUNK_SIZE = 1000
# A "running" log older than this is treated as a crashed sync, not a running one.
SYNC_TIMEOUT = timedelta(minutes=15)
STALE_SYNC_MESSAGE = "Stopped before finishing"
# Added to the logs of a sync that saved its rates but could not check the rate alerts.
ALERT_CHECK_FAILED_MESSAGE = "Alert check failed"
# How long one provider may keep asking for rates. Vercel stops a function after 300 seconds,
# and a slow source could take longer than that for a single provider. Stopping earlier leaves
# time to save the rates that did arrive and to sync the next provider.
PROVIDER_TIME_LIMIT = timedelta(seconds=90)
# A sync without a start date reads this many days back instead of only the newest date.
# A source can publish more than one day between two syncs, and a scheduled sync can be
# skipped; reading a week back saves those days too. Stored rates are updated, not duplicated.
LOOKBACK_DAYS = 7


def default_start(today: date | None = None) -> date:
    """The first date a sync reads when no start date is given."""
    return (today or datetime.now(UTC).date()) - timedelta(days=LOOKBACK_DAYS)


def is_sync_running(db: Session) -> bool:
    """True if another sync started recently and has not finished yet."""
    cutoff = datetime.now(UTC) - SYNC_TIMEOUT
    running = db.scalar(
        select(SyncLog.id).where(SyncLog.status == "running", SyncLog.started_at >= cutoff).limit(1)
    )
    return running is not None


def close_stale_syncs(db: Session) -> int:
    """Mark "running" logs older than SYNC_TIMEOUT as failed, and return how many there were.

    A sync that is stopped from outside, e.g. when a serverless function reaches its time
    limit, never gets to finish its log. Without this, the log would show it as running forever.
    The finish time stays empty, because the moment it stopped is not known.
    """
    cutoff = datetime.now(UTC) - SYNC_TIMEOUT
    stale = db.scalars(
        select(SyncLog).where(SyncLog.status == "running", SyncLog.started_at < cutoff)
    ).all()
    for log in stale:
        log.status = "failed"
        log.message = STALE_SYNC_MESSAGE
    db.commit()
    return len(stale)


def _upsert_rates(db: Session, provider_code: str, records: Sequence[RateRecord]) -> int:
    """Insert rates, or update the rate if the same provider, pair and date already exist."""
    saved = 0
    for i in range(0, len(records), CHUNK_SIZE):
        chunk = records[i : i + CHUNK_SIZE]
        values = [
            {
                "provider_code": provider_code,
                "base": record.base,
                "quote": record.quote,
                "rate": record.rate,
                "rate_date": record.rate_date,
            }
            for record in chunk
        ]
        stmt = insert(ExchangeRate).values(values)
        stmt = stmt.on_conflict_do_update(
            constraint="uq_exchange_rates_provider_pair_date",
            set_={"rate": stmt.excluded.rate},
        )
        db.execute(stmt)
        saved += len(values)
    return saved


def _sync_message(skipped: list[str], not_reached: list[str], unpublished: list[str]) -> str | None:
    parts = []
    if skipped:
        parts.append(f"Skipped: {', '.join(skipped)}")
    if not_reached:
        parts.append(f"Time limit reached before: {', '.join(not_reached)}")
    if unpublished:
        parts.append(f"Not published: {', '.join(unpublished)}")
    return ". ".join(parts) or None


def sync_provider(
    db: Session,
    client: FrankfurterClient,
    provider_code: str,
    start: date | None = None,
    end: date | None = None,
    time_limit: timedelta | None = PROVIDER_TIME_LIMIT,
) -> SyncLog:
    """Save one provider's rates against IDR. Without a start date, reads the last week.

    No new currency is requested after the time limit. None means no limit.
    An error that stops the sync is written to the log instead of being raised, so the
    next provider still gets its turn.
    """
    if start is None:
        start = default_start()

    log = SyncLog(provider_code=provider_code, status="running")
    db.add(log)
    db.commit()

    bases = db.scalars(
        select(Currency.code)
        .where(Currency.is_active, Currency.code != QUOTE_CURRENCY)
        .order_by(Currency.code)
    ).all()

    rows_saved = 0
    skipped: list[str] = []
    # Currencies this provider never publishes (e.g. BI and INR). Expected, so not a failure.
    unpublished: list[str] = []
    # Currencies that were not requested because the time limit was reached first.
    not_reached: list[str] = []
    started = monotonic()

    try:
        for position, base in enumerate(bases):
            if time_limit is not None and monotonic() - started >= time_limit.total_seconds():
                not_reached = list(bases[position:])
                logger.warning(
                    "%s time limit reached, not requested: %s",
                    provider_code,
                    ", ".join(not_reached),
                )
                break
            try:
                records = client.fetch_rates(provider_code, base, [QUOTE_CURRENCY], start, end)
            except FrankfurterUnsupportedError:
                logger.info("%s does not publish %s, skipped", provider_code, base)
                unpublished.append(base)
                continue
            except FrankfurterError as exc:
                logger.warning("%s %s %s skipped: %s", provider_code, base, QUOTE_CURRENCY, exc)
                skipped.append(base)
                continue
            if not records:
                logger.warning(
                    "%s %s %s skipped: no data returned", provider_code, base, QUOTE_CURRENCY
                )
                skipped.append(base)
                continue
            rows_saved += _upsert_rates(db, provider_code, records)
        db.commit()
    except Exception as exc:
        db.rollback()
        logger.exception("%s sync failed", provider_code)
        kind = "Database error" if isinstance(exc, SQLAlchemyError) else "Unexpected error"
        log.status = "failed"
        log.message = f"{kind}: {exc.__class__.__name__}"
        rows_saved = 0
    else:
        published = len(bases) - len(unpublished)
        missing = len(skipped) + len(not_reached)
        if missing and missing == published:
            log.status = "failed"
        elif missing:
            log.status = "partial"
        else:
            log.status = "success"
        log.message = _sync_message(skipped, not_reached, unpublished)

    log.rows_saved = rows_saved
    log.finished_at = datetime.now(UTC)
    db.commit()
    return log


def _add_alert_failure(db: Session, logs: list[SyncLog], error: Exception) -> None:
    """Mention a failed alert check in this sync's logs. Their status stays: the rates are saved."""
    note = f"{ALERT_CHECK_FAILED_MESSAGE}: {error.__class__.__name__}"
    for log in logs:
        db.add(log)
        log.message = f"{log.message}. {note}" if log.message else note
    db.commit()


def run_sync(
    start: date | None = None,
    end: date | None = None,
    time_limit: timedelta | None = PROVIDER_TIME_LIMIT,
) -> list[SyncLog]:
    logs: list[SyncLog] = []
    with SessionLocal() as db, FrankfurterClient() as client:
        # Every way of starting a sync comes through here, so old unfinished logs are closed first.
        closed = close_stale_syncs(db)
        if closed:
            logger.warning("Marked %d unfinished sync log(s) as failed", closed)

        provider_codes = db.scalars(select(Provider.code).order_by(Provider.code)).all()
        for provider_code in provider_codes:
            log = sync_provider(db, client, provider_code, start, end, time_limit)
            # The caller reads the logs after this session is closed, and a rollback clears every
            # object in the session. Load the log now and detach it, so it stays readable.
            db.refresh(log)
            db.expunge(log)
            logs.append(log)

        # Check alerts against the newly saved rates. A failure here must not undo the sync.
        try:
            checked, triggered = check_alerts(db)
            logger.info("Alerts checked: %d, triggered: %d", checked, triggered)
        except Exception as exc:
            db.rollback()
            logger.exception("Alert check failed")
            _add_alert_failure(db, logs, exc)
    return logs


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync exchange rates from Frankfurter API.")
    parser.add_argument(
        "--from",
        dest="start",
        type=date.fromisoformat,
        help=f"Start date (YYYY-MM-DD). Defaults to {LOOKBACK_DAYS} days ago.",
    )
    parser.add_argument("--to", dest="end", type=date.fromisoformat, help="End date (YYYY-MM-DD)")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)

    # The command line is not stopped after 300 seconds like a Vercel function, so no time limit.
    logs = run_sync(args.start, args.end, time_limit=None)
    for log in logs:
        print(
            f"{log.provider_code}: {log.status}, {log.rows_saved} rows saved. {log.message or ''}"
        )

    # A non-zero exit code turns the GitHub Actions run red, so a failed sync or alert check
    # gets noticed. A partial sync still saved rates, so it does not count as a failure.
    if any(
        log.status == "failed" or ALERT_CHECK_FAILED_MESSAGE in (log.message or "") for log in logs
    ):
        sys.exit(1)


if __name__ == "__main__":
    main()

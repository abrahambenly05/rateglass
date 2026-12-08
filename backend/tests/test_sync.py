from datetime import date
from decimal import Decimal

import httpx
import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.jobs.sync import default_start, sync_provider
from app.models import ExchangeRate
from app.services.frankfurter import (
    FrankfurterClient,
    FrankfurterError,
    FrankfurterUnsupportedError,
    RateRecord,
)

RATE_DATE = date(2026, 11, 25)
# Dummy reference rates, not real market data.
DUMMY_RATES = {"EUR": Decimal("18000"), "JPY": Decimal("105"), "USD": Decimal("16000")}


class FakeClient:
    """Answers like FrankfurterClient, without calling the internet."""

    def __init__(self, errors: dict[str, FrankfurterError] | None = None) -> None:
        self.errors = errors or {}
        # The start date of every request, to check which days a sync asks for.
        self.starts: list[date | None] = []

    def fetch_rates(self, provider, base, quotes=None, start=None, end=None) -> list[RateRecord]:
        self.starts.append(start)
        if base in self.errors:
            raise self.errors[base]
        return [RateRecord(rate_date=RATE_DATE, base=base, quote="IDR", rate=DUMMY_RATES[base])]


def stored_rates(db: Session) -> int:
    return db.scalar(select(func.count()).select_from(ExchangeRate)) or 0


def test_sync_saves_every_currency(db_session: Session) -> None:
    log = sync_provider(db_session, FakeClient(), "BI")

    assert log.status == "success"
    assert log.rows_saved == 3
    assert log.message is None
    assert stored_rates(db_session) == 3


def test_unpublished_currency_is_not_a_failure(db_session: Session) -> None:
    client = FakeClient({"JPY": FrankfurterUnsupportedError("BI doesn't quote JPY")})

    log = sync_provider(db_session, client, "BI")

    assert log.status == "success"
    assert log.rows_saved == 2
    assert log.message == "Not published: JPY"


def test_api_error_makes_the_sync_partial(db_session: Session) -> None:
    client = FakeClient({"JPY": FrankfurterError("Frankfurter API is unreachable")})

    log = sync_provider(db_session, client, "BI")

    assert log.status == "partial"
    assert log.message == "Skipped: JPY"


def test_sync_fails_when_no_published_currency_is_saved(db_session: Session) -> None:
    client = FakeClient(
        {
            "EUR": FrankfurterError("Server error 503"),
            "JPY": FrankfurterUnsupportedError("BI doesn't quote JPY"),
            "USD": FrankfurterError("Server error 503"),
        }
    )

    log = sync_provider(db_session, client, "BI")

    assert log.status == "failed"
    assert log.rows_saved == 0
    assert log.message == "Skipped: EUR, USD. Not published: JPY"


def test_default_start_reads_a_week_back() -> None:
    assert default_start(date(2026, 12, 8)) == date(2026, 12, 1)


def test_sync_without_a_start_date_reads_the_last_week(db_session: Session) -> None:
    client = FakeClient()

    sync_provider(db_session, client, "BI")

    assert client.starts
    assert set(client.starts) == {default_start()}


def test_sync_keeps_the_start_date_it_is_given(db_session: Session) -> None:
    client = FakeClient()

    sync_provider(db_session, client, "BI", start=date(2024, 1, 1))

    assert set(client.starts) == {date(2024, 1, 1)}


def test_reading_the_same_days_again_does_not_duplicate_rates(db_session: Session) -> None:
    sync_provider(db_session, FakeClient(), "BI")
    sync_provider(db_session, FakeClient(), "BI")

    assert stored_rates(db_session) == 3


def _client_answering(status_code: int, message: str) -> FrankfurterClient:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(status_code, json={"message": message})

    return FrankfurterClient(
        base_url="https://frankfurter.test", transport=httpx.MockTransport(handler)
    )


def test_client_reports_currencies_a_provider_does_not_publish() -> None:
    with _client_answering(422, "BI doesn't quote INR; try base=IDR") as client:
        with pytest.raises(FrankfurterUnsupportedError):
            client.fetch_rates("BI", "INR", ["IDR"])


def test_client_reports_other_errors_as_normal_failures() -> None:
    with _client_answering(422, "Invalid date range") as client:
        with pytest.raises(FrankfurterError) as error:
            client.fetch_rates("BI", "USD", ["IDR"])

    assert not isinstance(error.value, FrankfurterUnsupportedError)

from datetime import UTC, date, datetime, timedelta
from decimal import Decimal, DivisionByZero

import httpx
import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session, sessionmaker

from app.jobs import sync as sync_module
from app.jobs.sync import (
    PROVIDER_TIME_LIMIT,
    STALE_SYNC_MESSAGE,
    close_stale_syncs,
    default_start,
    is_sync_running,
    run_sync,
    sync_provider,
)
from app.models import ExchangeRate, SyncLog
from app.services.frankfurter import (
    FrankfurterClient,
    FrankfurterError,
    FrankfurterUnsupportedError,
    RateRecord,
)

RATE_DATE = date(2026, 11, 25)
# Dummy reference rates, not real market data.
DUMMY_RATES = {"EUR": Decimal("18000"), "JPY": Decimal("105"), "USD": Decimal("16000")}


class FakeClock:
    """A clock that only moves when a test moves it, so no test has to wait."""

    def __init__(self) -> None:
        self.seconds = 0.0

    def __call__(self) -> float:
        return self.seconds


class FakeClient:
    """Answers like FrankfurterClient, without calling the internet.

    With a clock, every request takes 60 seconds on that clock.
    """

    def __init__(
        self,
        errors: dict[str, FrankfurterError] | None = None,
        clock: FakeClock | None = None,
    ) -> None:
        self.errors = errors or {}
        self.clock = clock
        # The start date of every request, to check which days a sync asks for.
        self.starts: list[date | None] = []

    def __enter__(self) -> "FakeClient":
        return self

    def __exit__(self, *exc_info: object) -> None:
        return None

    def fetch_rates(self, provider, base, quotes=None, start=None, end=None) -> list[RateRecord]:
        self.starts.append(start)
        if self.clock is not None:
            self.clock.seconds += 60
        if base in self.errors:
            raise self.errors[base]
        return [RateRecord(rate_date=RATE_DATE, base=base, quote="IDR", rate=DUMMY_RATES[base])]


class BrokenForBI(FakeClient):
    """Fails on BI's second currency with an error the sync does not expect."""

    def fetch_rates(self, provider, base, quotes=None, start=None, end=None) -> list[RateRecord]:
        if provider == "BI" and base == "JPY":
            raise RuntimeError("Something nobody planned for")
        return super().fetch_rates(provider, base, quotes, start, end)


@pytest.fixture
def clock(monkeypatch: pytest.MonkeyPatch) -> FakeClock:
    fake_clock = FakeClock()
    monkeypatch.setattr(sync_module, "monotonic", fake_clock)
    return fake_clock


def stored_rates(db: Session) -> int:
    return db.scalar(select(func.count()).select_from(ExchangeRate)) or 0


def running_log(provider_code: str, started_ago: timedelta) -> SyncLog:
    """A sync log that was started some time ago and never finished."""
    return SyncLog(
        provider_code=provider_code,
        status="running",
        started_at=datetime.now(UTC) - started_ago,
    )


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


def test_default_start_reads_two_weeks_back() -> None:
    assert default_start(date(2026, 12, 15)) == date(2026, 12, 1)


def test_sync_without_a_start_date_reads_the_last_two_weeks(db_session: Session) -> None:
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


def test_close_stale_syncs_fails_only_old_running_logs(db_session: Session) -> None:
    stale = running_log("BI", timedelta(hours=10))
    recent = running_log("ECB", timedelta(minutes=5))
    finished = SyncLog(
        provider_code="BI",
        status="success",
        started_at=datetime.now(UTC) - timedelta(hours=10),
        finished_at=datetime.now(UTC) - timedelta(hours=10),
        rows_saved=14,
    )
    db_session.add_all([stale, recent, finished])
    db_session.commit()

    assert close_stale_syncs(db_session) == 1

    for log in (stale, recent, finished):
        db_session.refresh(log)
    assert stale.status == "failed"
    assert stale.message == STALE_SYNC_MESSAGE
    # The moment it stopped is not known, so no finish time is made up.
    assert stale.finished_at is None
    # A sync that started a few minutes ago may still be working.
    assert recent.status == "running"
    assert is_sync_running(db_session)
    assert finished.status == "success"


def test_run_sync_closes_a_sync_that_never_finished(
    db_session: Session,
    session_factory: sessionmaker[Session],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    stale = running_log("BI", timedelta(hours=10))
    db_session.add(stale)
    db_session.commit()
    # The test database and a fake client, so the sync never calls the internet.
    monkeypatch.setattr(sync_module, "SessionLocal", session_factory)
    monkeypatch.setattr(sync_module, "FrankfurterClient", FakeClient)

    logs = run_sync()

    assert [(log.provider_code, log.status) for log in logs] == [
        ("BI", "success"),
        ("ECB", "success"),
    ]
    db_session.refresh(stale)
    assert stale.status == "failed"
    assert stale.message == STALE_SYNC_MESSAGE


def test_sync_stops_at_the_time_limit_and_keeps_what_it_has(
    db_session: Session, clock: FakeClock
) -> None:
    # EUR starts at 0 seconds and JPY at 60. USD would start at 120, after the 90-second limit.
    log = sync_provider(db_session, FakeClient(clock=clock), "BI", time_limit=timedelta(seconds=90))

    assert log.status == "partial"
    assert log.rows_saved == 2
    assert log.message == "Time limit reached before: USD"
    assert log.finished_at is not None
    assert stored_rates(db_session) == 2


def test_sync_fails_when_the_time_runs_out_before_any_rate_is_saved(
    db_session: Session, clock: FakeClock
) -> None:
    unreachable = FrankfurterError("Frankfurter API is unreachable")
    client = FakeClient({"EUR": unreachable, "JPY": unreachable}, clock=clock)

    log = sync_provider(db_session, client, "BI", time_limit=timedelta(seconds=90))

    assert log.status == "failed"
    assert log.rows_saved == 0
    assert log.message == "Skipped: EUR, JPY. Time limit reached before: USD"


def test_a_slow_provider_does_not_use_up_the_time_of_the_next_one(
    db_session: Session,
    session_factory: sessionmaker[Session],
    monkeypatch: pytest.MonkeyPatch,
    clock: FakeClock,
) -> None:
    monkeypatch.setattr(sync_module, "SessionLocal", session_factory)
    monkeypatch.setattr(sync_module, "FrankfurterClient", lambda: FakeClient(clock=clock))

    logs = run_sync(time_limit=timedelta(seconds=90))

    assert [(log.provider_code, log.status, log.rows_saved) for log in logs] == [
        ("BI", "partial", 2),
        ("ECB", "partial", 2),
    ]


def test_command_line_sync_has_no_time_limit(
    db_session: Session,
    session_factory: sessionmaker[Session],
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
    clock: FakeClock,
) -> None:
    monkeypatch.setattr(sync_module, "SessionLocal", session_factory)
    monkeypatch.setattr(sync_module, "FrankfurterClient", lambda: FakeClient(clock=clock))
    monkeypatch.setattr("sys.argv", ["sync"])

    sync_module.main()

    output = capsys.readouterr().out
    assert "BI: success, 3 rows saved." in output
    assert "ECB: success, 3 rows saved." in output


def test_unexpected_error_fails_only_that_provider(
    db_session: Session,
    session_factory: sessionmaker[Session],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(sync_module, "SessionLocal", session_factory)
    monkeypatch.setattr(sync_module, "FrankfurterClient", BrokenForBI)

    logs = run_sync()

    assert [(log.provider_code, log.status, log.rows_saved, log.message) for log in logs] == [
        ("BI", "failed", 0, "Unexpected error: RuntimeError"),
        ("ECB", "success", 3, None),
    ]
    assert all(log.finished_at is not None for log in logs)
    # No log is left on "running", so the next sync is not blocked.
    assert not is_sync_running(db_session)
    # BI's first currency is not kept: a failed sync saves nothing. The 3 rates are ECB's.
    assert stored_rates(db_session) == 3


def test_database_error_is_reported_after_the_sync(
    db_session: Session,
    session_factory: sessionmaker[Session],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def broken_upsert(*args: object) -> int:
        raise OperationalError("INSERT", {}, Exception("connection lost"))

    monkeypatch.setattr(sync_module, "SessionLocal", session_factory)
    monkeypatch.setattr(sync_module, "FrankfurterClient", FakeClient)
    monkeypatch.setattr(sync_module, "_upsert_rates", broken_upsert)

    logs = run_sync()

    # The session is closed here, as it is for the cron endpoint and the command line.
    assert [(log.provider_code, log.status, log.message) for log in logs] == [
        ("BI", "failed", "Database error: OperationalError"),
        ("ECB", "failed", "Database error: OperationalError"),
    ]


@pytest.mark.parametrize(
    "error",
    [OperationalError("SELECT", {}, Exception("connection lost")), DivisionByZero()],
    ids=["database error", "unexpected error"],
)
def test_failed_alert_check_is_shown_in_the_sync_logs(
    db_session: Session,
    session_factory: sessionmaker[Session],
    monkeypatch: pytest.MonkeyPatch,
    error: Exception,
) -> None:
    def broken_alert_check(db: Session) -> tuple[int, int]:
        db.scalar(select(func.count()).select_from(ExchangeRate))
        raise error

    client = FakeClient({"JPY": FrankfurterUnsupportedError("BI doesn't quote JPY")})
    monkeypatch.setattr(sync_module, "SessionLocal", session_factory)
    monkeypatch.setattr(sync_module, "FrankfurterClient", lambda: client)
    monkeypatch.setattr(sync_module, "check_alerts", broken_alert_check)

    logs = run_sync()

    # The rates are saved, so both syncs still count as successful.
    assert [(log.provider_code, log.status, log.rows_saved) for log in logs] == [
        ("BI", "success", 2),
        ("ECB", "success", 2),
    ]
    assert stored_rates(db_session) == 4
    # The admin panel reads the messages from the database.
    messages = db_session.scalars(select(SyncLog.message)).all()
    assert messages == [f"Not published: JPY. Alert check failed: {type(error).__name__}"] * 2


def test_command_line_exits_with_an_error_when_a_provider_failed(
    db_session: Session,
    session_factory: sessionmaker[Session],
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.setattr(sync_module, "SessionLocal", session_factory)
    monkeypatch.setattr(sync_module, "FrankfurterClient", BrokenForBI)
    monkeypatch.setattr("sys.argv", ["sync"])

    with pytest.raises(SystemExit) as error:
        sync_module.main()

    assert error.value.code == 1
    # Both results are printed first, so the GitHub Actions log shows what went wrong.
    output = capsys.readouterr().out
    assert "BI: failed, 0 rows saved. Unexpected error: RuntimeError" in output
    assert "ECB: success, 3 rows saved." in output


def test_command_line_exits_with_an_error_when_the_alert_check_failed(
    db_session: Session,
    session_factory: sessionmaker[Session],
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    def broken_alert_check(db: Session) -> tuple[int, int]:
        raise DivisionByZero

    monkeypatch.setattr(sync_module, "SessionLocal", session_factory)
    monkeypatch.setattr(sync_module, "FrankfurterClient", FakeClient)
    monkeypatch.setattr(sync_module, "check_alerts", broken_alert_check)
    monkeypatch.setattr("sys.argv", ["sync"])

    with pytest.raises(SystemExit) as error:
        sync_module.main()

    assert error.value.code == 1
    output = capsys.readouterr().out
    assert "BI: success, 3 rows saved. Alert check failed: DivisionByZero" in output


def test_command_line_accepts_a_partial_sync(
    db_session: Session,
    session_factory: sessionmaker[Session],
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    client = FakeClient({"JPY": FrankfurterError("Frankfurter API is unreachable")})
    monkeypatch.setattr(sync_module, "SessionLocal", session_factory)
    monkeypatch.setattr(sync_module, "FrankfurterClient", lambda: client)
    monkeypatch.setattr("sys.argv", ["sync"])

    # Returns normally: main() would raise SystemExit if the sync counted as failed.
    sync_module.main()

    assert "BI: partial, 2 rows saved. Skipped: JPY" in capsys.readouterr().out


def test_both_providers_fit_in_one_vercel_function() -> None:
    # The last request may start just before the limit: 2 attempts of up to 20 seconds each
    # (10 to connect, 10 to read), with a 1-second pause between them.
    last_request = timedelta(seconds=41)

    assert 2 * (PROVIDER_TIME_LIMIT + last_request) < timedelta(seconds=300)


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

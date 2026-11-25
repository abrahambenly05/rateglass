from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.jobs import scheduler as scheduler_module
from app.jobs.scheduler import SYNC_JOB_ID, create_scheduler, scheduled_sync
from app.models import SyncLog

JAKARTA = ZoneInfo("Asia/Jakarta")


@pytest.fixture(autouse=True)
def default_schedule(monkeypatch: pytest.MonkeyPatch) -> None:
    """Test the default schedule, even if .env sets another SYNC_CRON."""
    monkeypatch.setattr(settings, "sync_cron", "30 12,23 * * mon-fri")
    monkeypatch.setattr(settings, "sync_timezone", "Asia/Jakarta")


@pytest.fixture
def fake_run_sync(
    monkeypatch: pytest.MonkeyPatch, session_factory: sessionmaker[Session]
) -> list[bool]:
    """Replace the real sync (which calls the internet) and use the test database."""
    calls: list[bool] = []

    def fake_sync() -> list[SyncLog]:
        calls.append(True)
        return []

    monkeypatch.setattr(scheduler_module, "SessionLocal", session_factory)
    monkeypatch.setattr(scheduler_module, "run_sync", fake_sync)
    return calls


def test_scheduler_is_off_during_tests() -> None:
    assert settings.scheduler_enabled is False


def test_sync_job_runs_twice_on_weekdays() -> None:
    job = create_scheduler().get_job(SYNC_JOB_ID)
    assert job is not None

    def next_run(after: datetime) -> datetime:
        return job.trigger.get_next_fire_time(None, after)

    # Tuesday 24 Nov 2026, 09:00 WIB -> same day 12:30 -> same day 23:30.
    tuesday_morning = datetime(2026, 11, 24, 9, 0, tzinfo=JAKARTA)
    assert next_run(tuesday_morning) == datetime(2026, 11, 24, 12, 30, tzinfo=JAKARTA)
    assert next_run(datetime(2026, 11, 24, 13, 0, tzinfo=JAKARTA)) == datetime(
        2026, 11, 24, 23, 30, tzinfo=JAKARTA
    )


def test_sync_job_skips_weekends() -> None:
    job = create_scheduler().get_job(SYNC_JOB_ID)
    assert job is not None

    # Friday 27 Nov 2026 after the last run -> Monday, 30 Nov 12:30.
    friday_night = datetime(2026, 11, 27, 23, 45, tzinfo=JAKARTA)
    assert job.trigger.get_next_fire_time(None, friday_night) == datetime(
        2026, 11, 30, 12, 30, tzinfo=JAKARTA
    )


def test_scheduled_sync_runs_when_idle(fake_run_sync: list[bool]) -> None:
    scheduled_sync()

    assert fake_run_sync == [True]


def test_scheduled_sync_skips_while_another_sync_runs(
    fake_run_sync: list[bool], db_session: Session
) -> None:
    db_session.add(SyncLog(provider_code="BI", status="running"))
    db_session.commit()

    scheduled_sync()

    assert fake_run_sync == []

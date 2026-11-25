"""Runs the rate sync on a schedule inside the API process."""

import logging

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger

from app.core.config import settings
from app.db.session import SessionLocal
from app.jobs.sync import is_sync_running, run_sync

logger = logging.getLogger(__name__)

SYNC_JOB_ID = "sync_rates"


def scheduled_sync() -> None:
    """Sync every provider and check alerts, unless a sync is already running."""
    with SessionLocal() as db:
        if is_sync_running(db):
            logger.info("Scheduled sync skipped: another sync is still running.")
            return

    try:
        logs = run_sync()
    except Exception:
        # Keep the scheduler alive; the next run will try again.
        logger.exception("Scheduled sync failed")
        return

    for log in logs:
        logger.info(
            "Scheduled sync %s: %s, %d rows saved", log.provider_code, log.status, log.rows_saved
        )


def create_scheduler() -> BackgroundScheduler:
    scheduler = BackgroundScheduler(timezone=settings.sync_timezone)
    scheduler.add_job(
        scheduled_sync,
        CronTrigger.from_crontab(settings.sync_cron, timezone=settings.sync_timezone),
        id=SYNC_JOB_ID,
        name="Sync exchange rates",
        max_instances=1,
        # If the server was asleep at sync time, run once when it wakes up (within 1 hour).
        coalesce=True,
        misfire_grace_time=60 * 60,
    )
    return scheduler

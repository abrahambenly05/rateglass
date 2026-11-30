import secrets
from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, status
from pydantic import BaseModel

from app.api.deps import DbSession
from app.core.config import settings
from app.jobs.sync import is_sync_running, run_sync

# Called by Vercel Cron Jobs, not by users, so it is left out of the API docs.
router = APIRouter(prefix="/cron", tags=["cron"], include_in_schema=False)


class ProviderSyncResult(BaseModel):
    provider: str
    status: str
    rows_saved: int


class CronSyncResult(BaseModel):
    detail: str
    results: list[ProviderSyncResult]


def _check_cron_secret(authorization: str | None) -> None:
    """Only requests with the configured secret may start a sync."""
    secret = settings.cron_secret
    expected = f"Bearer {secret}".encode()
    if (
        not secret
        or authorization is None
        or not secrets.compare_digest(authorization.encode(), expected)
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authorized.")


@router.get("/sync", response_model=CronSyncResult)
def cron_sync(
    db: DbSession, authorization: Annotated[str | None, Header()] = None
) -> CronSyncResult:
    _check_cron_secret(authorization)

    # Another sync (admin, GitHub Actions or an earlier cron) is still going: skip this one.
    if is_sync_running(db):
        return CronSyncResult(detail="A sync is already running.", results=[])

    logs = run_sync()
    return CronSyncResult(
        detail="Sync finished.",
        results=[
            ProviderSyncResult(
                provider=log.provider_code, status=log.status, rows_saved=log.rows_saved
            )
            for log in logs
        ],
    )

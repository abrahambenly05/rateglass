from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.api.routes import cron as cron_routes
from app.core.config import settings

SECRET = "test-cron-secret"


@pytest.fixture
def cron_secret(monkeypatch: pytest.MonkeyPatch) -> str:
    monkeypatch.setattr(settings, "cron_secret", SECRET)
    return SECRET


@pytest.fixture
def sync_calls(monkeypatch: pytest.MonkeyPatch) -> list[bool]:
    """Replaces the real sync, so the tests never call the Frankfurter API."""
    calls: list[bool] = []

    def fake_run_sync() -> list[SimpleNamespace]:
        calls.append(True)
        return [
            SimpleNamespace(provider_code="BI", status="success", rows_saved=19),
            SimpleNamespace(provider_code="ECB", status="success", rows_saved=19),
        ]

    monkeypatch.setattr(cron_routes, "is_sync_running", lambda db: False)
    monkeypatch.setattr(cron_routes, "run_sync", fake_run_sync)
    return calls


def test_cron_sync_is_off_without_a_secret(
    client: TestClient, sync_calls: list[bool], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "cron_secret", None)

    response = client.get("/cron/sync", headers={"Authorization": "Bearer anything"})

    assert response.status_code == 401
    assert sync_calls == []


def test_cron_sync_rejects_a_missing_header(
    client: TestClient, cron_secret: str, sync_calls: list[bool]
) -> None:
    response = client.get("/cron/sync")

    assert response.status_code == 401
    assert sync_calls == []


def test_cron_sync_rejects_a_wrong_secret(
    client: TestClient, cron_secret: str, sync_calls: list[bool]
) -> None:
    response = client.get("/cron/sync", headers={"Authorization": "Bearer wrong-secret"})

    assert response.status_code == 401
    assert sync_calls == []


def test_cron_sync_runs_with_the_secret(
    client: TestClient, cron_secret: str, sync_calls: list[bool]
) -> None:
    response = client.get("/cron/sync", headers={"Authorization": f"Bearer {cron_secret}"})

    assert response.status_code == 200
    assert response.json() == {
        "detail": "Sync finished.",
        "results": [
            {"provider": "BI", "status": "success", "rows_saved": 19},
            {"provider": "ECB", "status": "success", "rows_saved": 19},
        ],
    }
    assert sync_calls == [True]


def test_cron_sync_skips_while_another_sync_runs(
    client: TestClient,
    cron_secret: str,
    sync_calls: list[bool],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(cron_routes, "is_sync_running", lambda db: True)

    response = client.get("/cron/sync", headers={"Authorization": f"Bearer {cron_secret}"})

    assert response.status_code == 200
    assert response.json() == {"detail": "A sync is already running.", "results": []}
    assert sync_calls == []

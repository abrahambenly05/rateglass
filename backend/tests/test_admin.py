import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.routes import admin as admin_routes
from app.models import Currency


def test_admin_requires_login(client: TestClient) -> None:
    response = client.get("/admin/overview")

    assert response.status_code == 401


def test_admin_rejects_regular_user(client: TestClient, user_headers: dict[str, str]) -> None:
    response = client.get("/admin/overview", headers=user_headers)

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required."


def test_admin_overview_returns_counts(client: TestClient, admin_headers: dict[str, str]) -> None:
    response = client.get("/admin/overview", headers=admin_headers)

    assert response.status_code == 200
    body = response.json()
    assert body["users"] == 1
    assert body["rates_stored"] == 0
    assert body["active_alerts"] == 0
    assert body["last_sync"] is None
    assert [provider["code"] for provider in body["providers"]] == ["BI", "ECB"]


def test_admin_can_hide_currency(
    client: TestClient, admin_headers: dict[str, str], db_session: Session
) -> None:
    response = client.patch(
        "/admin/currencies/jpy", json={"is_active": False}, headers=admin_headers
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is False
    assert db_session.get(Currency, "JPY", populate_existing=True).is_active is False


def test_admin_cannot_hide_home_currency(client: TestClient, admin_headers: dict[str, str]) -> None:
    response = client.patch(
        "/admin/currencies/IDR", json={"is_active": False}, headers=admin_headers
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "The home currency cannot be hidden."


def test_admin_unknown_currency_returns_404(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    response = client.patch(
        "/admin/currencies/XYZ", json={"is_active": False}, headers=admin_headers
    )

    assert response.status_code == 404


def test_admin_sync_runs_before_responding(
    client: TestClient, admin_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    calls: list[bool] = []
    monkeypatch.setattr(admin_routes, "is_sync_running", lambda db: False)
    monkeypatch.setattr(admin_routes, "run_sync", lambda: calls.append(True))

    response = client.post("/admin/sync", headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["detail"] == "Sync finished."
    assert calls == [True]


def test_admin_sync_rejects_while_running(
    client: TestClient, admin_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    calls: list[bool] = []
    monkeypatch.setattr(admin_routes, "is_sync_running", lambda db: True)
    monkeypatch.setattr(admin_routes, "run_sync", lambda: calls.append(True))

    response = client.post("/admin/sync", headers=admin_headers)

    assert response.status_code == 409
    assert response.json()["detail"] == "A sync is already running."
    assert calls == []


def test_admin_sync_rejects_regular_user(client: TestClient, user_headers: dict[str, str]) -> None:
    response = client.post("/admin/sync", headers=user_headers)

    assert response.status_code == 403

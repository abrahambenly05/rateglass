from fastapi.testclient import TestClient

from tests.conftest import auth_headers

ALERT_PAYLOAD = {"base": "usd", "direction": "above", "target_rate": "16500.5"}


def test_create_alert_requires_login(client: TestClient) -> None:
    response = client.post("/alerts", json=ALERT_PAYLOAD)

    assert response.status_code == 401


def test_create_alert_returns_201(client: TestClient, user_headers: dict[str, str]) -> None:
    response = client.post("/alerts", json=ALERT_PAYLOAD, headers=user_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["base"] == "USD"
    assert body["quote"] == "IDR"
    assert body["provider"] == "BI"
    assert body["target_rate"] == 16500.5
    assert body["triggered_at"] is None


def test_create_alert_with_unknown_currency_returns_422(
    client: TestClient, user_headers: dict[str, str]
) -> None:
    payload = {**ALERT_PAYLOAD, "base": "ABC"}

    response = client.post("/alerts", json=payload, headers=user_headers)

    assert response.status_code == 422
    assert "ABC" in response.json()["detail"]


def test_create_alert_with_same_currency_returns_422(
    client: TestClient, user_headers: dict[str, str]
) -> None:
    payload = {**ALERT_PAYLOAD, "base": "IDR"}

    response = client.post("/alerts", json=payload, headers=user_headers)

    assert response.status_code == 422


def test_users_only_see_their_own_alerts(
    client: TestClient, user_headers: dict[str, str], make_user
) -> None:
    other_headers = auth_headers(make_user(email="other@example.com"))
    client.post("/alerts", json=ALERT_PAYLOAD, headers=user_headers)

    assert len(client.get("/alerts", headers=user_headers).json()) == 1
    assert client.get("/alerts", headers=other_headers).json() == []


def test_other_users_alert_returns_404(
    client: TestClient, user_headers: dict[str, str], make_user
) -> None:
    other_headers = auth_headers(make_user(email="other@example.com"))
    alert_id = client.post("/alerts", json=ALERT_PAYLOAD, headers=user_headers).json()["id"]

    update = client.patch(
        f"/alerts/{alert_id}", json={"target_rate": "17000"}, headers=other_headers
    )
    delete = client.delete(f"/alerts/{alert_id}", headers=other_headers)

    assert update.status_code == 404
    assert update.json()["detail"] == "Alert not found."
    assert delete.status_code == 404


def test_delete_own_alert_returns_204(client: TestClient, user_headers: dict[str, str]) -> None:
    alert_id = client.post("/alerts", json=ALERT_PAYLOAD, headers=user_headers).json()["id"]

    response = client.delete(f"/alerts/{alert_id}", headers=user_headers)

    assert response.status_code == 204
    assert client.get("/alerts", headers=user_headers).json() == []

from fastapi.testclient import TestClient

from app.models import User
from tests.conftest import DEFAULT_PASSWORD

REGISTER_PAYLOAD = {
    "email": "New.User@example.com",
    "full_name": " New User ",
    "password": "password123",
}


def test_register_returns_token_and_normalized_user(client: TestClient) -> None:
    response = client.post("/auth/register", json=REGISTER_PAYLOAD)

    assert response.status_code == 201
    body = response.json()
    assert body["access_token"]
    assert body["token_type"] == "bearer"
    assert body["user"]["email"] == "new.user@example.com"
    assert body["user"]["full_name"] == "New User"
    assert body["user"]["is_admin"] is False


def test_register_duplicate_email_returns_409(client: TestClient, user: User) -> None:
    payload = {**REGISTER_PAYLOAD, "email": "USER@example.com"}

    response = client.post("/auth/register", json=payload)

    assert response.status_code == 409
    assert response.json()["detail"] == "Email is already registered."


def test_register_short_password_422(client: TestClient) -> None:
    payload = {**REGISTER_PAYLOAD, "password": "short"}

    response = client.post("/auth/register", json=payload)

    assert response.status_code == 422


def test_login_returns_token(client: TestClient, user: User) -> None:
    response = client.post(
        "/auth/login", json={"email": "user@example.com", "password": DEFAULT_PASSWORD}
    )

    assert response.status_code == 200
    assert response.json()["user"]["email"] == "user@example.com"


def test_login_wrong_password_returns_401(client: TestClient, user: User) -> None:
    response = client.post(
        "/auth/login", json={"email": "user@example.com", "password": "wrong-password"}
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password."


def test_login_disabled_account_returns_403(client: TestClient, make_user) -> None:
    make_user(email="disabled@example.com", is_active=False)

    response = client.post(
        "/auth/login", json={"email": "disabled@example.com", "password": DEFAULT_PASSWORD}
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "This account is disabled."


def test_me_without_token_returns_401(client: TestClient) -> None:
    response = client.get("/auth/me")

    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated."


def test_me_with_invalid_token_returns_401(client: TestClient) -> None:
    response = client.get("/auth/me", headers={"Authorization": "Bearer not-a-real-token"})

    assert response.status_code == 401


def test_me_returns_current_user(client: TestClient, user_headers: dict[str, str]) -> None:
    response = client.get("/auth/me", headers=user_headers)

    assert response.status_code == 200
    assert response.json()["email"] == "user@example.com"


def test_delete_account_with_wrong_password_returns_400(
    client: TestClient, user_headers: dict[str, str]
) -> None:
    # httpx's client.delete() has no json argument, so the body is sent with request().
    response = client.request(
        "DELETE", "/auth/me", headers=user_headers, json={"password": "wrong-password"}
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Password is incorrect."


def test_delete_account_removes_user(client: TestClient, user_headers: dict[str, str]) -> None:
    response = client.request(
        "DELETE", "/auth/me", headers=user_headers, json={"password": DEFAULT_PASSWORD}
    )
    assert response.status_code == 204

    login = client.post(
        "/auth/login", json={"email": "user@example.com", "password": DEFAULT_PASSWORD}
    )
    assert login.status_code == 401

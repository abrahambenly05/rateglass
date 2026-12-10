from datetime import date
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.cache import PUBLIC_CACHE_CONTROL
from app.models import ExchangeRate

# Dummy reference rate, not real market data.
RATE_DAY = date(2026, 11, 19)
NEXT_DAY = date(2026, 11, 20)


@pytest.fixture
def usd_rate(db_session: Session) -> None:
    db_session.add(
        ExchangeRate(
            provider_code="BI",
            base="USD",
            quote="IDR",
            rate=Decimal("16000"),
            rate_date=RATE_DAY,
        )
    )
    db_session.commit()


@pytest.mark.parametrize(
    ("path", "params"),
    [
        ("/currencies", {}),
        ("/rates/latest", {}),
        (
            "/rates/history",
            {"base": "USD", "start": RATE_DAY.isoformat(), "end": RATE_DAY.isoformat()},
        ),
    ],
)
def test_public_rate_data_can_be_cached(
    client: TestClient, usd_rate: None, path: str, params: dict[str, str]
) -> None:
    response = client.get(path, params=params)

    assert response.status_code == 200
    assert response.headers["cache-control"] == PUBLIC_CACHE_CONTROL


@pytest.mark.parametrize(
    ("params", "status"),
    [
        # Unknown provider
        ({"base": "USD", "provider": "XYZ"}, 404),
        # No rates in the range
        ({"base": "EUR", "start": RATE_DAY.isoformat(), "end": RATE_DAY.isoformat()}, 404),
        # Start after end
        ({"base": "USD", "start": NEXT_DAY.isoformat(), "end": RATE_DAY.isoformat()}, 422),
        # Invalid currency code
        ({"base": "US"}, 422),
    ],
)
def test_errors_are_not_cached(
    client: TestClient, usd_rate: None, params: dict[str, str], status: int
) -> None:
    response = client.get("/rates/history", params=params)

    assert response.status_code == status
    assert "cache-control" not in response.headers


def test_other_endpoints_are_not_cached(client: TestClient, user_headers: dict[str, str]) -> None:
    assert "cache-control" not in client.get("/health").headers
    assert "cache-control" not in client.get("/auth/me", headers=user_headers).headers

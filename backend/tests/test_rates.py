from datetime import date
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import ExchangeRate

# Dummy reference rates, not real market data.
PREVIOUS_DAY = date(2026, 11, 18)
LATEST_DAY = date(2026, 11, 19)


@pytest.fixture
def usd_rates(db_session: Session) -> None:
    db_session.add_all(
        [
            ExchangeRate(
                provider_code="BI",
                base="USD",
                quote="IDR",
                rate=Decimal("16000"),
                rate_date=PREVIOUS_DAY,
            ),
            ExchangeRate(
                provider_code="BI",
                base="USD",
                quote="IDR",
                rate=Decimal("16200"),
                rate_date=LATEST_DAY,
            ),
        ]
    )
    db_session.commit()


def test_latest_rates_include_daily_change(client: TestClient, usd_rates: None) -> None:
    response = client.get("/rates/latest")

    assert response.status_code == 200
    [usd] = response.json()["rates"]
    assert usd["base"] == "USD"
    assert usd["rate"] == 16200
    assert usd["previous_rate"] == 16000
    assert usd["change"] == 200
    assert usd["change_percent"] == 1.25
    assert usd["rate_date"] == LATEST_DAY.isoformat()


def test_latest_rates_for_provider_without_data_is_empty(
    client: TestClient, usd_rates: None
) -> None:
    response = client.get("/rates/latest", params={"provider": "ECB"})

    assert response.status_code == 200
    assert response.json()["rates"] == []


def test_unknown_provider_returns_404(client: TestClient) -> None:
    response = client.get("/rates/latest", params={"provider": "XYZ"})

    assert response.status_code == 404


def test_history_returns_points_and_stats(client: TestClient, usd_rates: None) -> None:
    response = client.get(
        "/rates/history",
        params={"base": "USD", "start": PREVIOUS_DAY.isoformat(), "end": LATEST_DAY.isoformat()},
    )

    assert response.status_code == 200
    body = response.json()
    assert [point["rate"] for point in body["points"]] == [16000, 16200]
    assert body["stats"]["high"] == 16200
    assert body["stats"]["low"] == 16000
    assert body["stats"]["average"] == 16100


def test_history_without_data_returns_404(client: TestClient, usd_rates: None) -> None:
    response = client.get(
        "/rates/history",
        params={"base": "EUR", "start": PREVIOUS_DAY.isoformat(), "end": LATEST_DAY.isoformat()},
    )

    assert response.status_code == 404


def test_history_with_start_after_end_returns_422(client: TestClient) -> None:
    response = client.get(
        "/rates/history",
        params={"base": "USD", "start": LATEST_DAY.isoformat(), "end": PREVIOUS_DAY.isoformat()},
    )

    assert response.status_code == 422

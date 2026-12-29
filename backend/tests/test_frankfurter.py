from collections.abc import Callable
from decimal import Decimal

import httpx
import pytest
from sqlalchemy.orm import Session

from app.jobs.sync import sync_provider
from app.services import frankfurter
from app.services.frankfurter import RETRY_DELAY_SECONDS, FrankfurterClient, FrankfurterError

# A dummy reference rate, not real market data.
USD_RATE = {"date": "2026-11-25", "base": "USD", "quote": "IDR", "rate": 16000.5}

Reply = httpx.Response | Exception


@pytest.fixture
def pauses(monkeypatch: pytest.MonkeyPatch) -> list[float]:
    """Every pause the client takes, without really waiting."""
    taken: list[float] = []
    monkeypatch.setattr(frankfurter.time, "sleep", taken.append)
    return taken


@pytest.fixture
def requests_sent() -> list[httpx.Request]:
    return []


@pytest.fixture
def client_with(requests_sent: list[httpx.Request]) -> Callable[..., FrankfurterClient]:
    """A client that gets the given replies in order. An exception is raised, not returned."""

    def make_client(*replies: Reply) -> FrankfurterClient:
        remaining = iter(replies)

        def handler(request: httpx.Request) -> httpx.Response:
            requests_sent.append(request)
            reply = next(remaining)
            if isinstance(reply, Exception):
                raise reply
            return reply

        return FrankfurterClient(
            base_url="https://frankfurter.test", transport=httpx.MockTransport(handler)
        )

    return make_client


@pytest.mark.parametrize(
    "first_reply",
    [httpx.ReadTimeout("Too slow"), httpx.ConnectError("No connection"), httpx.Response(503)],
    ids=["timeout", "connection error", "server error"],
)
def test_a_failed_request_is_tried_again(
    client_with: Callable[..., FrankfurterClient],
    requests_sent: list[httpx.Request],
    pauses: list[float],
    first_reply: Reply,
) -> None:
    with client_with(first_reply, httpx.Response(200, json=[USD_RATE])) as client:
        records = client.fetch_rates("BI", "USD", ["IDR"])

    assert [record.rate for record in records] == [Decimal("16000.5")]
    assert len(requests_sent) == 2
    assert pauses == [RETRY_DELAY_SECONDS]


@pytest.mark.parametrize(
    "replies",
    [
        (httpx.ReadTimeout("Too slow"), httpx.ReadTimeout("Too slow")),
        (httpx.Response(503), httpx.Response(503)),
    ],
    ids=["timeout", "server error"],
)
def test_the_client_does_not_wait_after_the_last_attempt(
    client_with: Callable[..., FrankfurterClient],
    requests_sent: list[httpx.Request],
    pauses: list[float],
    replies: tuple[Reply, ...],
) -> None:
    with client_with(*replies) as client:
        with pytest.raises(FrankfurterError, match="unreachable"):
            client.fetch_rates("BI", "USD", ["IDR"])

    assert len(requests_sent) == 2
    # One pause between the two attempts, and none after the second.
    assert pauses == [RETRY_DELAY_SECONDS]


def test_a_rejected_request_is_not_tried_again(
    client_with: Callable[..., FrankfurterClient],
    requests_sent: list[httpx.Request],
    pauses: list[float],
) -> None:
    with client_with(httpx.Response(422, json={"message": "Invalid date range"})) as client:
        with pytest.raises(FrankfurterError, match="Invalid date range"):
            client.fetch_rates("BI", "USD", ["IDR"])

    assert len(requests_sent) == 1
    assert pauses == []


@pytest.mark.parametrize(
    "reply",
    [
        httpx.Response(200, text="<html>Please try again later</html>"),
        httpx.Response(200, json={"rates": []}),
        httpx.Response(200, json=[{**USD_RATE, "rate": "n/a"}]),
        httpx.Response(200, json=[{**USD_RATE, "rate": 0}]),
        httpx.Response(200, json=[{**USD_RATE, "rate": -16000.5}]),
        httpx.Response(200, json=[{**USD_RATE, "rate": "NaN"}]),
        httpx.Response(200, json=[{**USD_RATE, "date": "yesterday"}]),
    ],
    ids=[
        "not JSON",
        "not a list",
        "invalid rate",
        "zero rate",
        "negative rate",
        "NaN rate",
        "invalid date",
    ],
)
def test_an_unreadable_reply_is_a_frankfurter_error(
    client_with: Callable[..., FrankfurterClient], reply: httpx.Response
) -> None:
    # The sync skips a currency on FrankfurterError. Any other error would stop the whole sync.
    with client_with(reply) as client:
        with pytest.raises(FrankfurterError):
            client.fetch_rates("BI", "USD", ["IDR"])


def test_an_unreadable_reply_does_not_stop_the_sync(db_session: Session) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        base = request.url.params["base"]
        if base == "JPY":
            return httpx.Response(200, text="<html>Please try again later</html>")
        return httpx.Response(200, json=[{**USD_RATE, "base": base}])

    with FrankfurterClient(
        base_url="https://frankfurter.test", transport=httpx.MockTransport(handler)
    ) as client:
        log = sync_provider(db_session, client, "BI")

    assert log.status == "partial"
    assert log.rows_saved == 2
    assert log.message == "Skipped: JPY"
    assert log.finished_at is not None

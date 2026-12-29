import logging
import time
from dataclasses import dataclass
from datetime import date
from decimal import Decimal, InvalidOperation
from typing import Any

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

# How long to wait before trying a failed request again.
RETRY_DELAY_SECONDS = 1.0


class FrankfurterError(Exception):
    """Raised when the Frankfurter API cannot return usable data."""


class FrankfurterUnsupportedError(FrankfurterError):
    """Raised when a provider does not publish a currency at all, e.g. BI and INR."""


@dataclass(frozen=True)
class RateRecord:
    rate_date: date
    base: str
    quote: str
    rate: Decimal


class FrankfurterClient:
    def __init__(
        self,
        base_url: str | None = None,
        timeout: float = 10.0,
        retries: int = 1,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        # transport lets tests answer requests without calling the real API.
        self._client = httpx.Client(
            base_url=base_url or settings.frankfurter_base_url,
            timeout=timeout,
            transport=transport,
        )
        self._retries = retries

    def __enter__(self) -> "FrankfurterClient":
        return self

    def __exit__(self, *exc_info: object) -> None:
        self.close()

    def close(self) -> None:
        self._client.close()

    def fetch_rates(
        self,
        provider: str,
        base: str,
        quotes: list[str] | None = None,
        start: date | None = None,
        end: date | None = None,
    ) -> list[RateRecord]:
        """Fetch latest rates, or a date range when start is given."""
        params: dict[str, str] = {"providers": provider, "base": base}
        if quotes:
            params["quotes"] = ",".join(quotes)
        if start:
            params["from"] = start.isoformat()
        if end:
            params["to"] = end.isoformat()

        payload = self._get("/v2/rates", params)
        if not isinstance(payload, list):
            raise FrankfurterError("Unexpected response format from Frankfurter API")
        return [self._parse_record(item) for item in payload]

    def _get(self, path: str, params: dict[str, str]) -> Any:
        last_error: Exception | None = None

        for attempt in range(1, self._retries + 2):
            # Wait only when another attempt follows, not after the last one.
            if attempt > 1:
                time.sleep(RETRY_DELAY_SECONDS)

            try:
                response = self._client.get(path, params=params)
            except httpx.RequestError as exc:
                last_error = exc
                logger.warning("Frankfurter request failed (attempt %d): %s", attempt, exc)
                continue

            if response.status_code >= 500:
                last_error = FrankfurterError(f"Server error {response.status_code}")
                logger.warning(
                    "Frankfurter server error (attempt %d): %s", attempt, response.status_code
                )
                continue

            if response.status_code != 200:
                detail = self._error_message(response)
                if response.status_code == 422 and "doesn't quote" in detail:
                    raise FrankfurterUnsupportedError(detail)
                raise FrankfurterError(f"Frankfurter API returned {response.status_code}: {detail}")

            try:
                return response.json(parse_float=Decimal)
            except ValueError as exc:
                raise FrankfurterError("Frankfurter API returned invalid JSON") from exc

        raise FrankfurterError("Frankfurter API is unreachable") from last_error

    @staticmethod
    def _error_message(response: httpx.Response) -> str:
        try:
            return response.json().get("message", response.text)
        except (AttributeError, ValueError):
            return response.text

    @staticmethod
    def _parse_record(item: dict[str, Any]) -> RateRecord:
        try:
            rate = Decimal(str(item["rate"]))
            # A rate of zero would trigger "below" alerts and stop every calculation dividing by it.
            if not rate.is_finite() or rate <= 0:
                raise ValueError("The rate must be a positive number")
            return RateRecord(
                rate_date=date.fromisoformat(item["date"]),
                base=item["base"],
                quote=item["quote"],
                rate=rate,
            )
        except (InvalidOperation, KeyError, TypeError, ValueError) as exc:
            raise FrankfurterError(f"Invalid rate record: {item}") from exc

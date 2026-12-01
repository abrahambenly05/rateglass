from decimal import Decimal

import pytest

from app.services.notifications import format_rate


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        (Decimal("18100.5"), "18.100,50"),
        (Decimal("18390"), "18.390"),
        (Decimal("115.2201"), "115,22"),
        (Decimal("13.844"), "13,84"),
    ],
)
def test_format_rate_uses_indonesian_style(value: Decimal, expected: str) -> None:
    assert format_rate(value) == expected


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        # Halves round up, like the dashboard, not to the nearest even digit.
        (Decimal("13.845"), "13,85"),
        (Decimal("2764.405"), "2.764,41"),
        (Decimal("20076.715"), "20.076,72"),
    ],
)
def test_format_rate_rounds_halves_up(value: Decimal, expected: str) -> None:
    assert format_rate(value) == expected

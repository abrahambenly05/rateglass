from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy.orm import Session

from app.models import Notification

CENT = Decimal("0.01")


def format_rate(value: Decimal) -> str:
    """Format a rate in Indonesian style, for example 18100.5 -> '18.100,50'.

    Halves round up (13.845 -> '13,85'), the same as the dashboard, so a
    notification always shows the same number as the rate pages.
    """
    rounded = value.quantize(CENT, rounding=ROUND_HALF_UP)
    text = f"{rounded:,.2f}".replace(",", "_").replace(".", ",").replace("_", ".")
    return text.removesuffix(",00")


def add_notification(
    db: Session, user_id: int, title: str, body: str, link: str | None = None
) -> Notification:
    """Add a notification to the session. The caller is responsible for committing."""
    notification = Notification(user_id=user_id, title=title, body=body, link=link)
    db.add(notification)
    return notification

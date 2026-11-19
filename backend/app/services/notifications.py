from decimal import Decimal

from sqlalchemy.orm import Session

from app.models import Notification


def format_rate(value: Decimal) -> str:
    """Format a rate in Indonesian style, for example 18100.5 -> '18.100,50'."""
    text = f"{value:,.2f}".replace(",", "_").replace(".", ",").replace("_", ".")
    return text.removesuffix(",00")


def add_notification(
    db: Session, user_id: int, title: str, body: str, link: str | None = None
) -> Notification:
    """Add a notification to the session. The caller is responsible for committing."""
    notification = Notification(user_id=user_id, title=title, body=body, link=link)
    db.add(notification)
    return notification

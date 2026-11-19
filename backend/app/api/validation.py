from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Currency


def ensure_active_currencies(db: Session, *codes: str) -> None:
    active_codes = set(
        db.scalars(select(Currency.code).where(Currency.code.in_(codes), Currency.is_active))
    )
    unknown = [code for code in codes if code not in active_codes]
    if unknown:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Unknown currency: {', '.join(unknown)}.",
        )

from fastapi import APIRouter
from sqlalchemy import select

from app.api.deps import DbSession
from app.models import Currency
from app.schemas.currency import CurrencyOut

router = APIRouter(prefix="/currencies", tags=["currencies"])

@router.get("", response_model=list[CurrencyOut])
def list_currencies(db: DbSession):
    """Active currencies with their name and symbols."""
    return db.scalars(
        select(Currency).where(Currency.is_active).order_by(Currency.code)
    ).all()
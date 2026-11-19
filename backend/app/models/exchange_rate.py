from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ExchangeRate(Base):
    __tablename__ = "exchange_rates"
    __table_args__ = (
        UniqueConstraint(
            "provider_code",
            "base",
            "quote",
            "rate_date",
            name="uq_exchange_rates_provider_pair_date",
        ),
        Index("ix_exchange_rates_pair_date", "base", "quote", "rate_date"),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    provider_code: Mapped[str] = mapped_column(ForeignKey("providers.code"))
    base: Mapped[str] = mapped_column(String(3))
    quote: Mapped[str] = mapped_column(String(3))
    rate: Mapped[Decimal] = mapped_column(Numeric(20, 8))
    rate_date: Mapped[date] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

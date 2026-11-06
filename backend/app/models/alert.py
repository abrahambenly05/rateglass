from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, ForeignKey, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base

class Alert(Base):
    __tablename__ = "alerts"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    base: Mapped[str] = mapped_column(String(3), ForeignKey("currencies.code"))
    quote: Mapped[str] = mapped_column(String(3), ForeignKey("currencies.code"))
    provider: Mapped[str] = mapped_column(String(10))
    direction: Mapped[str] = mapped_column(String(5))
    target_rate: Mapped[Decimal] = mapped_column(Numeric(20, 8))
    triggered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    triggered_rate: Mapped[Decimal | None] = mapped_column(Numeric(20, 8))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
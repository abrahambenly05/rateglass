from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal, Self

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    PlainSerializer,
    field_validator,
    model_validator,
)

Direction = Literal["above", "below"]
ProviderCode = Literal["BI", "ECB"]
TargetRate = Annotated[Decimal, Field(gt=0, max_digits=20, decimal_places=8)]
RateValue = Annotated[Decimal, PlainSerializer(float, return_type=float)]

class AlertCreate(BaseModel):
    base: str = Field(min_length=3, max_length=3)
    quote: str = Field(default="IDR", min_length=3, max_length=3)
    provider: ProviderCode = "BI"
    direction: Direction
    target_rate: TargetRate
    
    @field_validator("base", "quote")
    @classmethod
    def to_upper(cls, value: str) -> str:
        return value.upper()
        
    @model_validator(mode="after")
    def check_different_currencies(self) -> Self:
        if self.base == self.quote:
            raise ValueError("Base and quote must be different currencies.")
        return self
    
class AlertUpdate(BaseModel):
    direction: Direction | None = None
    target_rate: TargetRate | None = None
    
class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    base: str
    quote: str
    provider: str
    direction: str
    target_rate: RateValue
    triggered_at: datetime | None
    triggered_rate: RateValue | None
    created_at: datetime
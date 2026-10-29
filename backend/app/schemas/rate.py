from datetime import date
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, PlainSerializer

# Stored as Decimal for precision, sent as a JSON number for the frontend.
RateValue = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]

class LatestRate(BaseModel):
    provider: str
    base: str
    quote: str
    rate: RateValue
    rate_date: date
    previous_rate: RateValue | None
    change: RateValue | None
    change_percent: float | None
    
class LatestRatesResponse(BaseModel):
    provider: str
    quote: str
    rates: list[LatestRate]
    
class HistoryPoint(BaseModel):
    rate_date: date
    rate: RateValue
    
class HistoryStats(BaseModel):
    high: RateValue
    low: RateValue
    average: RateValue
    change: RateValue
    change_percent: float | None
    
class RateHistoryResponse(BaseModel):
    provider: str
    base: str
    quote: str
    start: date
    end: date
    points: list[HistoryPoint]
    stats: HistoryStats
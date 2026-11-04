from datetime import datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

class FavoriteCreate(BaseModel):
    base: str = Field(min_length=3, max_length=3)
    quote: str = Field(default="IDR", min_length=3, max_length=3)
    
    @field_validator("base", "quote")
    @classmethod
    def to_upper(cls, value: str) -> str:
        return value.upper()
        
    @model_validator(mode="after")
    def check_different_currencies(self) -> Self:
        if self.base == self.quote:
            raise ValueError("Base and quote must be different currencies.")
        return self
    
class FavoriteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    base: str
    quote: str
    created_at: datetime
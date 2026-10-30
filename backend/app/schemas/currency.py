from pydantic import BaseModel, ConfigDict

class CurrencyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    code: str
    name: str
    symbol: str | None
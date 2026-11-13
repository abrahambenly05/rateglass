from datetime import datetime

from pydantic import BaseModel, ConfigDict

class SyncLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    provider_code: str
    started_at: datetime
    finished_at: datetime | None
    status: str
    rows_saved: int
    message: str | None
    
class ProviderHealth(BaseModel):
    code: str
    name: str
    last_status: str | None
    last_finished_at: datetime | None
    
class AdminOverview(BaseModel):
    last_sync: SyncLogOut | None
    providers: list[ProviderHealth]
    rates_stored: int
    active_alerts: int
    users: int
    
class SyncStarted(BaseModel):
    detail: str
    
class AdminCurrencyOut(BaseModel):
    code: str
    name: str
    is_active: bool
    providers: list[str]
    
class CurrencyUpdate(BaseModel):
    is_active: bool
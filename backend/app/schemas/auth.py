from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, EmailStr, Field

from app.core.security import MAX_PASSWORD_BYTES
from app.schemas.user import UserOut

def _strip_full_name(value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError("Full name cannot be empty.")
    return value

def _check_password_bytes(value: str) -> str:
    if len(value.encode("utf-8")) > MAX_PASSWORD_BYTES:
        raise ValueError(f"Password must be at most {MAX_PASSWORD_BYTES} bytes.")
    return value
    
FullName = Annotated[str, Field(min_length=1, max_length=100), AfterValidator(_strip_full_name)]
NewPassword = Annotated[
    str,
    Field(min_length=8, max_length=MAX_PASSWORD_BYTES),
    AfterValidator(_check_password_bytes),
]
CurrentPassword = Annotated[str, Field(min_length=1, max_length=MAX_PASSWORD_BYTES)]

class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: FullName
    password: NewPassword
    
class LoginRequest(BaseModel):
    email: EmailStr
    password: CurrentPassword
    
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
    
class ProfileUpdate(BaseModel):
    full_name: FullName | None = None
    email: EmailStr | None = None
    default_provider: Literal["BI", "ECB"] | None = None
    
class PasswordChange(BaseModel):
    current_password: CurrentPassword
    new_password: NewPassword
    
class AccountDelete(BaseModel):
    password: CurrentPassword
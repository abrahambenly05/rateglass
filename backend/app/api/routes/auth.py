from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.deps import CurrentUser, DbSession
from app.api.responses import NOT_AUTHENTICATED, error_responses
from app.core.security import create_access_token, hash_password, verify_password
from app.models import User
from app.schemas.auth import (
    AccountDelete,
    LoginRequest,  
    PasswordChange,
    ProfileUpdate,
    RegisterRequest,
    TokenResponse,
)
from app.schemas.user import UserOut
from app.services.notifications import add_notification

router = APIRouter(prefix="/auth", tags=["auth"])

def _token_response(user: User) -> TokenResponse:
    return TokenResponse(
        access_token=create_access_token(user.id),
        user=UserOut.model_validate(user),
    )
    
@router.post(
    "/register", 
    response_model=TokenResponse, 
    status_code=status.HTTP_201_CREATED,
    responses=error_responses({409: "Email is already registered."}),
)
def register(payload: RegisterRequest, db: DbSession) -> TokenResponse:
    user = User(
        email=payload.email.lower(),
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered.",
        ) from None
        
    add_notification(
        db,
        user.id,
        title="Welcome to RateGlass",
        body="Add a favorite pair to start tracking it on your dashboard.",
        link="/currencies",
    )
    db.commit()
    db.refresh(user)
    return _token_response(user)

@router.post(
    "/login", 
    response_model=TokenResponse,
    responses=error_responses(
        {401: "Incorrect email or password.", 403: "This account is disabled."}
    ),
)
def login(payload: LoginRequest, db: DbSession) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is disabled.",
        )
    return _token_response(user)
    
@router.get("/me", response_model=UserOut, responses=error_responses(NOT_AUTHENTICATED))
def read_me(current_user: CurrentUser) -> User:
    return current_user

@router.patch(
    "/me", 
    response_model=UserOut,
    responses=error_responses({**NOT_AUTHENTICATED, 409: "Email is already registered."}),
)
def update_me(payload: ProfileUpdate, current_user: CurrentUser, db: DbSession) -> User:
    changes = payload.model_dump(exclude_none=True)
    if "email" in changes:
        changes["email"] = changes["email"].lower()
        
    for field, value in changes.items():
        setattr(current_user, field, value)
        
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered.",
        ) from None
    db.refresh(current_user)
    return current_user

@router.post(
    "/me/password", 
    status_code=status.HTTP_204_NO_CONTENT,
    responses=error_responses({**NOT_AUTHENTICATED, 400: "Current password is incorrect."}),
)
def change_password(payload: PasswordChange, current_user: CurrentUser, db: DbSession) -> None:
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    current_user.password_hash = hash_password(payload.new_password)
    db.commit()
    
@router.delete(
    "/me", 
    status_code=status.HTTP_204_NO_CONTENT,
    responses=error_responses({**NOT_AUTHENTICATED, 400: "Password is incorrect."}),
)
def delete_me(payload: AccountDelete, current_user: CurrentUser, db: DbSession) -> None:
    if not verify_password(payload.password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password is incorrect.",
        )
    db.delete(current_user)
    db.commit()
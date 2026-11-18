from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.deps import CurrentUser, DbSession
from app.api.responses import NOT_AUTHENTICATED, error_responses
from app.api.validation import ensure_active_currencies
from app.models import Favorite
from app.schemas.favorite import FavoriteCreate, FavoriteOut

router = APIRouter(
    prefix="/favorites", 
    tags=["favorites"],
    responses=error_responses(NOT_AUTHENTICATED),
)

@router.get("", response_model=list[FavoriteOut])
def list_favorites(current_user: CurrentUser, db: DbSession) -> list[Favorite]:
    stmt = (
        select(Favorite)
        .where(Favorite.user_id == current_user.id)
        .order_by(Favorite.created_at, Favorite.id)
    )
    return list(db.scalars(stmt))

@router.post(
    "", 
    response_model=FavoriteOut, 
    status_code=status.HTTP_201_CREATED,
    responses=error_responses({409: "This pair is already in your favorites."}),
)
def add_favorite(payload: FavoriteCreate, current_user: CurrentUser, db: DbSession) -> Favorite:
    ensure_active_currencies(db, payload.base, payload.quote)

    favorite = Favorite(user_id=current_user.id, base=payload.base, quote=payload.quote)
    db.add(favorite)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This pair is already in your favorites.",
        ) from None
    db.refresh(favorite)
    return favorite
    
@router.delete(
    "/{favorite_id}", 
    status_code=status.HTTP_204_NO_CONTENT,
    responses=error_responses({404: "Favorite not found."}),
)
def delete_favorite(favorite_id: int, current_user: CurrentUser, db: DbSession) -> None:
    favorite = db.get(Favorite, favorite_id)
    if favorite is None or favorite.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Favorite not found.",
        )
    db.delete(favorite)
    db.commit()
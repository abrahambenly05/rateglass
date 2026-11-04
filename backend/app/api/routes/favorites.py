from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.deps import CurrentUser, DbSession
from app.models import Currency, Favorite
from app.schemas.favorite import FavoriteCreate, FavoriteOut

router = APIRouter(prefix="/favorites", tags=["favorites"])

@router.get("", response_model=list[FavoriteOut])
def list_favorites(current_user: CurrentUser, db: DbSession) -> list[Favorite]:
    stmt = (
        select(Favorite)
        .where(Favorite.user_id == current_user.id)
        .order_by(Favorite.created_at, Favorite.id)
    )
    return list(db.scalars(stmt))

@router.post("", response_model=FavoriteOut, status_code=status.HTTP_201_CREATED)
def add_favorite(payload: FavoriteCreate, current_user: CurrentUser, db: DbSession) -> Favorite:
    codes = [payload.base, payload.quote]
    active_codes = set(
        db.scalars(select(Currency.code).where(Currency.code.in_(codes), Currency.is_active))
    )
    unknown = [code for code in codes if code not in active_codes]
    if unknown:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Unknown currency: {', '.join(unknown)}.",
        )
        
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
    
@router.delete("/{favorite_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_favorite(favorite_id: int, current_user: CurrentUser, db: DbSession) -> None:
    favorite = db.get(Favorite, favorite_id)
    if favorite is None or favorite.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Favorite not found.",
        )
    db.delete(favorite)
    db.commit()
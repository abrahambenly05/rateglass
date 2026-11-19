from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, select, update

from app.api.deps import CurrentUser, DbSession
from app.api.responses import NOT_AUTHENTICATED, error_responses
from app.models import Notification
from app.schemas.notification import NotificationOut, ReadAllResult, UnreadCount

router = APIRouter(
    prefix="/notifications",
    tags=["notifications"],
    responses=error_responses(NOT_AUTHENTICATED),
)


@router.get("", response_model=list[NotificationOut])
def list_notifications(
    current_user: CurrentUser,
    db: DbSession,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> list[Notification]:
    stmt = (
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc(), Notification.id.desc())
        .limit(limit)
    )
    return list(db.scalars(stmt))


@router.get("/unread-count", response_model=UnreadCount)
def get_unread_count(current_user: CurrentUser, db: DbSession) -> UnreadCount:
    count = db.scalar(
        select(func.count())
        .select_from(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read.is_(False))
    )
    return UnreadCount(unread=count or 0)


@router.post(
    "/{notification_id}/read",
    response_model=NotificationOut,
    responses=error_responses({404: "Notification not found."}),
)
def mark_as_read(notification_id: int, current_user: CurrentUser, db: DbSession) -> Notification:
    notification = db.get(Notification, notification_id)
    if notification is None or notification.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification


@router.post("/read-all", response_model=ReadAllResult)
def mark_all_as_read(current_user: CurrentUser, db: DbSession) -> ReadAllResult:
    result = db.execute(
        update(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    db.commit()
    return ReadAllResult(updated=result.rowcount)

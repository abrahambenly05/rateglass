from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import CurrentUser, DbSession
from app.api.responses import NOT_AUTHENTICATED, error_responses
from app.api.validation import ensure_active_currencies
from app.models import Alert
from app.schemas.alert import AlertCreate, AlertOut, AlertUpdate
from app.services.notifications import add_notification, format_rate

router = APIRouter(
    prefix="/alerts", 
    tags=["alerts"],
    responses=error_responses(NOT_AUTHENTICATED),
)

MAX_ALERTS_PER_USER = 20

ALERT_NOT_FOUND = error_responses({404: "Alert not found."})

def _get_own_alert(db: Session, alert_id: int, user_id: int) -> Alert:
    alert = db.get(Alert, alert_id)
    if alert is None or alert.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found.",
        )
    return alert

@router.get("", response_model=list[AlertOut])
def list_alerts(current_user: CurrentUser, db: DbSession) -> list[Alert]:
    stmt = (
        select(Alert)
        .where(Alert.user_id == current_user.id)
        .order_by(Alert.created_at.desc(), Alert.id.desc())
    )
    return list(db.scalars(stmt))

@router.post(
    "", 
    response_model=AlertOut, 
    status_code=status.HTTP_201_CREATED,
    responses=error_responses({400: f"You can have up to {MAX_ALERTS_PER_USER} alerts."}),
)
def create_alert(payload: AlertCreate, current_user: CurrentUser, db: DbSession) -> Alert:
    alert_count = db.scalar(
        select(func.count()).select_from(Alert).where(Alert.user_id == current_user.id)
    )
    if alert_count is not None and alert_count >= MAX_ALERTS_PER_USER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You can have up to {MAX_ALERTS_PER_USER} alerts.",
        )
    
    ensure_active_currencies(db, payload.base, payload.quote)
    
    alert = Alert(user_id=current_user.id, **payload.model_dump())
    db.add(alert)
    add_notification(
        db,
        current_user.id,
        title=(
            f"Alert created: {alert.base} / {alert.quote} "
            f"{alert.direction} {format_rate(alert.target_rate)}"
        ),
        body="We'll check it each day after new reference rates are published.",
        link="/alerts",
    )
    db.commit()
    db.refresh(alert)
    return alert

@router.patch("/{alert_id}", response_model=AlertOut, responses=ALERT_NOT_FOUND)
def update_alert(
    alert_id: int, payload: AlertUpdate, current_user: CurrentUser, db: DbSession
) -> Alert:
    alert = _get_own_alert(db, alert_id, current_user.id)
    
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(alert, field, value)
    
    # Any update re-arms the alert, so it is checked again after the next sync.
    alert.triggered_at = None
    alert.triggered_rate = None
    
    db.commit()
    db.refresh(alert)
    return alert
    
@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT, responses=ALERT_NOT_FOUND)
def delete_alert(alert_id: int, current_user: CurrentUser, db: DbSession) -> None:
    alert = _get_own_alert(db, alert_id, current_user.id)
    db.delete(alert)
    db.commit()
from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app import crud, models, schemas
from app.api.deps import get_current_user, get_db_dep, require_roles

router = APIRouter()


@router.post("/refresh-expiry-rules")
def refresh_notifications(
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin)),
):
    created = crud.generate_expiry_notifications(db)
    return {"created": created}


@router.get("/", response_model=List[schemas.NotificationRead])
def list_notifications(
    db: Session = Depends(get_db_dep),
    current_user: models.User = Depends(get_current_user),
):
    query = db.query(models.Notification)
    if current_user.role in {models.RoleName.worker, models.RoleName.supervisor}:
        query = query.filter((models.Notification.user_id == current_user.id) | (models.Notification.user_id.is_(None)))
    return query.order_by(models.Notification.created_at.desc()).all()


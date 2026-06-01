from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app import models, schemas
from app.api.deps import get_db_dep, require_roles

router = APIRouter()


@router.get("/", response_model=List[schemas.AuditLogRead])
def list_audit_logs(
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    actor_id: Optional[int] = Query(default=None),
    target_type: Optional[str] = Query(default=None),
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.inspector)),
):
    query = db.query(models.AuditLog)
    if from_date:
        query = query.filter(models.AuditLog.created_at >= from_date)
    if to_date:
        query = query.filter(models.AuditLog.created_at <= to_date)
    if actor_id:
        query = query.filter(models.AuditLog.actor_id == actor_id)
    if target_type:
        query = query.filter(models.AuditLog.target_type == target_type)
    return query.order_by(models.AuditLog.created_at.desc()).all()


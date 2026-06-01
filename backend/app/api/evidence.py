from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.api.deps import get_db_dep, require_roles

router = APIRouter()


@router.get("/", response_model=List[schemas.EvidenceRead])
def list_evidence(
    worker_id: Optional[int] = Query(default=None),
    site_id: Optional[int] = Query(default=None),
    session_id: Optional[int] = Query(default=None),
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.inspector, models.RoleName.supervisor)),
):
    query = db.query(models.EvidenceRecord)
    if worker_id:
        query = query.filter(models.EvidenceRecord.worker_id == worker_id)
    if site_id:
        query = query.filter(models.EvidenceRecord.site_id == site_id)
    if session_id:
        query = query.filter(models.EvidenceRecord.session_id == session_id)
    if from_date:
        query = query.filter(models.EvidenceRecord.created_at >= from_date)
    if to_date:
        query = query.filter(models.EvidenceRecord.created_at <= to_date)
    return query.order_by(models.EvidenceRecord.created_at.desc()).all()


@router.get("/{evidence_id}", response_model=schemas.EvidenceRead)
def get_evidence(
    evidence_id: int,
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.inspector, models.RoleName.supervisor, models.RoleName.worker)),
):
    evidence = db.get(models.EvidenceRecord, evidence_id)
    if not evidence:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evidence not found")
    return evidence

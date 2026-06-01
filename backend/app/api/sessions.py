from __future__ import annotations

from datetime import date
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import crud, models, schemas
from app.api.deps import get_current_user, get_db_dep, require_roles

router = APIRouter()


@router.post("/", response_model=schemas.BriefingSessionRead)
def create_session(
    session_in: schemas.BriefingSessionCreate,
    db: Session = Depends(get_db_dep),
    actor: models.User = Depends(require_roles(models.RoleName.supervisor, models.RoleName.admin)),
):
    site = db.get(models.Site, session_in.site_id)
    if not site or site.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")

    rec = models.BriefingSession(
        title=session_in.title,
        site_id=session_in.site_id,
        template_id=session_in.template_id,
        supervisor_id=actor.id,
        scheduled_date=session_in.scheduled_date,
        status=models.SessionStatus.draft,
    )
    db.add(rec)
    db.flush()

    for worker_id in session_in.worker_ids:
        db.add(models.SessionWorker(session_id=rec.id, worker_id=worker_id))

    db.commit()
    db.refresh(rec)
    crud.create_audit_log(db, actor_id=actor.id, action="SESSION_CREATED", target_type="briefing_session", target_id=rec.id)
    return rec


@router.patch("/{session_id}/status", response_model=schemas.BriefingSessionRead)
def update_session_status(
    session_id: int,
    payload: schemas.SessionStatusUpdate,
    db: Session = Depends(get_db_dep),
    actor: models.User = Depends(require_roles(models.RoleName.supervisor, models.RoleName.admin)),
):
    rec = db.get(models.BriefingSession, session_id)
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    rec.status = payload.status
    db.commit()
    db.refresh(rec)
    crud.create_audit_log(db, actor_id=actor.id, action="SESSION_STATUS_UPDATED", target_type="briefing_session", target_id=rec.id, meta={"status": payload.status.value})
    return rec


@router.get("/", response_model=List[schemas.BriefingSessionRead])
def list_sessions(
    db: Session = Depends(get_db_dep),
    current_user: models.User = Depends(get_current_user),
):
    query = db.query(models.BriefingSession)
    if current_user.role == models.RoleName.worker:
        query = query.join(models.SessionWorker, models.SessionWorker.session_id == models.BriefingSession.id).filter(models.SessionWorker.worker_id == current_user.id)
    elif current_user.role == models.RoleName.supervisor:
        query = query.filter(models.BriefingSession.supervisor_id == current_user.id)
    return query.order_by(models.BriefingSession.created_at.desc()).all()


@router.get("/{session_id}", response_model=schemas.BriefingSessionRead)
def get_session(
    session_id: int,
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor, models.RoleName.worker, models.RoleName.inspector)),
):
    rec = db.get(models.BriefingSession, session_id)
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    return rec


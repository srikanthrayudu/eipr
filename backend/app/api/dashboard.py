from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import crud, models, schemas
from app.api.deps import get_db_dep, require_roles

router = APIRouter()


@router.get("/summary", response_model=schemas.DashboardSummary)
def dashboard_summary(
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.inspector)),
):
    today = date.today()

    total_sites = db.query(func.count(models.Site.id)).filter(models.Site.deleted_at.is_(None)).scalar() or 0
    total_workers = db.query(func.count(models.User.id)).filter(models.User.role == models.RoleName.worker, models.User.deleted_at.is_(None)).scalar() or 0
    todays_briefings = db.query(func.count(models.BriefingSession.id)).filter(func.date(models.BriefingSession.created_at) == today).scalar() or 0
    pending_attendance = db.query(func.count(models.SessionWorker.id)).scalar() or 0
    completed_attendance = db.query(func.count(models.WorkerAttendance.id)).scalar() or 0
    pending_attendance = max(0, pending_attendance - completed_attendance)
    evidence_records_generated = db.query(func.count(models.EvidenceRecord.id)).scalar() or 0
    expiring_documents = db.query(func.count(models.Document.id)).filter(models.Document.status == models.DocumentStatus.expiring).scalar() or 0
    expired_documents = db.query(func.count(models.Document.id)).filter(models.Document.status == models.DocumentStatus.expired).scalar() or 0

    return {
        "total_sites": total_sites,
        "total_workers": total_workers,
        "todays_briefings": todays_briefings,
        "pending_attendance": pending_attendance,
        "completed_attendance": completed_attendance,
        "evidence_records_generated": evidence_records_generated,
        "expiring_documents": expiring_documents,
        "expired_documents": expired_documents,
        "compliance_score": crud.compliance_score(db),
    }


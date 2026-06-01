from __future__ import annotations

from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas
from app.api.deps import get_db_dep, require_roles
from app.core.config import settings

router = APIRouter()


def _generate_simple_report(report_name: str, rows: list[str]) -> str:
    reports_dir = settings.documents_dir / "reports"
    reports_dir.mkdir(parents=True, exist_ok=True)
    file_name = f"{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{report_name}.pdf"
    full_path = reports_dir / file_name

    c = canvas.Canvas(str(full_path), pagesize=A4)
    c.setFont("Helvetica-Bold", 14)
    c.drawString(40, 800, f"SafeTrade - {report_name.replace('_', ' ').title()}")
    c.setFont("Helvetica", 10)
    c.drawString(40, 784, f"Generated: {datetime.utcnow().isoformat()}Z")

    y = 760
    for line in rows:
        c.drawString(40, y, line[:120])
        y -= 16
        if y < 50:
            c.showPage()
            y = 800

    c.save()
    return str(full_path.relative_to(settings.upload_dir.parent))


@router.get("/attendance", response_model=schemas.ReportMeta)
def attendance_report(
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.inspector)),
):
    rows = [
        f"Total attendance submissions: {db.query(func.count(models.WorkerAttendance.id)).scalar() or 0}",
        f"Evidence records: {db.query(func.count(models.EvidenceRecord.id)).scalar() or 0}",
    ]
    file_path = _generate_simple_report("attendance_report", rows)
    return {"report_name": "Attendance Report", "generated_at": datetime.utcnow(), "file_path": file_path}


@router.get("/site-compliance", response_model=schemas.ReportMeta)
def site_compliance_report(
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.inspector)),
):
    rows = []
    sites = db.query(models.Site).filter(models.Site.deleted_at.is_(None)).all()
    for site in sites:
        attendance_count = db.query(func.count(models.WorkerAttendance.id)).filter(models.WorkerAttendance.site_id == site.id).scalar() or 0
        rows.append(f"{site.site_name}: attendance submissions {attendance_count}")
    file_path = _generate_simple_report("site_compliance_report", rows or ["No sites available"])
    return {"report_name": "Site Compliance Report", "generated_at": datetime.utcnow(), "file_path": file_path}


@router.get("/expired-documents", response_model=schemas.ReportMeta)
def expired_documents_report(
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.inspector)),
):
    docs = db.query(models.Document).filter(models.Document.status == models.DocumentStatus.expired).all()
    rows = [f"Document {d.id}: owner={d.owner_type}:{d.owner_id} expiry={d.expiry_date}" for d in docs]
    file_path = _generate_simple_report("expired_documents_report", rows or ["No expired documents"])
    return {"report_name": "Expired Documents Report", "generated_at": datetime.utcnow(), "file_path": file_path}


@router.get("/evidence", response_model=schemas.ReportMeta)
def evidence_report(
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.inspector)),
):
    rows = [
        f"Total evidence records: {db.query(func.count(models.EvidenceRecord.id)).scalar() or 0}",
        f"Workers with submissions: {db.query(func.count(func.distinct(models.EvidenceRecord.worker_id))).scalar() or 0}",
    ]
    file_path = _generate_simple_report("evidence_report", rows)
    return {"report_name": "Evidence Report", "generated_at": datetime.utcnow(), "file_path": file_path}


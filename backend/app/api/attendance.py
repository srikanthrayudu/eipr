from __future__ import annotations

import shutil
from datetime import datetime
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app import crud, models, schemas
from app.api.deps import get_current_user, get_db_dep, require_roles
from app.core.config import settings
from app.core.security import verify_password

router = APIRouter()


def _save_upload(file: UploadFile, upload_root: Path, subdir: str) -> str:
    upload_dir = upload_root / subdir
    upload_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{int(datetime.utcnow().timestamp())}_{file.filename}"
    destination = upload_dir / filename
    with destination.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    return str(destination.relative_to(settings.upload_dir.parent))


@router.post("/submit", response_model=schemas.AttendanceSubmitResponse)
def submit_attendance(
    session_id: int = Form(...),
    acknowledged: bool = Form(...),
    password_confirmation: str = Form(...),
    gps_latitude: Optional[float] = Form(default=None),
    gps_longitude: Optional[float] = Form(default=None),
    worker_photo: UploadFile = File(...),
    group_photo: Optional[UploadFile] = File(default=None),
    db: Session = Depends(get_db_dep),
    worker: models.User = Depends(require_roles(models.RoleName.worker)),
):
    if not acknowledged:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Acknowledgement is required")
    if not verify_password(password_confirmation, worker.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Password confirmation failed")

    session = db.get(models.BriefingSession, session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Briefing session not found")

    assigned = db.query(models.SessionWorker).filter(models.SessionWorker.session_id == session_id, models.SessionWorker.worker_id == worker.id).first()
    if not assigned:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Worker is not assigned to this session")

    existing = db.query(models.WorkerAttendance).filter(models.WorkerAttendance.session_id == session_id, models.WorkerAttendance.worker_id == worker.id).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Attendance already submitted")

    worker_photo_path = _save_upload(worker_photo, settings.photos_dir, str(worker.id))
    group_photo_path = _save_upload(group_photo, settings.photos_dir, "group") if group_photo else None

    attendance = models.WorkerAttendance(
        session_id=session_id,
        worker_id=worker.id,
        site_id=session.site_id,
        acknowledged=True,
        gps_latitude=gps_latitude,
        gps_longitude=gps_longitude,
        worker_photo_path=worker_photo_path,
        submitted_at=datetime.utcnow(),
        status=models.AttendanceStatus.submitted,
    )
    db.add(attendance)
    db.flush()

    evidence = models.EvidenceRecord(
        attendance_id=attendance.id,
        worker_id=worker.id,
        site_id=session.site_id,
        session_id=session_id,
        gps_latitude=gps_latitude,
        gps_longitude=gps_longitude,
        worker_photo_path=worker_photo_path,
        group_photo_path=group_photo_path,
        acknowledged=True,
        acknowledged_at=datetime.utcnow(),
    )
    db.add(evidence)
    db.commit()
    db.refresh(attendance)
    db.refresh(evidence)

    crud.create_audit_log(
        db,
        actor_id=worker.id,
        action="ATTENDANCE_SUBMITTED",
        target_type="worker_attendance",
        target_id=attendance.id,
        meta={"evidence_id": evidence.id, "session_id": session_id},
    )

    return {
        "attendance_id": attendance.id,
        "evidence_id": evidence.id,
        "submitted_at": attendance.submitted_at,
    }


from __future__ import annotations

import shutil
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app import crud, models, schemas
from app.api.deps import get_db_dep, require_roles
from app.core.config import settings

router = APIRouter()


def _save_document(file: UploadFile) -> str:
    settings.documents_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{int(datetime.utcnow().timestamp())}_{file.filename}"
    destination = settings.documents_dir / filename
    with destination.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    return str(destination.relative_to(settings.upload_dir.parent))


@router.get("/types", response_model=List[schemas.DocumentTypeRead])
def list_document_types(
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor, models.RoleName.inspector)),
):
    return db.query(models.DocumentType).order_by(models.DocumentType.name.asc()).all()


@router.post("/upload", response_model=schemas.DocumentRead)
def upload_document(
    document_type_id: int = Form(...),
    owner_type: str = Form(...),
    owner_id: int = Form(...),
    document_number: Optional[str] = Form(default=None),
    issue_date: Optional[datetime] = Form(default=None),
    expiry_date: Optional[datetime] = Form(default=None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db_dep),
    actor: models.User = Depends(require_roles(models.RoleName.admin)),
):
    doc_type = db.get(models.DocumentType, document_type_id)
    if not doc_type:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document type not found")

    file_path = _save_document(file)
    status_value = crud.compute_document_status(expiry_date)

    doc = models.Document(
        document_type_id=document_type_id,
        owner_type=owner_type,
        owner_id=owner_id,
        document_number=document_number,
        issue_date=issue_date,
        expiry_date=expiry_date,
        file_path=file_path,
        status=status_value,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    crud.create_audit_log(db, actor_id=actor.id, action="DOCUMENT_UPLOADED", target_type="document", target_id=doc.id)
    return doc


@router.get("/", response_model=List[schemas.DocumentRead])
def list_documents(
    status_filter: Optional[models.DocumentStatus] = Query(default=None),
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.inspector, models.RoleName.supervisor)),
):
    query = db.query(models.Document)
    if status_filter:
        query = query.filter(models.Document.status == status_filter)
    return query.order_by(models.Document.created_at.desc()).all()


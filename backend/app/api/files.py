from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse

from app import models
from app.api.deps import require_roles
from app.core.config import settings

router = APIRouter()


@router.get("/{path:path}")
def get_uploaded_file(
    path: str,
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor, models.RoleName.inspector, models.RoleName.worker)),
):
    full_path = settings.upload_dir.parent / path
    if not full_path.exists() or not full_path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")
    return FileResponse(full_path)


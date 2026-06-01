from __future__ import annotations

from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import crud, models, schemas
from app.api.deps import get_db_dep, require_roles

router = APIRouter()


@router.post("/", response_model=schemas.SiteRead)
def create_site(
    site_in: schemas.SiteCreate,
    db: Session = Depends(get_db_dep),
    actor: models.User = Depends(require_roles(models.RoleName.admin)),
):
    site = crud.create_site(
        db,
        site_name=site_in.site_name,
        description=site_in.description,
        address=site_in.address,
        latitude=site_in.latitude,
        longitude=site_in.longitude,
        supervisor_id=site_in.supervisor_id,
        status=site_in.status,
    )
    crud.create_audit_log(db, actor_id=actor.id, action="SITE_CREATED", target_type="site", target_id=site.id)
    return site


@router.get("/", response_model=List[schemas.SiteRead])
def list_sites(
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor, models.RoleName.inspector, models.RoleName.worker)),
):
    return crud.list_sites(db)


@router.get("/{site_id}", response_model=schemas.SiteRead)
def get_site(
    site_id: int,
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor, models.RoleName.inspector, models.RoleName.worker)),
):
    site = db.get(models.Site, site_id)
    if not site or site.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")
    return site


@router.put("/{site_id}", response_model=schemas.SiteRead)
def update_site(
    site_id: int,
    site_in: schemas.SiteCreate,
    db: Session = Depends(get_db_dep),
    actor: models.User = Depends(require_roles(models.RoleName.admin)),
):
    site = db.get(models.Site, site_id)
    if not site or site.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")

    site.site_name = site_in.site_name
    site.description = site_in.description
    site.address = site_in.address
    site.latitude = site_in.latitude
    site.longitude = site_in.longitude
    site.status = site_in.status
    site.supervisor_id = site_in.supervisor_id
    db.commit()
    db.refresh(site)
    crud.create_audit_log(db, actor_id=actor.id, action="SITE_UPDATED", target_type="site", target_id=site.id)
    return site


@router.delete("/{site_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_site(
    site_id: int,
    db: Session = Depends(get_db_dep),
    actor: models.User = Depends(require_roles(models.RoleName.admin)),
):
    site = db.get(models.Site, site_id)
    if not site or site.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")
    site.deleted_at = datetime.utcnow()
    db.commit()
    crud.create_audit_log(db, actor_id=actor.id, action="SITE_DELETED", target_type="site", target_id=site.id)

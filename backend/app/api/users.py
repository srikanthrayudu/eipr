from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app import crud, models, schemas
from app.api.deps import get_current_user, get_db_dep, require_roles
from app.core.security import hash_password

router = APIRouter()


@router.post("/", response_model=schemas.UserRead)
def create_user(
    user_in: schemas.UserCreate,
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin)),
):
    existing = crud.get_user_by_email(db, user_in.email)
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    user = crud.create_user(db, name=user_in.name, email=user_in.email, password=user_in.password, role=user_in.role, phone=user_in.phone)
    crud.create_audit_log(db, actor_id=None, action="USER_CREATED", target_type="user", target_id=user.id, meta={"role": user.role.value})
    return user


@router.get("/me", response_model=schemas.UserRead)
def read_current_user(current_user: models.User = Depends(get_current_user)):
    return current_user


@router.get("/", response_model=List[schemas.UserRead])
def list_users(
    role: Optional[models.RoleName] = Query(default=None),
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor, models.RoleName.inspector)),
):
    query = db.query(models.User).filter(models.User.deleted_at.is_(None))
    if role:
        query = query.filter(models.User.role == role)
    return query.order_by(models.User.created_at.desc()).all()


@router.post("/assign-site", response_model=schemas.SiteAssignmentRead)
def assign_worker_to_site(
    assignment: schemas.SiteAssignmentCreate,
    db: Session = Depends(get_db_dep),
    actor: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor)),
):
    worker = crud.get_user(db, assignment.worker_id)
    if not worker or worker.role != models.RoleName.worker:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Worker not found")

    site = db.get(models.Site, assignment.site_id)
    if not site or site.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")

    rec = crud.assign_worker_to_site(db, worker_id=assignment.worker_id, site_id=assignment.site_id)
    crud.create_audit_log(
        db,
        actor_id=actor.id,
        action="WORKER_ASSIGNED_TO_SITE",
        target_type="site_assignment",
        target_id=rec.id,
        meta={"worker_id": assignment.worker_id, "site_id": assignment.site_id},
    )
    return rec


@router.put("/{user_id}", response_model=schemas.UserRead)
def update_user(
    user_id: int,
    user_in: schemas.UserUpdate,
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin)),
):
    user = db.get(models.User, user_id)
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if user_in.email and user_in.email != user.email:
        existing = crud.get_user_by_email(db, user_in.email)
        if existing and existing.id != user_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")
        user.email = user_in.email

    if user_in.name is not None:
        user.name = user_in.name
    if user_in.phone is not None:
        user.phone = user_in.phone
    if user_in.role is not None:
        user.role = user_in.role
    if user_in.password:
        user.password_hash = hash_password(user_in.password)

    db.commit()
    db.refresh(user)
    crud.create_audit_log(db, actor_id=None, action="USER_UPDATED", target_type="user", target_id=user.id, meta={"role": user.role.value})
    return user


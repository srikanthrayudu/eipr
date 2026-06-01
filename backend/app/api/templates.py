from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import crud, models, schemas
from app.api.deps import get_db_dep, require_roles

router = APIRouter()


@router.post("/", response_model=schemas.BriefingTemplateRead)
def create_template(
    template_in: schemas.BriefingTemplateCreate,
    db: Session = Depends(get_db_dep),
    actor: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor)),
):
    existing = db.query(models.BriefingTemplate).filter(models.BriefingTemplate.title == template_in.title).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Template title already exists")

    template = models.BriefingTemplate(title=template_in.title, description=template_in.description, created_by=actor.id)
    db.add(template)
    db.flush()
    for item in template_in.items:
        db.add(models.BriefingTemplateItem(template_id=template.id, text=item.text, item_order=item.item_order))
    db.commit()
    db.refresh(template)

    crud.create_audit_log(db, actor_id=actor.id, action="TEMPLATE_CREATED", target_type="briefing_template", target_id=template.id)
    return template


@router.get("/", response_model=List[schemas.BriefingTemplateRead])
def list_templates(
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor, models.RoleName.worker, models.RoleName.inspector)),
):
    return db.query(models.BriefingTemplate).order_by(models.BriefingTemplate.created_at.desc()).all()


@router.get("/{template_id}", response_model=schemas.BriefingTemplateRead)
def get_template(
    template_id: int,
    db: Session = Depends(get_db_dep),
    _: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor, models.RoleName.worker, models.RoleName.inspector)),
):
    template = db.get(models.BriefingTemplate, template_id)
    if not template:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")
    return template


@router.put("/{template_id}", response_model=schemas.BriefingTemplateRead)
def update_template(
    template_id: int,
    template_in: schemas.BriefingTemplateCreate,
    db: Session = Depends(get_db_dep),
    actor: models.User = Depends(require_roles(models.RoleName.admin, models.RoleName.supervisor)),
):
    template = db.get(models.BriefingTemplate, template_id)
    if not template:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")

    duplicate = db.query(models.BriefingTemplate).filter(models.BriefingTemplate.title == template_in.title, models.BriefingTemplate.id != template_id).first()
    if duplicate:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Template title already exists")

    template.title = template_in.title
    template.description = template_in.description
    template.items.clear()
    db.flush()
    for item in template_in.items:
        db.add(models.BriefingTemplateItem(template_id=template.id, text=item.text, item_order=item.item_order))
    db.commit()
    db.refresh(template)
    crud.create_audit_log(db, actor_id=actor.id, action="TEMPLATE_UPDATED", target_type="briefing_template", target_id=template.id)
    return template



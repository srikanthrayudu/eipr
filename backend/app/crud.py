from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from typing import Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models
from app.core import security


def get_user(db: Session, user_id: int) -> Optional[models.User]:
    return db.get(models.User, user_id)


def get_user_by_email(db: Session, email: str) -> Optional[models.User]:
    return db.query(models.User).filter(models.User.email == email, models.User.deleted_at.is_(None)).first()


def create_user(
    db: Session,
    *,
    name: str,
    email: str,
    password: str,
    role: models.RoleName = models.RoleName.worker,
    phone: Optional[str] = None,
) -> models.User:
    user = models.User(
        name=name,
        email=email,
        password_hash=security.hash_password(password),
        role=role,
        phone=phone,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> Optional[models.User]:
    user = get_user_by_email(db, email)
    if not user:
        return None
    if not security.verify_password(password, user.password_hash):
        return None
    return user


def create_site(
    db: Session,
    *,
    site_name: str,
    description: Optional[str] = None,
    address: Optional[str] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    supervisor_id: Optional[int] = None,
    status: models.SiteStatus = models.SiteStatus.active,
) -> models.Site:
    site = models.Site(
        site_name=site_name,
        description=description,
        address=address,
        latitude=latitude,
        longitude=longitude,
        supervisor_id=supervisor_id,
        status=status,
    )
    db.add(site)
    db.commit()
    db.refresh(site)
    return site


def list_sites(db: Session, limit: int = 100, offset: int = 0) -> list[models.Site]:
    return (
        db.query(models.Site)
        .filter(models.Site.deleted_at.is_(None))
        .order_by(models.Site.created_at.desc())
        .limit(limit)
        .offset(offset)
        .all()
    )


def assign_worker_to_site(db: Session, *, worker_id: int, site_id: int) -> models.SiteAssignment:
    existing = (
        db.query(models.SiteAssignment)
        .filter(models.SiteAssignment.worker_id == worker_id, models.SiteAssignment.site_id == site_id)
        .first()
    )
    if existing:
        return existing
    assignment = models.SiteAssignment(worker_id=worker_id, site_id=site_id)
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return assignment


def create_audit_log(
    db: Session,
    *,
    actor_id: Optional[int],
    action: str,
    target_type: Optional[str] = None,
    target_id: Optional[int] = None,
    meta: Optional[dict] = None,
) -> models.AuditLog:
    log = models.AuditLog(
        actor_id=actor_id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        meta=meta,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def compute_document_status(expiry_date: Optional[datetime]) -> models.DocumentStatus:
    if not expiry_date:
        return models.DocumentStatus.valid

    now = datetime.now(UTC)
    expiry = expiry_date if expiry_date.tzinfo else expiry_date.replace(tzinfo=UTC)
    delta_days = (expiry.date() - now.date()).days
    if delta_days < 0:
        return models.DocumentStatus.expired
    if delta_days <= 30:
        return models.DocumentStatus.expiring
    return models.DocumentStatus.valid


def generate_expiry_notifications(db: Session) -> int:
    created = 0
    now = datetime.now(UTC)
    docs = db.query(models.Document).all()
    for doc in docs:
        if not doc.expiry_date:
            continue
        expiry = doc.expiry_date if doc.expiry_date.tzinfo else doc.expiry_date.replace(tzinfo=UTC)
        remaining = (expiry.date() - now.date()).days
        status = compute_document_status(doc.expiry_date)
        if doc.status != status:
            doc.status = status
        if remaining in {30, 15, 7} or remaining < 0:
            title = f"Document expiry alert: {remaining} days"
            if remaining < 0:
                title = "Document expired"
            notification = models.Notification(
                title=title,
                body=f"Document #{doc.id} expires on {expiry.date().isoformat()}",
                document_id=doc.id,
                severity="HIGH" if remaining <= 7 else "MEDIUM",
            )
            db.add(notification)
            created += 1
    db.commit()
    return created


def compliance_score(db: Session) -> int:
    score = 100

    expired_docs = db.query(func.count(models.Document.id)).filter(models.Document.status == models.DocumentStatus.expired).scalar() or 0
    expired_insurance = (
        db.query(func.count(models.Document.id))
        .join(models.DocumentType, models.DocumentType.id == models.Document.document_type_id)
        .filter(models.Document.status == models.DocumentStatus.expired, models.DocumentType.name == "Contractor Insurance")
        .scalar()
        or 0
    )
    expired_license = (
        db.query(func.count(models.Document.id))
        .join(models.DocumentType, models.DocumentType.id == models.Document.document_type_id)
        .filter(models.Document.status == models.DocumentStatus.expired, models.DocumentType.name == "Contractor License")
        .scalar()
        or 0
    )

    missed = db.query(func.count(models.WorkerAttendance.id)).filter(models.WorkerAttendance.status == models.AttendanceStatus.missed).scalar() or 0

    expired_worker_certs = (
        db.query(func.count(models.Document.id))
        .join(models.DocumentType, models.DocumentType.id == models.Document.document_type_id)
        .filter(
            models.Document.status == models.DocumentStatus.expired,
            models.DocumentType.name.in_(["Worker Safety Certificate", "Worker Training Certificate"]),
        )
        .scalar()
        or 0
    )

    score -= expired_insurance * 10
    score -= expired_license * 10
    score -= missed * 5
    score -= expired_worker_certs * 5
    if expired_docs and score < 0:
        return 0
    return max(0, score)

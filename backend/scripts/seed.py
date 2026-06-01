from __future__ import annotations

from datetime import datetime, timedelta

from app import crud, models
from app.db import Base, SessionLocal, engine


DEFAULT_DOC_TYPES = [
    "Contractor Insurance",
    "Contractor License",
    "Worker Safety Certificate",
    "Worker Training Certificate",
]


def create_schema() -> None:
    Base.metadata.create_all(bind=engine)


def _seed_roles(db):
    for role in models.RoleName:
        exists = db.query(models.Role).filter(models.Role.name == role).first()
        if not exists:
            db.add(models.Role(name=role))
    db.commit()


def _seed_document_types(db):
    for name in DEFAULT_DOC_TYPES:
        exists = db.query(models.DocumentType).filter(models.DocumentType.name == name).first()
        if not exists:
            db.add(models.DocumentType(name=name))
    db.commit()


def seed() -> None:
    db = SessionLocal()
    try:
        _seed_roles(db)
        _seed_document_types(db)

        admin = crud.get_user_by_email(db, "admin@safetrade.local")
        if not admin:
            admin = crud.create_user(db, name="Admin Owner", email="admin@safetrade.local", password="admin123", role=models.RoleName.admin)

        supervisors = []
        for i in range(1, 3):
            email = f"supervisor{i}@safetrade.local"
            sup = crud.get_user_by_email(db, email)
            if not sup:
                sup = crud.create_user(
                    db,
                    name=f"Supervisor {i}",
                    email=email,
                    password="super123",
                    role=models.RoleName.supervisor,
                )
            supervisors.append(sup)

        sites = db.query(models.Site).filter(models.Site.deleted_at.is_(None)).all()
        if not sites:
            sites = [
                crud.create_site(db, site_name="Site Alpha", description="Primary electrical site", address="123 Main St", latitude=12.9716, longitude=77.5946, supervisor_id=supervisors[0].id),
                crud.create_site(db, site_name="Site Beta", description="Plumbing retrofit zone", address="456 Side Ave", latitude=12.2958, longitude=76.6394, supervisor_id=supervisors[1].id),
                crud.create_site(db, site_name="Site Gamma", description="Mechanical works", address="789 Off Rd", latitude=11.0168, longitude=76.9558, supervisor_id=supervisors[0].id),
            ]

        workers = []
        for i in range(1, 11):
            email = f"worker{i}@safetrade.local"
            worker = crud.get_user_by_email(db, email)
            if not worker:
                worker = crud.create_user(
                    db,
                    name=f"Worker {i}",
                    email=email,
                    password="worker123",
                    role=models.RoleName.worker,
                )
            workers.append(worker)

        inspector = crud.get_user_by_email(db, "inspector@safetrade.local")
        if not inspector:
            inspector = crud.create_user(db, name="Inspector", email="inspector@safetrade.local", password="inspect123", role=models.RoleName.inspector)

        if not db.query(models.SiteAssignment).count():
            for i, worker in enumerate(workers):
                site = sites[i % len(sites)]
                crud.assign_worker_to_site(db, worker_id=worker.id, site_id=site.id)

        template = db.query(models.BriefingTemplate).first()
        if not template:
            template = models.BriefingTemplate(title="Electrical Safety Checklist", description="Daily startup checklist", created_by=supervisors[0].id)
            db.add(template)
            db.flush()
            items = [
                "Wear helmet",
                "Wear gloves",
                "Check equipment",
                "Isolate power source",
                "Emergency exits known",
            ]
            for idx, text in enumerate(items, start=1):
                db.add(models.BriefingTemplateItem(template_id=template.id, text=text, item_order=idx))

            template2 = models.BriefingTemplate(title="General Plumbing Safety", description="Plumbing and pressure check", created_by=supervisors[1].id)
            db.add(template2)
            db.flush()
            for idx, text in enumerate(["PPE on", "Pressure line inspected", "Leak kits ready", "Isolate valves"], start=1):
                db.add(models.BriefingTemplateItem(template_id=template2.id, text=text, item_order=idx))
            db.commit()

        session = db.query(models.BriefingSession).first()
        if not session:
            session = models.BriefingSession(
                title="Morning Electrical Briefing",
                site_id=sites[0].id,
                template_id=db.query(models.BriefingTemplate.id).filter(models.BriefingTemplate.title == "Electrical Safety Checklist").scalar(),
                supervisor_id=supervisors[0].id,
                scheduled_date=datetime.utcnow(),
                status=models.SessionStatus.active,
            )
            db.add(session)
            db.flush()

            assigned_workers = workers[:5]
            for worker in assigned_workers:
                db.add(models.SessionWorker(session_id=session.id, worker_id=worker.id))
            db.commit()

            # Seed sample attendance + evidence for first two workers
            for worker in assigned_workers[:2]:
                attendance = models.WorkerAttendance(
                    session_id=session.id,
                    worker_id=worker.id,
                    site_id=sites[0].id,
                    acknowledged=True,
                    gps_latitude=12.9716,
                    gps_longitude=77.5946,
                    worker_photo_path="backend/uploads/photos/demo_worker.jpg",
                    submitted_at=datetime.utcnow(),
                    status=models.AttendanceStatus.submitted,
                )
                db.add(attendance)
                db.flush()
                db.add(
                    models.EvidenceRecord(
                        attendance_id=attendance.id,
                        worker_id=worker.id,
                        site_id=sites[0].id,
                        session_id=session.id,
                        gps_latitude=12.9716,
                        gps_longitude=77.5946,
                        worker_photo_path="backend/uploads/photos/demo_worker.jpg",
                        acknowledged=True,
                        acknowledged_at=datetime.utcnow(),
                    )
                )
            db.commit()

        if not db.query(models.Document).count():
            doc_types = {dt.name: dt.id for dt in db.query(models.DocumentType).all()}
            db.add(
                models.Document(
                    document_type_id=doc_types["Contractor Insurance"],
                    owner_type="contractor",
                    owner_id=admin.id,
                    document_number="INS-1001",
                    issue_date=datetime.utcnow() - timedelta(days=200),
                    expiry_date=datetime.utcnow() + timedelta(days=20),
                    file_path="backend/uploads/documents/sample_insurance.pdf",
                    status=models.DocumentStatus.expiring,
                )
            )
            db.add(
                models.Document(
                    document_type_id=doc_types["Contractor License"],
                    owner_type="contractor",
                    owner_id=admin.id,
                    document_number="LIC-2001",
                    issue_date=datetime.utcnow() - timedelta(days=500),
                    expiry_date=datetime.utcnow() - timedelta(days=5),
                    file_path="backend/uploads/documents/sample_license.pdf",
                    status=models.DocumentStatus.expired,
                )
            )
            db.commit()

        crud.generate_expiry_notifications(db)
        print("Seed complete")
        print("Admin: admin@safetrade.local / admin123")
        print("Supervisor: supervisor1@safetrade.local / super123")
        print("Worker: worker1@safetrade.local / worker123")
        print("Inspector: inspector@safetrade.local / inspect123")

    finally:
        db.close()


if __name__ == "__main__":
    create_schema()
    seed()

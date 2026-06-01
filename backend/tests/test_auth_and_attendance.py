from __future__ import annotations

import os
from pathlib import Path

os.environ["DATABASE_URL"] = "sqlite:///./test_safetrade.db"

from fastapi.testclient import TestClient

from app.main import app
from app.db import Base, engine, SessionLocal
from app import models
from scripts.seed import seed


client = TestClient(app)


def setup_module() -> None:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    seed()


def teardown_module() -> None:
    Base.metadata.drop_all(bind=engine)
    test_db = Path("test_safetrade.db")
    if test_db.exists():
        test_db.unlink()


def _login(email: str, password: str) -> dict:
    response = client.post(
        "/api/v1/auth/token",
        data={"username": email, "password": password},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_refresh_token_flow() -> None:
    token = _login("worker3@safetrade.local", "worker123")
    refresh = client.post("/api/v1/auth/refresh", json={"refresh_token": token["refresh_token"]})
    assert refresh.status_code == 200
    body = refresh.json()
    assert body["access_token"]
    assert body["refresh_token"]


def test_attendance_submission_generates_evidence() -> None:
    db = SessionLocal()
    try:
        session = db.query(models.BriefingSession).first()
        assert session is not None
        worker = db.query(models.User).filter(models.User.email == "worker3@safetrade.local").first()
        assert worker is not None
        assigned = (
            db.query(models.SessionWorker)
            .filter(models.SessionWorker.session_id == session.id, models.SessionWorker.worker_id == worker.id)
            .first()
        )
        assert assigned is not None
    finally:
        db.close()

    token = _login("worker3@safetrade.local", "worker123")

    files = {"worker_photo": ("worker3.jpg", b"fake-image-bytes", "image/jpeg")}
    data = {
        "session_id": str(session.id),
        "acknowledged": "true",
        "password_confirmation": "worker123",
        "gps_latitude": "12.9716",
        "gps_longitude": "77.5946",
    }
    response = client.post(
        "/api/v1/attendance/submit",
        data=data,
        files=files,
        headers={"Authorization": f"Bearer {token['access_token']}"},
    )
    assert response.status_code == 200, response.text
    payload = response.json()
    assert payload["attendance_id"] > 0
    assert payload["evidence_id"] > 0

    duplicate = client.post(
        "/api/v1/attendance/submit",
        data=data,
        files=files,
        headers={"Authorization": f"Bearer {token['access_token']}"},
    )
    assert duplicate.status_code == 409


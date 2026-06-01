from __future__ import annotations

from fastapi import APIRouter

from app.api import (
    attendance,
    audit,
    auth,
    dashboard,
    documents,
    evidence,
    files,
    notifications,
    sessions,
    sites,
    templates,
    users,
    reports,
)

router = APIRouter()

router.include_router(auth.router, prefix="/auth", tags=["auth"])
router.include_router(users.router, prefix="/users", tags=["users"])
router.include_router(sites.router, prefix="/sites", tags=["sites"])
router.include_router(templates.router, prefix="/templates", tags=["briefing-templates"])
router.include_router(sessions.router, prefix="/sessions", tags=["briefing-sessions"])
router.include_router(attendance.router, prefix="/attendance", tags=["attendance"])
router.include_router(evidence.router, prefix="/evidence", tags=["evidence"])
router.include_router(documents.router, prefix="/documents", tags=["documents"])
router.include_router(notifications.router, prefix="/notifications", tags=["notifications"])
router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
router.include_router(audit.router, prefix="/audit", tags=["audit"])
router.include_router(reports.router, prefix="/reports", tags=["reports"])
router.include_router(files.router, prefix="/files", tags=["files"])

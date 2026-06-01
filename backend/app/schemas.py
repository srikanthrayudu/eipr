from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import (
    DocumentStatus,
    RoleName,
    SessionStatus,
    SiteStatus,
    UserStatus,
)


class Token(BaseModel):
    access_token: str
    refresh_token: Optional[str] = None
    token_type: str = "bearer"


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class UserBase(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    email: EmailStr
    phone: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(min_length=6, max_length=128)
    role: RoleName = RoleName.worker


class UserUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    password: Optional[str] = Field(default=None, min_length=6, max_length=128)
    role: Optional[RoleName] = None


class UserRead(UserBase):
    id: int
    role: RoleName
    status: UserStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SiteBase(BaseModel):
    site_name: str
    description: Optional[str] = None
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: SiteStatus = SiteStatus.active


class SiteCreate(SiteBase):
    supervisor_id: Optional[int] = None


class SiteUpdate(SiteCreate):
    pass


class SiteRead(SiteBase):
    id: int
    supervisor_id: Optional[int]
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SiteAssignmentCreate(BaseModel):
    worker_id: int
    site_id: int


class SiteAssignmentRead(BaseModel):
    id: int
    worker_id: int
    site_id: int
    assigned_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BriefingTemplateItemCreate(BaseModel):
    text: str
    item_order: int = 0


class BriefingTemplateItemRead(BriefingTemplateItemCreate):
    id: int

    model_config = ConfigDict(from_attributes=True)


class BriefingTemplateCreate(BaseModel):
    title: str
    description: Optional[str] = None
    items: list[BriefingTemplateItemCreate] = []


class BriefingTemplateRead(BaseModel):
    id: int
    title: str
    description: Optional[str]
    items: list[BriefingTemplateItemRead] = []

    model_config = ConfigDict(from_attributes=True)


class BriefingSessionCreate(BaseModel):
    title: str
    site_id: int
    template_id: Optional[int] = None
    scheduled_date: Optional[datetime] = None
    worker_ids: list[int] = []


class BriefingSessionRead(BaseModel):
    id: int
    title: str
    site_id: int
    template_id: Optional[int]
    supervisor_id: int
    scheduled_date: Optional[datetime]
    status: SessionStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SessionStatusUpdate(BaseModel):
    status: SessionStatus


class AttendanceSubmitResponse(BaseModel):
    attendance_id: int
    evidence_id: int
    submitted_at: datetime


class EvidenceRead(BaseModel):
    id: int
    attendance_id: int
    worker_id: int
    site_id: int
    session_id: int
    gps_latitude: Optional[float]
    gps_longitude: Optional[float]
    worker_photo_path: str
    group_photo_path: Optional[str]
    acknowledged: bool
    acknowledged_at: Optional[datetime]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DocumentTypeRead(BaseModel):
    id: int
    name: str

    model_config = ConfigDict(from_attributes=True)


class DocumentRead(BaseModel):
    id: int
    document_type_id: int
    owner_type: str
    owner_id: int
    document_number: Optional[str]
    issue_date: Optional[datetime]
    expiry_date: Optional[datetime]
    file_path: str
    status: DocumentStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationRead(BaseModel):
    id: int
    title: str
    body: Optional[str]
    user_id: Optional[int]
    document_id: Optional[int]
    severity: str
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DashboardSummary(BaseModel):
    total_sites: int
    total_workers: int
    todays_briefings: int
    pending_attendance: int
    completed_attendance: int
    evidence_records_generated: int
    expiring_documents: int
    expired_documents: int
    compliance_score: int


class AuditLogRead(BaseModel):
    id: int
    actor_id: Optional[int]
    action: str
    target_type: Optional[str]
    target_id: Optional[int]
    meta: Optional[dict]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ReportMeta(BaseModel):
    report_name: str
    generated_at: datetime
    file_path: str

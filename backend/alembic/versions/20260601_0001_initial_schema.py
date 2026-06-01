"""initial schema for SafeTrade

Revision ID: 20260601_0001
Revises:
Create Date: 2026-06-01
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "20260601_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    role_name = sa.Enum("admin", "supervisor", "worker", "inspector", name="rolename")
    site_status = sa.Enum("active", "inactive", name="sitestatus")
    user_status = sa.Enum("active", "inactive", name="userstatus")
    session_status = sa.Enum("draft", "active", "completed", name="sessionstatus")
    attendance_status = sa.Enum("pending", "submitted", "missed", name="attendancestatus")
    document_status = sa.Enum("valid", "expiring", "expired", name="documentstatus")

    role_name.create(op.get_bind(), checkfirst=True)
    site_status.create(op.get_bind(), checkfirst=True)
    user_status.create(op.get_bind(), checkfirst=True)
    session_status.create(op.get_bind(), checkfirst=True)
    attendance_status.create(op.get_bind(), checkfirst=True)
    document_status.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "roles",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", role_name, nullable=False, unique=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )

    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("email", sa.String(length=200), nullable=False, unique=True),
        sa.Column("phone", sa.String(length=50), nullable=True),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", role_name, nullable=False),
        sa.Column("status", user_status, nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.Column("deleted_at", sa.DateTime(), nullable=True),
    )
    op.create_index("ix_users_id", "users", ["id"])
    op.create_index("ix_users_email", "users", ["email"])

    op.create_table(
        "sites",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("site_name", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("address", sa.String(length=400), nullable=True),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("status", site_status, nullable=False),
        sa.Column("supervisor_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.Column("deleted_at", sa.DateTime(), nullable=True),
    )
    op.create_index("ix_sites_id", "sites", ["id"])
    op.create_index("ix_sites_site_name", "sites", ["site_name"])
    op.create_index("ix_sites_supervisor_id", "sites", ["supervisor_id"])

    op.create_table(
        "site_assignments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("worker_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("site_id", sa.Integer(), sa.ForeignKey("sites.id"), nullable=False),
        sa.Column("assigned_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("worker_id", "site_id", name="uq_worker_site_assignment"),
    )
    op.create_index("ix_site_assignments_worker_id", "site_assignments", ["worker_id"])
    op.create_index("ix_site_assignments_site_id", "site_assignments", ["site_id"])

    op.create_table(
        "briefing_templates",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(length=200), nullable=False, unique=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_briefing_templates_id", "briefing_templates", ["id"])

    op.create_table(
        "briefing_template_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("template_id", sa.Integer(), sa.ForeignKey("briefing_templates.id"), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("item_order", sa.Integer(), nullable=False),
    )
    op.create_index("ix_briefing_template_items_id", "briefing_template_items", ["id"])
    op.create_index("ix_briefing_template_items_template_id", "briefing_template_items", ["template_id"])

    op.create_table(
        "briefing_sessions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("site_id", sa.Integer(), sa.ForeignKey("sites.id"), nullable=False),
        sa.Column("template_id", sa.Integer(), sa.ForeignKey("briefing_templates.id"), nullable=True),
        sa.Column("supervisor_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("scheduled_date", sa.DateTime(), nullable=True),
        sa.Column("status", session_status, nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_briefing_sessions_id", "briefing_sessions", ["id"])
    op.create_index("ix_briefing_sessions_site_id", "briefing_sessions", ["site_id"])
    op.create_index("ix_briefing_sessions_template_id", "briefing_sessions", ["template_id"])
    op.create_index("ix_briefing_sessions_supervisor_id", "briefing_sessions", ["supervisor_id"])

    op.create_table(
        "session_workers",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("session_id", sa.Integer(), sa.ForeignKey("briefing_sessions.id"), nullable=False),
        sa.Column("worker_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("assigned_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("session_id", "worker_id", name="uq_session_worker"),
    )
    op.create_index("ix_session_workers_session_id", "session_workers", ["session_id"])
    op.create_index("ix_session_workers_worker_id", "session_workers", ["worker_id"])

    op.create_table(
        "worker_attendance",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("session_id", sa.Integer(), sa.ForeignKey("briefing_sessions.id"), nullable=False),
        sa.Column("worker_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("site_id", sa.Integer(), sa.ForeignKey("sites.id"), nullable=False),
        sa.Column("acknowledged", sa.Boolean(), nullable=False),
        sa.Column("gps_latitude", sa.Float(), nullable=True),
        sa.Column("gps_longitude", sa.Float(), nullable=True),
        sa.Column("worker_photo_path", sa.String(length=400), nullable=False),
        sa.Column("submitted_at", sa.DateTime(), nullable=False),
        sa.Column("status", attendance_status, nullable=False),
        sa.UniqueConstraint("session_id", "worker_id", name="uq_attendance_once"),
    )
    op.create_index("ix_worker_attendance_id", "worker_attendance", ["id"])
    op.create_index("ix_worker_attendance_session_id", "worker_attendance", ["session_id"])
    op.create_index("ix_worker_attendance_worker_id", "worker_attendance", ["worker_id"])
    op.create_index("ix_worker_attendance_site_id", "worker_attendance", ["site_id"])

    op.create_table(
        "evidence_records",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("attendance_id", sa.Integer(), sa.ForeignKey("worker_attendance.id"), nullable=False),
        sa.Column("worker_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("site_id", sa.Integer(), sa.ForeignKey("sites.id"), nullable=False),
        sa.Column("session_id", sa.Integer(), sa.ForeignKey("briefing_sessions.id"), nullable=False),
        sa.Column("gps_latitude", sa.Float(), nullable=True),
        sa.Column("gps_longitude", sa.Float(), nullable=True),
        sa.Column("worker_photo_path", sa.String(length=400), nullable=False),
        sa.Column("group_photo_path", sa.String(length=400), nullable=True),
        sa.Column("acknowledged", sa.Boolean(), nullable=False),
        sa.Column("acknowledged_at", sa.DateTime(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("attendance_id", name="uq_evidence_attendance"),
    )
    op.create_index("ix_evidence_records_id", "evidence_records", ["id"])
    op.create_index("ix_evidence_records_worker_id", "evidence_records", ["worker_id"])
    op.create_index("ix_evidence_records_site_id", "evidence_records", ["site_id"])
    op.create_index("ix_evidence_records_session_id", "evidence_records", ["session_id"])
    op.create_index("ix_evidence_worker_site_session", "evidence_records", ["worker_id", "site_id", "session_id"])

    op.create_table(
        "document_types",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=120), nullable=False, unique=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )

    op.create_table(
        "documents",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("document_type_id", sa.Integer(), sa.ForeignKey("document_types.id"), nullable=False),
        sa.Column("owner_type", sa.String(length=50), nullable=False),
        sa.Column("owner_id", sa.Integer(), nullable=False),
        sa.Column("document_number", sa.String(length=200), nullable=True),
        sa.Column("issue_date", sa.DateTime(), nullable=True),
        sa.Column("expiry_date", sa.DateTime(), nullable=True),
        sa.Column("file_path", sa.String(length=400), nullable=False),
        sa.Column("status", document_status, nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_documents_id", "documents", ["id"])
    op.create_index("ix_documents_owner", "documents", ["owner_type", "owner_id"])
    op.create_index("ix_documents_expiry_date", "documents", ["expiry_date"])

    op.create_table(
        "notifications",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("body", sa.Text(), nullable=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("document_id", sa.Integer(), sa.ForeignKey("documents.id"), nullable=True),
        sa.Column("severity", sa.String(length=20), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_notifications_id", "notifications", ["id"])
    op.create_index("ix_notifications_user_id", "notifications", ["user_id"])

    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("actor_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("action", sa.String(length=200), nullable=False),
        sa.Column("target_type", sa.String(length=100), nullable=True),
        sa.Column("target_id", sa.Integer(), nullable=True),
        sa.Column("meta", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_audit_logs_id", "audit_logs", ["id"])
    op.create_index("ix_audit_logs_actor_id", "audit_logs", ["actor_id"])
    op.create_index("ix_audit_created_actor", "audit_logs", ["created_at", "actor_id"])


def downgrade() -> None:
    op.drop_index("ix_audit_created_actor", table_name="audit_logs")
    op.drop_index("ix_audit_logs_actor_id", table_name="audit_logs")
    op.drop_index("ix_audit_logs_id", table_name="audit_logs")
    op.drop_table("audit_logs")

    op.drop_index("ix_notifications_user_id", table_name="notifications")
    op.drop_index("ix_notifications_id", table_name="notifications")
    op.drop_table("notifications")

    op.drop_index("ix_documents_expiry_date", table_name="documents")
    op.drop_index("ix_documents_owner", table_name="documents")
    op.drop_index("ix_documents_id", table_name="documents")
    op.drop_table("documents")

    op.drop_table("document_types")

    op.drop_index("ix_evidence_worker_site_session", table_name="evidence_records")
    op.drop_index("ix_evidence_records_session_id", table_name="evidence_records")
    op.drop_index("ix_evidence_records_site_id", table_name="evidence_records")
    op.drop_index("ix_evidence_records_worker_id", table_name="evidence_records")
    op.drop_index("ix_evidence_records_id", table_name="evidence_records")
    op.drop_table("evidence_records")

    op.drop_index("ix_worker_attendance_site_id", table_name="worker_attendance")
    op.drop_index("ix_worker_attendance_worker_id", table_name="worker_attendance")
    op.drop_index("ix_worker_attendance_session_id", table_name="worker_attendance")
    op.drop_index("ix_worker_attendance_id", table_name="worker_attendance")
    op.drop_table("worker_attendance")

    op.drop_index("ix_session_workers_worker_id", table_name="session_workers")
    op.drop_index("ix_session_workers_session_id", table_name="session_workers")
    op.drop_table("session_workers")

    op.drop_index("ix_briefing_sessions_supervisor_id", table_name="briefing_sessions")
    op.drop_index("ix_briefing_sessions_template_id", table_name="briefing_sessions")
    op.drop_index("ix_briefing_sessions_site_id", table_name="briefing_sessions")
    op.drop_index("ix_briefing_sessions_id", table_name="briefing_sessions")
    op.drop_table("briefing_sessions")

    op.drop_index("ix_briefing_template_items_template_id", table_name="briefing_template_items")
    op.drop_index("ix_briefing_template_items_id", table_name="briefing_template_items")
    op.drop_table("briefing_template_items")

    op.drop_index("ix_briefing_templates_id", table_name="briefing_templates")
    op.drop_table("briefing_templates")

    op.drop_index("ix_site_assignments_site_id", table_name="site_assignments")
    op.drop_index("ix_site_assignments_worker_id", table_name="site_assignments")
    op.drop_table("site_assignments")

    op.drop_index("ix_sites_supervisor_id", table_name="sites")
    op.drop_index("ix_sites_site_name", table_name="sites")
    op.drop_index("ix_sites_id", table_name="sites")
    op.drop_table("sites")

    op.drop_index("ix_users_email", table_name="users")
    op.drop_index("ix_users_id", table_name="users")
    op.drop_table("users")

    op.drop_table("roles")

    sa.Enum(name="documentstatus").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="attendancestatus").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="sessionstatus").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="userstatus").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="sitestatus").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="rolename").drop(op.get_bind(), checkfirst=True)


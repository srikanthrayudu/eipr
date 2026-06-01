# SafeTrade Backend

FastAPI backend for **SafeTrade - Digital Safety Evidence & Compliance Vault**.

## Features implemented

- JWT auth with access + refresh tokens
- Role-based access control (admin, supervisor, worker, inspector)
- Site management, worker assignment, briefing templates, briefing sessions
- Worker attendance workflow with password re-confirmation and GPS capture
- Immutable evidence vault records auto-generated on attendance submission
- Compliance document upload and expiry status tracking
- Notification generation for expiring/expired documents
- Dashboard summary metrics and compliance score
- Audit log vault with filtering
- PDF report generation (attendance/site/evidence/expired documents)

## Local setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -e .
```

## Run migrations

```bash
cd backend
source .venv/bin/activate
alembic -c alembic.ini upgrade head
```

## Seed demo data

```bash
cd backend
source .venv/bin/activate
python -m scripts.seed
```

Demo users:

- Admin: `admin@safetrade.local` / `admin123`
- Supervisor: `supervisor1@safetrade.local` / `super123`
- Worker: `worker1@safetrade.local` / `worker123`
- Inspector: `inspector@safetrade.local` / `inspect123`

## Run API

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open docs at `http://localhost:8000/docs`.

## Run tests

```bash
cd backend
source .venv/bin/activate
pytest -q
```

## Upload paths

- Photos: `backend/uploads/photos`
- Documents and reports: `backend/uploads/documents`

## Notes

- Local file paths are stored as relative values and can be fetched through `/api/v1/files/{path}`.
- Evidence records are intentionally immutable; only read endpoints are exposed for evidence.

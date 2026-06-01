# SafeTrade - Digital Safety Evidence & Compliance Vault

SafeTrade is an evidence-first compliance platform for small contractors (electricians, plumbers, technicians, maintenance and small construction teams).

## Modules included

- Authentication + RBAC
- Site and worker management
- Briefing templates and sessions
- Worker attendance submission with GPS and mandatory photo
- Immutable evidence vault
- Compliance documents and expiry notifications
- Compliance dashboard + score
- Audit vault
- PDF reporting

## Project structure

- `backend` - FastAPI, SQLAlchemy, Alembic, JWT auth
- `frontend` - React, Vite, Material UI, React Router
- `podman-compose.yml` - postgres + backend + frontend

## Quick start (local)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -e .
alembic -c alembic.ini upgrade head
python -m scripts.seed
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

```bash
cd frontend
npm install
npm run dev
```

## Podman compose

```bash
cd /home/srikanth-r/Desktop/eipr
podman-compose up --build
```

## Demo credentials

- Admin: `admin@safetrade.local` / `admin123`
- Supervisor: `supervisor1@safetrade.local` / `super123`
- Worker: `worker1@safetrade.local` / `worker123`
- Inspector: `inspector@safetrade.local` / `inspect123`


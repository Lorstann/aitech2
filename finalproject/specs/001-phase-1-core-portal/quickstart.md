# Quickstart: Phase 1 Core Portal — InnovatEPAM Portal

**Date**: 2026-05-15  
**Branch**: `001-phase-1-core-portal`

Get the full stack running locally in under 10 minutes.

---

## Prerequisites

| Tool | Minimum Version | Check |
|------|----------------|-------|
| Python | 3.11 | `python --version` |
| Node.js | 18 LTS | `node --version` |
| npm | 9+ | `npm --version` |
| Git | any | `git --version` |

---

## 1. Clone & Branch

```bash
git clone <repo-url>
cd innovatepam-portal
git checkout -b 001-phase-1-core-portal   # or switch if already created
```

---

## 2. Backend Setup

```bash
cd backend

# Create virtualenv
python -m venv .venv

# Activate (macOS/Linux)
source .venv/bin/activate

# Activate (Windows PowerShell)
.venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt
```

**`requirements.txt`** (minimum Phase 1 set):
```
fastapi==0.111.*
uvicorn[standard]==0.29.*
sqlalchemy==2.*
alembic==1.13.*
pydantic[email]==2.*
pydantic-settings==2.*
passlib[bcrypt]==1.7.*
python-jose[cryptography]==3.3.*
python-multipart==0.0.*
filetype==1.2.*
python-dotenv==1.0.*

# Dev/test
pytest==8.*
pytest-cov==5.*
httpx==0.27.*        # for TestClient
```

**Create `.env`** (copy from `.env.example`, never commit real values):
```bash
cp .env.example .env
```

**`.env.example`**:
```env
DATABASE_URL=sqlite:///./app.db
JWT_SECRET_KEY=CHANGE_ME_use_32_random_bytes
FILE_STORAGE_PATH=./uploads
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=noreply@innovatepam.local
```

> Generate a secure key: `python -c "import secrets; print(secrets.token_hex(32))"`

**Run Alembic migration** (first time):
```bash
alembic upgrade head
```

**Create uploads directory**:
```bash
mkdir -p uploads
```

**Start the backend**:
```bash
uvicorn app.main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

---

## 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env.local
cp .env.example .env.local
```

**`.env.example`**:
```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

**Start the dev server**:
```bash
npm run dev
```

App available at: http://localhost:5173

---

## 4. Create First Admin Account

After starting the backend, register an account via the API and promote it to admin:

```bash
# Register
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "adminpass1"}'

# Open the SQLite DB and set role
sqlite3 backend/app.db "UPDATE users SET role='admin' WHERE email='admin@example.com';"
```

> In Phase 4, the first-admin seeding will be automated via an Alembic data migration.

---

## 5. Running Tests

### Backend
```bash
cd backend
pytest --cov=app --cov-report=term-missing -v
```
Target: ≥ 80% line coverage. The test suite uses an in-memory SQLite database (`sqlite:///:memory:`) — it never reads from or writes to `app.db`.

### Frontend
```bash
cd frontend
npm run test          # Vitest (watch mode)
npm run test:coverage # with coverage report
```
Target: ≥ 70% line coverage.

---

## 6. Lint

### Backend (Ruff)
```bash
cd backend
ruff check .
ruff format --check .
```

### Frontend (ESLint + Prettier)
```bash
cd frontend
npm run lint
npm run format:check
```

Both must report zero errors before committing. Warnings are not acceptable as a steady state.

---

## 7. Key Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | SQLite path or PostgreSQL DSN |
| `JWT_SECRET_KEY` | Yes | ≥ 32 bytes random hex — never commit |
| `FILE_STORAGE_PATH` | Yes | Absolute or relative path for uploads |
| `SMTP_HOST` | Yes | SMTP relay hostname |
| `SMTP_PORT` | Yes | SMTP port (25, 587, or 1025 for local) |
| `SMTP_USER` | No | SMTP auth username (empty = no auth) |
| `SMTP_PASSWORD` | No | SMTP auth password |
| `SMTP_FROM` | Yes | From address for outbound email |

---

## 8. Project Layout Quick Reference

```
backend/app/
  main.py          ← FastAPI factory (routers only, zero business logic)
  deps.py          ← get_current_user, require_role
  routers/         ← one file per domain (auth, ideas, evaluations, files, users, admin)
  services/        ← all business logic; status machine lives in evaluation_service.py
  models/          ← SQLAlchemy ORM models
  schemas/         ← Pydantic v2 request/response models

frontend/src/
  api/             ← axios client + per-domain API functions
  pages/           ← auth/, submitter/, evaluator/, admin/
  components/ui/   ← shadcn/ui generated files (do NOT edit manually)
  stores/          ← Zustand auth store
```

---

## 9. Local Email Testing

Use [Mailpit](https://mailpit.axllent.org/) (recommended) or [MailHog](https://github.com/mailhog/MailHog) to capture outbound emails without sending them:

```bash
# Mailpit (Docker)
docker run -d -p 1025:1025 -p 8025:8025 axllent/mailpit

# Then set in .env:
# SMTP_HOST=localhost
# SMTP_PORT=1025
```

Web UI for captured emails: http://localhost:8025

---

## 10. Useful Commands Summary

| Task | Command |
|------|---------|
| Start backend | `cd backend && uvicorn app.main:app --reload` |
| Start frontend | `cd frontend && npm run dev` |
| Run migrations | `cd backend && alembic upgrade head` |
| New migration | `cd backend && alembic revision --autogenerate -m "description"` |
| Backend tests | `cd backend && pytest --cov=app -v` |
| Frontend tests | `cd frontend && npm run test:coverage` |
| Backend lint | `cd backend && ruff check . && ruff format --check .` |
| Frontend lint | `cd frontend && npm run lint` |
| Generate secret | `python -c "import secrets; print(secrets.token_hex(32))"` |

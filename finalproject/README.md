# InnovatEPAM Portal — Phase 1: Core Portal

A full-stack idea management portal built with **FastAPI** (Python) + **React 18** (TypeScript).

---

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+ / npm
- Git

### Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy env template and configure
cp .env.example .env
# Edit .env — set JWT_SECRET_KEY to a random 32-byte hex string

# Run database migrations
alembic upgrade head

# Start dev server
uvicorn app.main:app --reload --port 8000 --limit-max-size 30000000
```

Backend API available at: http://localhost:8000  
Interactive docs: http://localhost:8000/docs

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Copy env template
cp .env.example .env.local
# Edit .env.local — set VITE_API_BASE_URL=http://localhost:8000

# Start dev server
npm run dev
```

Frontend available at: http://localhost:5173

---

## Architecture

```
backend/
├── app/
│   ├── config.py          # Pydantic Settings from environment
│   ├── database.py        # SQLAlchemy engine + SessionLocal
│   ├── deps.py            # FastAPI dependencies (auth, RBAC)
│   ├── main.py            # FastAPI app factory + CORS
│   ├── models/            # SQLAlchemy ORM models (7 tables)
│   ├── routers/           # Route handlers (auth, ideas, evaluations, files, users, admin)
│   ├── schemas/           # Pydantic request/response schemas
│   └── services/          # Business logic (auth, ideas, evaluation, notifications, files)
├── alembic/               # Database migrations
└── tests/
    └── integration/       # Integration test suites

frontend/
├── src/
│   ├── api/               # Axios API clients
│   ├── pages/             # React pages (auth, submitter, evaluator, admin)
│   ├── stores/            # Zustand state stores
│   └── App.tsx            # Router + protected routes
```

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Backend API | FastAPI 0.111, Python 3.11+ |
| Database | SQLite (Phase 1), SQLAlchemy 2.x |
| Migrations | Alembic 1.13 |
| Auth | python-jose (JWT HS256), passlib[bcrypt] |
| Frontend | React 18 + Vite 5 + TypeScript |
| UI | Tailwind CSS 3 + shadcn/ui |
| State | Zustand + TanStack Query v5 |
| Forms | React Hook Form + Zod |
| Testing | pytest 8 + httpx (backend), Vitest (frontend) |

---

## User Roles

| Role | Capabilities |
|------|-------------|
| `submitter` | Register, submit ideas, attach files, view own submissions + feedback |
| `admin` | View all ideas, evaluate (claim → accept/reject), manage users, view metrics |

---

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | Public | Create account |
| POST | `/auth/login` | Public | Get JWT pair |
| POST | `/auth/refresh` | Public | Rotate refresh token |
| POST | `/auth/logout` | Bearer | Revoke refresh token |
| GET | `/auth/me` | Bearer | Current user info |
| POST | `/ideas` | Submitter | Create idea |
| GET | `/ideas/mine` | Submitter | Paginated own ideas |
| GET | `/ideas/{id}` | Bearer | Idea detail |
| GET | `/ideas` | Admin | All ideas (filterable) |
| POST | `/ideas/{id}/attachment` | Submitter | Upload file (max 10 MB) |
| GET | `/ideas/{id}/attachment` | Bearer | Download file |
| PATCH | `/ideas/{id}/status` | Admin | Claim / record decision |
| GET | `/users` | Admin | Search users |
| PATCH | `/users/{id}` | Admin | Change role / deactivate |
| GET | `/admin/metrics` | Admin | Submission counts + avg turnaround |
| GET | `/health` | Public | Health check |

---

## Running Tests

```bash
cd backend
# Activate venv first

# All tests
pytest

# With coverage report
pytest --cov=app --cov-report=term-missing

# Specific suite
pytest tests/integration/test_auth_routes.py -v
```

Current coverage: **92%** (target: ≥80%)

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite:///./app.db` | Database connection URL |
| `JWT_SECRET_KEY` | *(required)* | Random 32+ byte secret |
| `JWT_ACCESS_TOKEN_EXPIRE_HOURS` | `8` | Access token lifetime |
| `JWT_REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Refresh token lifetime |
| `FILE_STORAGE_PATH` | `./uploads` | Attachment storage directory |
| `SMTP_HOST` | `localhost` | SMTP server host |
| `SMTP_PORT` | `1025` | SMTP server port |
| `SMTP_FROM` | `noreply@innovatepam.local` | Sender address |

### Frontend (`frontend/.env.local`)

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend API base URL |

---

## Key Design Decisions

- **Role is NOT stored in JWT** — read from DB on every request (immediate effect on role/deactivation change)
- **Stateless JWT + rotating refresh tokens** — access tokens 8h, refresh 7d, stored SHA-256 hash
- **Account lockout** — 5 failed attempts in 15 minutes triggers 429 lockout
- **1 attachment per idea** — enforced by DB UNIQUE constraint on `idea_id`
- **File validation** — magic-byte MIME detection via `filetype` library (not Content-Type header)
- **Is-overdue** — computed at query time, never persisted; `> 5` business days (Mon–Fri)
- **State machine** — `submitted → under_review → accepted | rejected`; terminal states cannot be changed

---

## Development Notes

- See `specs/001-phase-1-core-portal/plan.md` for full technical plan
- See `specs/001-phase-1-core-portal/contracts/rest-api.md` for API contract details
- ADRs in `specs/adrs/` document all key architectural decisions

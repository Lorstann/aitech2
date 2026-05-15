# Implementation Plan: Phase 1 Core Portal — InnovatEPAM Portal

**Branch**: `001-phase-1-core-portal` | **Date**: 2026-05-15 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-phase-1-core-portal/spec.md`

## Summary

Phase 1 delivers the foundational InnovatEPAM Portal: a React 18 + FastAPI modular monolith
implementing 5 user stories (Auth & Identity, Idea Submission, Evaluation Workflow, Admin
Management, Overdue Surfacing) across 22 functional requirements. The backend enforces a strict
status-machine lifecycle (`submitted → under_review → accepted | rejected`), DB-authoritative
RBAC, JWT auth with refresh-token rotation, brute-force lockout, MIME-validated file uploads,
business-day overdue detection, and SMTP email notifications. Target: Q3 2026.

## Technical Context

**Language/Version**: Python 3.11+ (backend) · TypeScript strict (frontend)  
**Primary Dependencies**:
- Backend: FastAPI 0.111+, Pydantic v2, SQLAlchemy 2.x, Alembic, passlib[bcrypt], python-jose[cryptography], python-multipart, filetype (magic-byte MIME detection)
- Frontend: React 18, Vite 5, TypeScript, shadcn/ui, Tailwind CSS, React Query (TanStack Query v5), React Hook Form + Zod

**Storage**: SQLite (dev/test) via SQLAlchemy 2.x; PostgreSQL-portable DDL enforced; local disk `FILE_STORAGE_PATH` env var; relative `storage_path` column in Attachment (no absolute paths in DB)  
**Testing**: pytest + pytest-cov + pytest-asyncio (backend); Vitest + React Testing Library (frontend)  
**Target Platform**: Linux server (production); Windows/macOS local dev  
**Project Type**: Web application — React SPA (Vite) + FastAPI REST API (single deployable monolith)  
**Performance Goals**: ≤ 500 concurrent users in Phase 1; API p95 < 500 ms under normal load  
**Constraints**: File upload ≤ 10 MB; password ≥ 8 chars; JWT access 8 h, refresh 7 d rotating; brute-force lockout 5 attempts / 15 min; OWASP Top 10 compliance  
**Scale/Scope**: ≤ 500 registered users, ≤ 1 000 idea submissions for Phase 1

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Spec-Driven:** All 5 user stories are traceable to US-001 – US-020 in `specs/stories/`;
  branch `001-phase-1-core-portal` and all commits will reference parent `US-###`.
- [x] **II. Modular Monolith:** Single FastAPI process with 6 domain modules (auth, ideas,
  evaluations, files, notifications, users) + single React SPA. No inter-process calls.
- [x] **III. DB-Authoritative Security:** `role` not in JWT payload; `get_current_user` reads
  `role`/`is_active` from DB on every request; bcrypt ≥ 12; MIME validated via magic bytes
  (filetype library); all secrets via env vars; no f-string SQL.
- [x] **IV. Test & Lint Gates:** Plan includes test tasks for all 27 ACs (happy + unhappy paths);
  ≥ 80% backend coverage, ≥ 70% frontend coverage; Ruff + ESLint/Prettier gates enforced.
- [x] **V. Phase-Bounded Scope:** Single file attachment (multiple → Phase 3); no draft
  management (Phase 4); no multi-stage review (Phase 5); SQLAlchemy models use
  PostgreSQL-portable DDL only (Integer, String, Text, Boolean, DateTime, ForeignKey).

## Project Structure

### Documentation (this feature)

```text
specs/001-phase-1-core-portal/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── rest-api.md         # REST API contract
└── tasks.md             # Phase 2 output (/speckit.tasks — not yet created)
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── main.py                        # FastAPI app factory; assembles routers only
│   ├── database.py                    # SQLAlchemy engine + session factory
│   ├── deps.py                        # get_current_user, require_role dependencies
│   ├── config.py                      # Settings (pydantic BaseSettings)
│   ├── models/
│   │   ├── user.py
│   │   ├── idea.py
│   │   ├── attachment.py
│   │   ├── evaluation.py
│   │   ├── notification.py
│   │   ├── refresh_token.py
│   │   └── login_attempt.py
│   ├── schemas/
│   │   ├── user.py
│   │   ├── idea.py
│   │   ├── attachment.py
│   │   ├── evaluation.py
│   │   └── notification.py
│   ├── routers/
│   │   ├── auth.py          # FR-001–FR-003, FR-022
│   │   ├── ideas.py         # FR-006–FR-011, FR-020–FR-021
│   │   ├── evaluations.py   # FR-012–FR-015
│   │   ├── files.py         # FR-007
│   │   ├── users.py         # FR-004–FR-005, FR-016–FR-018
│   │   └── admin.py         # FR-019
│   └── services/
│       ├── auth_service.py        # register, login, logout, token refresh
│       ├── idea_service.py        # CRUD + status machine + overdue flag
│       ├── evaluation_service.py  # claim + decide (status machine lives here)
│       ├── file_service.py        # magic-byte validation, storage write
│       ├── user_service.py        # role change, deactivation, search
│       ├── notification_service.py # email dispatch + notification record
│       └── lockout_service.py     # brute-force attempt tracking
├── alembic/
│   ├── env.py
│   └── versions/
├── tests/
│   ├── conftest.py                  # in-memory SQLite, test client, fixtures
│   ├── unit/
│   │   ├── test_auth_service.py
│   │   ├── test_idea_service.py
│   │   ├── test_evaluation_service.py
│   │   ├── test_file_service.py
│   │   └── test_lockout_service.py
│   └── integration/
│       ├── test_auth_routes.py
│       ├── test_idea_routes.py
│       ├── test_evaluation_routes.py
│       ├── test_file_routes.py
│       ├── test_user_routes.py
│       └── test_admin_routes.py
├── requirements.txt
└── .env.example

frontend/
├── src/
│   ├── main.tsx
│   ├── App.tsx                        # router config (React Router v6)
│   ├── api/
│   │   ├── client.ts                  # axios instance + token interceptor
│   │   ├── auth.ts
│   │   ├── ideas.ts
│   │   ├── evaluations.ts
│   │   ├── users.ts
│   │   └── admin.ts
│   ├── components/
│   │   ├── ui/                        # shadcn/ui generated — do not edit manually
│   │   ├── layout/
│   │   └── shared/
│   ├── pages/
│   │   ├── auth/                      # Login.tsx, Register.tsx
│   │   ├── submitter/                 # Dashboard.tsx, IdeaForm.tsx, IdeaDetail.tsx
│   │   ├── evaluator/                 # Dashboard.tsx, IdeaDetail.tsx
│   │   └── admin/                     # Users.tsx, Metrics.tsx
│   ├── hooks/
│   ├── stores/                        # auth store (Zustand)
│   └── types/
├── tests/
├── package.json
└── .env.example
```

**Structure Decision**: Web application — separate `backend/` (FastAPI) and `frontend/` (React
SPA) directories at repository root. Backend follows the constitution's module layout:
`routers/`, `services/`, `models/`, `schemas/` with one file per concern per domain.

## Complexity Tracking

*No constitution violations. All 5 gates pass.*

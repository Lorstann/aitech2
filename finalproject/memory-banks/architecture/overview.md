# Architecture Overview — InnovatEPAM Portal

**Purpose:** Reference document for AI assistants, agents, and contributors needing to understand how the InnovatEPAM Portal is structured, what technologies it uses, and how it is deployed. Read this file before designing an API, implementing a feature, choosing a library, or reasoning about data flow.

**Last updated:** 2026-05-15  
**Phase covered:** Phase 1 (Core Portal — target Q3 2026)

---

## 1. System Architecture

### Pattern: Modular Monolith (Phase 1)

The InnovatEPAM Portal is a **modular monolith** for Phase 1. A single FastAPI application serves all backend concerns (authentication, idea submission, evaluation, user management, file uploads, notifications). A single React SPA serves all frontend concerns. There is no service mesh, message broker, or separate microservice in Phase 1.

**Rationale:** The projected Phase 1 user base (≤ 500 concurrent users, ≤ 1,000 idea submissions) does not justify the operational overhead of microservices. A well-structured monolith enables faster iteration, simpler debugging, and a single deployment artefact — all of which support the Q3 2026 production deadline. Modules are kept loosely coupled internally so that specific domains (e.g., notifications, file storage) can be extracted into separate services in later phases without a full rewrite.

---

### Key Components

```
┌─────────────────────────────────────────────────────────┐
│                        Browser                          │
│   React 18 SPA (Vite build, TypeScript, shadcn/ui)      │
│   Routes: /register  /login  /dashboard/*  /admin/*     │
└───────────────────────┬─────────────────────────────────┘
                        │ HTTPS (TLS 1.2+)
                        │ JSON REST API
                        ▼
┌─────────────────────────────────────────────────────────┐
│                  FastAPI Application                    │
│                                                         │
│  ┌──────────┐  ┌────────────┐  ┌──────────────────┐    │
│  │   Auth   │  │   Ideas    │  │   Evaluations    │    │
│  │  Module  │  │   Module   │  │     Module       │    │
│  │ /api/auth│  │ /api/ideas │  │ /api/admin/ideas │    │
│  └──────────┘  └────────────┘  └──────────────────┘    │
│  ┌──────────┐  ┌────────────┐  ┌──────────────────┐    │
│  │  Users   │  │  Files     │  │  Notifications   │    │
│  │  Module  │  │  Module    │  │     Module       │    │
│  │/api/users│  │/api/files  │  │  /api/notifs     │    │
│  └──────────┘  └────────────┘  └──────────────────┘    │
│                                                         │
│  Middleware: JWT validation, RBAC, CORS, rate limiting  │
└──────────────┬──────────────┬───────────────────────────┘
               │              │
      ┌────────▼──────┐  ┌────▼──────────────┐
      │  SQLite DB    │  │  File Storage     │
      │  (Phase 1)    │  │  Local disk /     │
      │               │  │  mounted volume   │
      └───────────────┘  └───────────────────┘
               │
      ┌────────▼──────────┐
      │  SMTP Relay       │
      │  (Email notifs)   │
      └───────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Key Endpoints |
|-----------|---------------|---------------|
| **Auth Module** | Registration, login, logout, JWT issuance and refresh, bcrypt password hashing | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/refresh` |
| **Ideas Module** | Submitter-facing idea CRUD, "My Ideas" list, idea detail for submitters | `POST /api/ideas`, `GET /api/ideas`, `GET /api/ideas/{id}` |
| **Evaluations Module** | Evaluator/Admin idea list (all ideas), status transitions, evaluation comment persistence | `GET /api/admin/ideas`, `GET /api/admin/ideas/{id}`, `PATCH /api/admin/ideas/{id}/status` |
| **Users Module** | Admin user search, role management, account deactivation | `GET /api/users`, `PATCH /api/users/{id}/role`, `PATCH /api/users/{id}/deactivate` |
| **Files Module** | Multipart file upload, attachment storage, MIME-type validation | `POST /api/ideas/{id}/attachments`, `GET /api/ideas/{id}/attachments` |
| **Notifications Module** | Email dispatch via SMTP, in-app notification creation, notification list | `GET /api/notifications`, `PATCH /api/notifications/{id}/read` |

### Data Flow — Idea Submission to Decision

```
Submitter fills form
        ↓
POST /api/ideas  (multipart if attachment)
        ↓
FastAPI validates JWT → confirms Submitter role
        ↓
Pydantic validates payload
        ↓
SQLite: INSERT into ideas (status = "submitted")
        ↓
Files Module: save attachment, INSERT into attachments
        ↓
Notification Module: queue "submission received" email
        ↓
200 OK → React updates My Ideas list

-- Later: Evaluator marks Under Review --
PATCH /api/admin/ideas/{id}/status { status: "under_review" }
        ↓
State machine validates transition (submitted → under_review ✓)
        ↓
SQLite: UPDATE ideas SET status, status_changed_at
        ↓
Notification Module: queue "status changed" email to submitter
        ↓
200 OK → Evaluator dashboard badge updates

-- Later: Evaluator records decision --
PATCH /api/admin/ideas/{id}/status { status: "accepted", comment: "..." }
        ↓
State machine validates (under_review → accepted ✓)
        ↓
SQLite: UPDATE ideas + INSERT into evaluations (transaction)
        ↓
Notification Module: queue "decision recorded" email
        ↓
200 OK → Status badge updated; submitter sees feedback
```

### Status Lifecycle (Server-Side State Machine)

```
submitted → under_review → accepted  (terminal)
                        → rejected   (terminal)

Invalid transitions (returns 422):
  submitted  → accepted   ✗
  submitted  → rejected   ✗
  accepted   → any        ✗  (terminal)
  rejected   → any        ✗  (terminal)
```

### RBAC Model

| Role | Submitter | Evaluator | Admin |
|------|-----------|-----------|-------|
| Submit idea | ✅ | ✅ | ✅ |
| View own ideas | ✅ | ✅ | ✅ |
| View all ideas | ❌ | ✅ | ✅ |
| Change idea status | ❌ | ✅ | ✅ |
| Manage users | ❌ | ❌ | ✅ |
| View admin metrics | ❌ | ❌ | ✅ |

RBAC is enforced **server-side on every FastAPI endpoint** via a middleware dependency. The React frontend uses role information from the JWT to render role-appropriate routes, but this is a UX convenience only — the backend is the authoritative enforcement point.

---

## 2. Tech Stack

### Frontend

| Concern | Technology | Rationale |
|---------|-----------|-----------|
| Framework | React 18 | Industry standard; strong shadcn/ui and Tailwind ecosystem; team familiarity |
| Build tool | Vite | Fast HMR in development; optimal bundle splitting for SPA |
| Language | TypeScript | Type safety catches interface mismatches between frontend and FastAPI response shapes early |
| Component library | shadcn/ui | Accessible, unstyled-first components with Tailwind CSS integration; avoids heavyweight dependencies |
| Styling | Tailwind CSS | Utility-first; no CSS naming collisions; consistent design tokens |
| Testing | Vitest + React Testing Library | Vitest is native to Vite; RTL enforces user-centric test patterns; target ≥ 70% coverage |
| Linting | ESLint + Prettier | Enforced at CI — zero errors before merge |

### Backend

| Concern | Technology | Rationale |
|---------|-----------|-----------|
| Framework | FastAPI | Async Python; automatic OpenAPI/Swagger docs (NFR-M3); Pydantic v2 validation built in |
| Language | Python 3.11+ | Required by FastAPI best practices; 3.11 performance improvements relevant to API throughput |
| Validation | Pydantic v2 | Declarative request/response schemas; eliminates manual validation boilerplate |
| Authentication | JWT (8-hour access token + refresh token rotation) | Stateless tokens support the stateless-backend NFR; refresh rotation reduces long-lived token risk |
| Password hashing | bcrypt (cost factor ≥ 12) | Industry standard; cost factor tunable upward without schema changes |
| Testing | pytest + pytest-cov | Standard Python test framework; target ≥ 80% backend coverage |
| Linting | Ruff | Replaces Flake8 + isort; significantly faster; zero errors required before merge |
| API docs | FastAPI auto-generated OpenAPI | Satisfies NFR-M3 with zero additional tooling |

### Database

| Concern | Technology | Rationale |
|---------|-----------|-----------|
| Phase 1 store | SQLite | Zero-ops for Phase 1 scale; no separate DB server to provision; daily backup via file copy |
| Migration path | PostgreSQL (Phase 3+) | SQLAlchemy ORM abstracts the dialect; switching requires only a connection string and migration replay |
| ORM | SQLAlchemy (Core or ORM) | Supports both SQLite and PostgreSQL; prevents raw SQL injection risk |

**Key tables (Phase 1):**

```
users           id, email, password_hash, role (submitter|admin), is_active, created_at
ideas           id, submitter_id→users, title, description, category, expected_impact,
                status, created_at, status_changed_at
attachments     id, idea_id→ideas, filename, mime_type, file_size, storage_path, uploaded_at
evaluations     id, idea_id→ideas (unique), evaluator_id→users, decision, comment, evaluated_at
notifications   id, user_id→users, type, payload_json, is_read, created_at
```

### Security Controls

| Control | Implementation |
|---------|---------------|
| Transport | TLS 1.2+ (terminated at reverse proxy or hosting layer) |
| Password storage | bcrypt cost factor ≥ 12 |
| Session management | JWT 8-hour access tokens; refresh token rotation on every use |
| RBAC | Server-side FastAPI dependency on every protected endpoint |
| File uploads | MIME-type allowlist (PDF, DOCX, PNG, JPG, XLSX); max 10 MB; server-side re-validation |
| SQL injection | SQLAlchemy parameterised queries only; no raw f-string SQL |
| XSS | React escapes output by default; evaluation comments sanitised server-side before storage |
| CSRF | Stateless JWT (Bearer header) eliminates cookie-based CSRF; no session cookies |
| OWASP Top 10 | Addressed by above controls; reviewed against NFR-S3 at each milestone |

---

## 3. Deployment

### Environments

| Environment | Purpose | Database | Notes |
|------------|---------|----------|-------|
| **Local dev** | Developer iteration | SQLite (local file) | Vite dev server + uvicorn; no TLS required |
| **Staging** | Pre-merge integration testing, UAT | SQLite (persistent volume) | Mirrors production config; runs CI test suite |
| **Production** | Live Phase 1 system | SQLite (persistent volume + daily backup) | TLS terminated; stateless backend enables horizontal scaling if needed |

### CI/CD Approach

**Principle:** All code passes automated checks before it can be merged to `main`. No manual quality gates are required after the CI pipeline runs green.

```
Developer pushes branch
        ↓
CI pipeline triggers (GitHub Actions or equivalent)
        ├── Backend: ruff check → pytest --cov (≥ 80% threshold)
        ├── Frontend: eslint → prettier --check → vitest --coverage (≥ 70% threshold)
        └── Build: vite build (frontend) + pip install + uvicorn startup smoke test
        ↓
All checks green → PR can be reviewed and merged
        ↓
Merge to main → deploy to staging (automated)
        ↓
Manual approval → deploy to production
```

**Key rules:**
- Zero lint errors (Ruff + ESLint) are required — CI fails otherwise.
- Coverage thresholds are enforced in CI — a PR that drops coverage below the threshold cannot merge.
- The backend is **stateless** — no in-memory session state — so any container replica can handle any request.

### Deployment Strategy

| Concern | Decision | Rationale |
|---------|---------|-----------|
| Backend packaging | Single uvicorn process behind a reverse proxy (nginx or equivalent) | Simple to deploy; proxy handles TLS termination and static file serving |
| Frontend delivery | Vite build artefact served as static files via the reverse proxy | No Node.js runtime needed in production; CDN-cacheable |
| File storage | Local disk / mounted volume (Phase 1) | Avoids cloud storage dependency for Phase 1; storage_path column in `attachments` table enables migration to S3/Blob in Phase 3 |
| Database backup | Daily SQLite file copy to a separate volume/backup location; 30-day retention | Satisfies NFR-R2; RTO 4 hours / RPO 24 hours (NFR-R3) |
| Scaling | Stateless backend allows horizontal scaling behind a load balancer if Phase 1 targets (500 users) are exceeded | No code change required; only infra change needed |

### Phase 1 Non-Functional Targets (Architecture Must Support)

| NFR | Target | Architecture Enabler |
|-----|--------|---------------------|
| API response time | ≤ 500 ms p95 at 100 concurrent users | SQLite indexes on `(status, created_at DESC)`, paginated list endpoints, stateless uvicorn |
| Page load (LCP) | ≤ 2.5 s | Vite code-splitting; static file CDN caching |
| File upload | ≤ 10 s on 10 Mbps | Streaming multipart upload; 10 MB file size cap |
| Availability | 99.5% uptime (business hours) | Reverse proxy + process supervisor (systemd/supervisor); health-check endpoint |
| Uptime / recovery | RTO 4 h / RPO 24 h | Daily SQLite backup; container restart policy |

---

## Key Architectural Decisions Log

The table below is a summary. For the full rationale, constraints, and consequences, read the corresponding ADR in `specs/adrs/`.

| ADR | Decision | Choice | Alternatives Considered | Reason Chosen |
|-----|----------|--------|------------------------|---------------|
| [ADR-001](../../specs/adrs/adr-001-modular-monolith-architecture.md) | Architecture pattern | Modular monolith | Microservices, BFF | Phase 1 scale does not justify distributed complexity; monolith modules are loosely coupled for future extraction |
| [ADR-002](../../specs/adrs/adr-002-sqlite-phase1-database.md) | Primary database | SQLite | PostgreSQL, MySQL | Zero-ops for Phase 1; SQLAlchemy ORM abstraction (no SQLite-specific DDL) enables PostgreSQL migration at Phase 4 |
| [ADR-003](../../specs/adrs/adr-003-stateless-jwt-authentication.md) | Auth mechanism | Stateless JWT (8 h access + 7 d rotating refresh) | Server-side sessions, OAuth2 | Supports stateless backend NFR; avoids session store dependency; refresh rotation limits long-lived token risk |
| [ADR-004](../../specs/adrs/adr-004-db-authoritative-rbac.md) | RBAC enforcement | DB-authoritative (role read from DB on every request) | Trust JWT role claim | Role changes and deactivations take effect immediately on next request; prevents 8-hour stale-role window |
| [ADR-005](../../specs/adrs/adr-005-local-disk-file-storage.md) | File storage | Local disk + `storage_path` abstraction | S3/Azure Blob | Zero infra dependency for Phase 1; `storage_path` relative-path column enables S3/Blob migration in Phase 3 without API change |
| — | Notification delivery | SMTP email + polling (Phase 1) | WebSocket push, server-sent events | SMTP reliable with no infrastructure overhead; polling adequate for Phase 1 notification volume |
| — | Frontend build | Vite | Create React App, Next.js | Vite significantly faster in dev; SSR not needed for Phase 1 (SPA sufficient) |

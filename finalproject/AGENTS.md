# AGENTS.md — InnovatEPAM Portal

Project conventions for AI assistants, agents, and contributors.
Follow these rules in every task unless explicitly overridden by the user.

---

## 1. Tech Stack

### Frontend
| Layer             | Technology                          |
|-------------------|-------------------------------------|
| Framework         | React 18 + Vite 5                   |
| Language          | TypeScript (strict mode)            |
| Styling           | Tailwind CSS 3                      |
| Component Library | shadcn/ui + Radix UI primitives     |
| Data Fetching     | TanStack Query v5                   |
| Forms             | React Hook Form + Zod               |
| HTTP Client       | Axios 1.7                           |
| Auth State        | Zustand store                       |
| Testing           | Vitest + @testing-library/react     |

### Backend
| Layer      | Technology                          |
|------------|-------------------------------------|
| Framework  | FastAPI 0.111                       |
| Language   | Python 3.11+                        |
| ORM        | SQLAlchemy 2.x (Mapped / mapped_column) |
| Migrations | Alembic 1.13                        |
| Validation | Pydantic v2                         |
| Auth       | python-jose (HS256 JWT) + passlib/bcrypt |
| Testing    | pytest + httpx (async client)       |

### Data & Storage
| Layer         | Technology                      |
|---------------|---------------------------------|
| Database      | SQLite (file: `backend/app.db`) |
| File Uploads  | Local disk (`backend/uploads/`) |

### Tooling
- **Frontend package manager:** `npm`
- **Backend package manager:** `pip` (venv at `backend/.venv`)
- **Linting:** ESLint + Prettier (frontend), Ruff (backend)
- **Build:** Vite (frontend), uvicorn (backend dev server)

---

## 2. Project Layout

```
finalproject/
├── backend/                        # FastAPI application
│   ├── app/
│   │   ├── main.py                 # App factory, CORS, router registration
│   │   ├── config.py               # Settings (SECRET_KEY, UPLOAD_DIR, etc.)
│   │   ├── database.py             # SQLAlchemy engine + SessionLocal
│   │   ├── deps.py                 # get_db, get_current_user, require_role()
│   │   ├── models/                 # SQLAlchemy ORM models
│   │   ├── schemas/                # Pydantic v2 request/response schemas
│   │   ├── routers/                # FastAPI routers (auth, ideas, files, evaluations, users, admin)
│   │   └── services/               # Business logic (auth_service, idea_service, file_service)
│   ├── alembic/                    # Migration scripts
│   ├── tests/
│   │   └── integration/            # pytest integration tests (httpx AsyncClient)
│   ├── uploads/                    # Uploaded files stored on disk
│   ├── app.db                      # SQLite database file
│   ├── requirements.txt
│   └── pyproject.toml
│
├── frontend/                       # React + Vite SPA
│   ├── src/
│   │   ├── api/                    # Axios API layer (auth.ts, ideas.ts, files.ts, users.ts)
│   │   ├── components/
│   │   │   ├── attachments/        # FileDropZone
│   │   │   ├── ideas/              # IdeaCard, etc.
│   │   │   ├── layout/             # Navbar, ProtectedRoute
│   │   │   ├── shared/             # Reusable UI pieces
│   │   │   └── ui/                 # shadcn/ui wrappers (alert-dialog, button, etc.)
│   │   ├── hooks/                  # Custom React hooks
│   │   ├── pages/
│   │   │   ├── auth/               # Login, Register
│   │   │   ├── submitter/          # Dashboard, IdeaForm, DraftEdit
│   │   │   ├── evaluator/          # EvaluatorDashboard, IdeaDetail
│   │   │   └── admin/              # AdminDashboard, UserManagement
│   │   ├── stores/                 # Zustand stores (authStore)
│   │   ├── types/                  # Shared TypeScript interfaces
│   │   ├── App.tsx                 # Route definitions
│   │   └── main.tsx
│   └── src/test/                   # Vitest test files
│
└── specs/                          # All specification artifacts (see §6)
```

---

## 3. Dev Commands

### Backend
```bash
cd backend

# Activate venv (Windows PowerShell)
.\.venv\Scripts\Activate.ps1

# Start dev server
uvicorn app.main:app --reload --port 8000

# Run all tests
.\.venv\Scripts\python.exe -m pytest tests/ -q

# Run tests with coverage
.\.venv\Scripts\python.exe -m pytest tests/ --cov=app --cov-report=term-missing

# Run linter
.\.venv\Scripts\python.exe -m ruff check app/

# Create a new migration
.\.venv\Scripts\python.exe -m alembic revision --autogenerate -m "<description>"

# Apply migrations
.\.venv\Scripts\python.exe -m alembic upgrade head
```

### Frontend
```bash
cd frontend

# Start dev server (http://localhost:5173)
npm run dev

# Build for production
npm run build

# Run tests
npm run test

# Run linter
npm run lint
```

---

## 4. Architecture & Key Constraints

### Authentication
- JWT access tokens contain **only** `{sub: user_id, exp}` — **no role claim**.
- `get_current_user` in `deps.py` fetches the user row from DB on every request.
- `require_role("submitter")` raises `403` if `current_user.role` is not in the allowed set.
- Default role at registration: `"submitter"`. Roles: `submitter` | `admin` | `evaluator`.
- A user logged in as `admin` **cannot** access endpoints protected by `require_role("submitter")` — they must log in with a submitter account.

### RBAC rules (ADR-004)
| Endpoint group        | Allowed roles              |
|-----------------------|----------------------------|
| `POST /ideas`         | submitter                  |
| `GET /ideas/mine`     | submitter                  |
| `PATCH /ideas/{id}`   | submitter (own ideas only) |
| `DELETE /ideas/{id}`  | submitter (own ideas only) |
| `GET /ideas` (queue)  | evaluator, admin           |
| `POST /evaluations`   | evaluator, admin           |
| `GET /admin/*`        | admin                      |
| `GET /users`          | admin                      |
| `PATCH /users/{id}`   | admin                      |

### Draft rules
- A draft has `status = "draft"`.
- Drafts require only `title` + `category`; `description` and `expected_impact` may be empty strings.
- Drafts are **never** returned by the evaluator/admin idea queue (`GET /ideas`).
- `PATCH /ideas/{id}` with `intent = "submit"` promotes a draft to `"submitted"`.
- Only the owning submitter may edit or delete their own draft.

### File storage (ADR-005)
- Files are stored at `backend/uploads/<uuid>_<original_filename>`.
- Maximum **5 attachments per idea**; max **10 MB per file**.
- Allowed MIME types: `image/png`, `image/jpeg`, `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`.
- When an idea is deleted, all its attachments are deleted from disk and from the `attachments` table.
- On PATCH: `update_idea()` is called **before** `delete_attachments()` — if save fails, no files are deleted.

### SQLAlchemy models
- Always use SQLAlchemy 2.x style: `Mapped[T]` and `mapped_column()`.
- Never use the legacy `Column()` style.
- Add `updated_at: Mapped[datetime | None]` to any model that needs last-modified tracking.

### Pydantic schemas
- Use Pydantic v2 field syntax: `model_config = ConfigDict(from_attributes=True)`.
- Response schemas must derive from `BaseModel` — never expose ORM objects directly.
- Use `model_validate(orm_obj)` (v2) not `from_orm()` (v1).

---

## 5. Coding Conventions

### Backend
- One router file per resource in `app/routers/`. Register all routers in `app/main.py`.
- Business logic lives in `app/services/`, never inline in routers.
- Use `Depends(get_db)` and `Depends(require_role(...))` for DI — never import `SessionLocal` directly in a router.
- HTTP status codes: `201` for creates, `204` for deletes, `200` for reads/updates.
- Raise `HTTPException` with appropriate status codes from routers; let services raise `ValueError` or return `None`.
- Test files go in `tests/integration/`. Use `pytest` fixtures for DB setup/teardown.
- Test coverage gate: **≥ 80%**.

### Frontend
- One file per page in `src/pages/<role>/`. Pages are kebab-case or PascalCase.
- API functions live in `src/api/`. Never call `axios` directly from a component.
- Use TanStack Query for all server state. Cache keys follow `['resource', id?]` convention (e.g. `['my-ideas']`, `['idea', id]`).
- Use `useForm` + Zod `zodResolver` for all forms. Do **not** put `File` objects in Zod schemas — handle file inputs with separate `useState`.
- `ProtectedRoute` in `src/components/layout/` handles role-based rendering. Use it for every authenticated route.
- shadcn/ui components live in `src/components/ui/`. Follow the shadcn pattern (Radix primitive + Tailwind className merging via `cn()`).
- TanStack Query v5 uses `useMutation({ mutationFn, onSuccess, onError })` — `onSuccess` calls `queryClient.invalidateQueries({ queryKey: [...] })`.

### Routing table (`App.tsx`)
| Path                              | Component         | Role guard    |
|-----------------------------------|-------------------|---------------|
| `/`                               | redirect          | —             |
| `/login`                          | Login             | public        |
| `/register`                       | Register          | public        |
| `/submitter`                      | Dashboard         | submitter     |
| `/submitter/ideas/new`            | IdeaForm          | submitter     |
| `/submitter/ideas/:id`            | IdeaDetail        | submitter     |
| `/submitter/drafts/:id/edit`      | DraftEdit         | submitter     |
| `/evaluator`                      | EvaluatorDashboard| evaluator     |
| `/evaluator/ideas/:id`            | IdeaDetail        | evaluator     |
| `/admin`                          | AdminDashboard    | admin         |
| `/admin/users`                    | UserManagement    | admin         |

---

## 6. Specification Structure

All specification artifacts live under `specs/`. Never place spec files outside this directory.

```
specs/
├── adrs/          # Architecture Decision Records — one file per decision
├── prds/          # Product Requirements Documents — one file per product area
├── epics/         # Epic files — one file per large feature, linked to a PRD
├── stories/       # User story files — one file per story, linked to an epic
└── templates/     # Reusable blank templates (do not fill in directly)
    ├── adr-template.md
    ├── prd-template.md
    ├── epic-template.md
    └── story-template.md
```

### Template Usage
- Always copy a template from `specs/templates/` before filling it in.
- Never edit the template files themselves unless updating the template.

---

## 7. Naming Conventions

### ADRs
```
specs/adrs/adr-###-<short-title>.md
```
- `###` is a zero-padded three-digit number starting at `001`.
- `<short-title>` is a kebab-case summary of the decision.
- Examples: `adr-001-modular-monolith-architecture.md`, `adr-002-sqlite-phase1-database.md`

### PRDs
```
specs/prds/prd-<area>.md
```
- `<area>` is a short kebab-case descriptor of the product area.
- Examples: `prd-user-auth.md`, `prd-dashboard.md`

### Epics
```
specs/epics/EPIC-###-<short-title>.md
```
- `###` is a zero-padded three-digit number starting at `001`.
- Examples: `EPIC-001-user-authentication.md`, `EPIC-002-dashboard-widgets.md`

### User Stories
```
specs/stories/US-###-<short-title>.md
```
- `###` is a zero-padded three-digit number, unique across all stories.
- Examples: `US-001-login-with-email.md`, `US-002-reset-password.md`

### General Rules
- All filenames are **lowercase kebab-case**.
- No spaces or underscores in filenames.
- IDs are sequential and never reused, even if a file is deleted.

---

## 8. ID Sequencing & Cross-References

- ADRs: `001`, `002`, … — check `specs/adrs/` for the next available number.
- PRDs: no numeric IDs — named by area only.
- Epics: `EPIC-001`, `EPIC-002`, … — check `specs/epics/`.
- Stories: `US-001`, `US-002`, … — check `specs/stories/`.

Cross-reference rules:
- Each ADR must have a `Status` field: `Proposed` | `Accepted` | `Superseded` | `Deprecated` | `Rejected`.
- Each Epic must reference its parent PRD (`PRD Reference` field).
- Each Story must reference its parent Epic (`Epic` field).
- Use relative paths when linking between spec files.
- Do not delete spec files — set `Status: Done` or `Status: Deprecated` instead.

---

## 9. Agent Behaviour Rules

- **Read before writing.** Read the relevant template and sibling files before creating any spec or source file.
- **Check ADRs first.** Before proposing any approach touching database, auth, file storage, RBAC, or architecture pattern, read the relevant ADR in `specs/adrs/`.
- **Infer the next ID.** List files in the target directory to find the next sequence number before creating an ADR, Epic, or Story.
- **Preserve placeholders.** Replace all `[PLACEHOLDER]` tokens when generating a spec. Never save a file with unfilled placeholders.
- **Do not modify templates.** `specs/templates/` files are read-only.
- **Confirm destructive actions.** Deleting files, dropping DB tables, hard-resetting git, or overwriting existing spec files requires explicit user confirmation.
- **Stay in scope.** Do not add features, refactor unrelated code, or create extra files beyond what was asked.
- **ADR status management.** When a decision is superseded, update `Status` and `Superseded by` in the old ADR; set `Supersedes` in the new one.
- **No orphaned files.** New backend models need a migration; new frontend pages need a route in `App.tsx` and a `ProtectedRoute` wrapper.
- **Test coverage.** Backend changes require corresponding pytest integration tests. Frontend page changes require Vitest tests in `src/test/`.

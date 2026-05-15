# Coding Standards — InnovatEPAM Portal

**Purpose:** Authoritative reference for how code must be written in this project. AI assistants and contributors must follow these rules when generating or reviewing any source code. Read this before writing any Python, TypeScript, or test code.

**Last updated:** 2026-05-15  
**Applies to:** All Phase 1 source code (backend Python, frontend TypeScript/TSX, tests, migrations)

---

## 1. Naming Conventions

### Summary Table

| Entity | Convention | Example |
|--------|-----------|---------|
| Python source files | `snake_case.py` | `idea_router.py`, `auth_service.py` |
| Python test files | `test_<module>.py` | `test_idea_router.py` |
| TypeScript/TSX component files | `PascalCase.tsx` | `EvaluatorDashboard.tsx`, `IdeaDetailPage.tsx` |
| TypeScript non-component files | `camelCase.ts` or `kebab-case.ts` | `useIdeaList.ts`, `api-client.ts` |
| TypeScript test files | `<Component>.test.tsx` or `<module>.test.ts` | `EvaluatorDashboard.test.tsx` |
| Python classes | `PascalCase` | `IdeaService`, `UserRepository` |
| TypeScript classes / React components | `PascalCase` | `ProtectedRoute`, `OverdueBadge` |
| Python functions and variables | `snake_case` | `get_idea_by_id`, `current_user` |
| TypeScript functions and variables | `camelCase` | `fetchIdeas`, `currentUser` |
| React hooks | `use` + `PascalCase` | `useIdeaList`, `useAuthToken` |
| Constants (both languages) | `UPPER_SNAKE_CASE` | `MAX_FILE_SIZE_MB`, `JWT_EXPIRY_SECONDS` |
| Pydantic models (request/response) | `PascalCase` + suffix | `IdeaCreateRequest`, `IdeaResponse`, `TokenResponse` |
| SQLAlchemy table names | `plural_snake_case` | `ideas`, `attachments`, `evaluations` |
| SQLAlchemy column names | `snake_case` | `submitter_id`, `status_changed_at` |
| API route URL segments | `kebab-case` | `/api/admin/ideas`, `/api/auth/refresh-token` |
| Spec files | `kebab-case` (per `agents.md`) | `US-011-browse-filter-evaluator-dashboard.md` |

### Rules

- **Never** use abbreviations that are not universally understood (`usr`, `msg`, `tmp`). Prefer `user`, `message`, `temporary`.
- Boolean variables and functions must use `is_`, `has_`, or `can_` prefix: `is_active`, `has_attachments`, `can_evaluate`.
- Event handler props in React use `on` prefix: `onStatusChange`, `onSubmit`.
- TypeScript interface names must NOT be prefixed with `I` — use `IdeaItem`, not `IIdeaItem`.

---

## 2. File Structure

### Backend (`backend/`)

```
backend/
├── app/
│   ├── main.py              # FastAPI app factory; registers routers and middleware
│   ├── config.py            # Settings loaded from environment variables (pydantic-settings)
│   ├── database.py          # SQLAlchemy engine, session factory, Base
│   ├── dependencies.py      # Shared FastAPI dependencies (get_db, get_current_user, require_role)
│   ├── models/              # SQLAlchemy ORM models — one file per domain entity
│   │   ├── user.py
│   │   ├── idea.py
│   │   ├── attachment.py
│   │   ├── evaluation.py
│   │   └── notification.py
│   ├── schemas/             # Pydantic v2 request/response models — one file per domain
│   │   ├── auth.py
│   │   ├── idea.py
│   │   ├── evaluation.py
│   │   ├── user.py
│   │   └── notification.py
│   ├── routers/             # FastAPI APIRouter instances — one file per module
│   │   ├── auth.py
│   │   ├── ideas.py
│   │   ├── evaluations.py
│   │   ├── users.py
│   │   ├── files.py
│   │   └── notifications.py
│   ├── services/            # Business logic — one file per domain; no DB calls directly
│   │   ├── auth_service.py
│   │   ├── idea_service.py
│   │   ├── evaluation_service.py
│   │   ├── user_service.py
│   │   ├── file_service.py
│   │   └── notification_service.py
│   └── utils/
│       ├── security.py      # bcrypt, JWT encode/decode helpers
│       ├── business_days.py # Business day calculation utility (used by US-015)
│       └── file_validation.py  # MIME-type validation helpers
├── migrations/              # Alembic migration scripts
│   ├── env.py
│   └── versions/
├── tests/
│   ├── conftest.py          # Shared fixtures (test DB, test client, auth tokens)
│   ├── test_auth.py
│   ├── test_ideas.py
│   ├── test_evaluations.py
│   ├── test_users.py
│   ├── test_files.py
│   └── test_notifications.py
├── pyproject.toml           # Ruff config, pytest config, dependencies
└── requirements.txt
```

### Frontend (`frontend/`)

```
frontend/
├── src/
│   ├── main.tsx             # React app entry point
│   ├── App.tsx              # Root component; router setup
│   ├── routes/              # Route definitions and ProtectedRoute wrappers
│   ├── pages/               # One file per route/page (PascalCase.tsx)
│   │   ├── RegisterPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── SubmitterDashboard.tsx
│   │   ├── EvaluatorDashboard.tsx
│   │   ├── IdeaSubmissionPage.tsx
│   │   ├── IdeaDetailPage.tsx          # Submitter view
│   │   ├── EvaluatorIdeaDetailPage.tsx # Evaluator view (includes action panel)
│   │   └── AdminDashboard.tsx
│   ├── components/          # Reusable UI components (PascalCase.tsx)
│   │   ├── ui/              # shadcn/ui generated components (do not edit manually)
│   │   ├── ProtectedRoute.tsx
│   │   ├── IdeaCard.tsx
│   │   ├── StatusBadge.tsx
│   │   ├── OverdueBadge.tsx
│   │   └── EvaluationDecisionForm.tsx
│   ├── hooks/               # Custom React hooks (useXxx.ts)
│   │   ├── useAuth.ts
│   │   ├── useIdeaList.ts
│   │   └── useNotifications.ts
│   ├── api/                 # API client functions — one file per backend module
│   │   ├── auth.ts
│   │   ├── ideas.ts
│   │   ├── evaluations.ts
│   │   ├── users.ts
│   │   └── notifications.ts
│   ├── types/               # Shared TypeScript interfaces and enums
│   │   └── index.ts
│   └── utils/               # Pure utility functions
│       ├── formatDate.ts
│       └── statusHelpers.ts
├── tests/                   # Vitest + RTL test files mirroring src/
│   ├── pages/
│   └── components/
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

**Rule:** Pages live in `pages/`, reusable components in `components/`, API call wrappers in `api/`. Do not put fetch calls directly in page components — they belong in `api/` or a custom hook.

---

## 3. Code Organization

### Maximum Function / Method Length

- **Python:** 40 lines maximum per function/method. If a function exceeds this, extract a helper.
- **TypeScript/TSX:** 50 lines maximum per function or component render body.
- **Rationale:** Functions longer than these thresholds typically handle more than one responsibility — split them.

### Class / Module Boundaries

- **One SQLAlchemy model per file** in `models/`. Do not put multiple ORM models in a single file.
- **One Pydantic schema domain per file** in `schemas/` (multiple related schemas per file is acceptable: `IdeaCreateRequest` + `IdeaResponse` in `schemas/idea.py`).
- **One FastAPI router per file** in `routers/`. Do not define routes directly in `main.py`.
- **One React component per file** in `pages/` and `components/`. Small sub-components used only within a single parent may be defined in the same file, but must be exported if used in tests.

### DRY Principle

Extract shared logic when:
- The same logic appears in **2 or more** routers, services, or components.
- The logic is independently testable (e.g., business day calculation, MIME-type check).

Do **not** extract logic prematurely for a single use case — only refactor when the second usage arrives.

**Shared backend logic locations:**
- `app/dependencies.py` — FastAPI dependencies used across multiple routers (auth, RBAC)
- `app/utils/` — stateless helper functions with no FastAPI or DB imports

**Shared frontend logic locations:**
- `src/hooks/` — shared state or API fetching logic used by ≥ 2 components
- `src/utils/` — pure functions (no React imports)
- `src/types/index.ts` — interfaces shared across pages and components

---

## 4. Comments

### Python Docstrings

Required for:
- All **public service functions** (functions called from routers): use Google-style docstrings.
- All **Pydantic models**: add a one-line class docstring describing the model's purpose.
- All **utility functions** in `app/utils/`.

Not required for:
- Private helpers (prefixed with `_`).
- FastAPI route functions — the docstring becomes the OpenAPI description automatically; keep it to one sentence describing the endpoint behaviour.

```python
# Required — service function
def mark_idea_under_review(idea_id: str, evaluator_id: str, db: Session) -> Idea:
    """Transition an idea from 'submitted' to 'under_review' and record the timestamp.

    Args:
        idea_id: UUID of the idea to update.
        evaluator_id: UUID of the evaluator performing the action.
        db: Active SQLAlchemy session.

    Returns:
        The updated Idea ORM object.

    Raises:
        InvalidStatusTransitionError: If the idea is not in 'submitted' status.
        IdeaNotFoundError: If no idea with the given ID exists.
    """
```

### TypeScript / TSX Comments

- Component files: no JSDoc required; use a single-line comment above non-obvious logic.
- Custom hooks: one-line comment above each hook describing what it manages.
- Do **not** comment obvious code (`// increment counter`, `// return user`).

### Inline Comments

Use inline comments only to explain **why**, never **what**. The code must be readable enough that "what" is self-evident.

```python
# Business days only — weekends are excluded from the SLA (NFR-P1 turnaround metric)
age = calculate_business_days(idea.created_at, datetime.utcnow())
```

### TODOs

Format: `# TODO(<github-username>): <description> — <ticket or US reference>`

```python
# TODO(m.yilmaz): Replace polling with WebSocket push — US-010 Phase 2
```

Never commit a TODO without a username and a reference. TODOs without references will be flagged in code review.

---

## 5. Testing Requirements

### Test Types and Scope

| Type | Tool | Scope | Required |
|------|------|-------|----------|
| Unit tests | pytest / Vitest | Individual functions, services, utilities, hooks | Yes |
| Integration tests | pytest (TestClient) | FastAPI endpoints with a real test DB (in-memory SQLite) | Yes |
| Component tests | Vitest + RTL | React components rendered in isolation with mocked API | Yes |
| E2E tests | Deferred to Phase 2 | Full browser flow | No (Phase 1) |

### Coverage Targets

| Layer | Minimum Coverage | CI Enforcement |
|-------|-----------------|---------------|
| Backend (pytest-cov) | **≥ 80%** | CI fails if below threshold |
| Frontend (Vitest) | **≥ 70%** | CI fails if below threshold |

Coverage is measured on application code only — exclude `migrations/`, `conftest.py`, and auto-generated files.

### Test File Naming and Location

**Backend:**
- Location: `backend/tests/test_<module>.py`
- Each router module has a corresponding test file: `routers/ideas.py` → `tests/test_ideas.py`
- Utility functions tested in dedicated files: `utils/business_days.py` → `tests/test_business_days.py`

**Frontend:**
- Location: `frontend/tests/<subdirectory>/<ComponentName>.test.tsx`
- Mirror the `src/` folder structure: `src/components/StatusBadge.tsx` → `tests/components/StatusBadge.test.tsx`
- Hooks tested with `renderHook` from RTL: `src/hooks/useIdeaList.ts` → `tests/hooks/useIdeaList.test.ts`

### Test Organization Principles

- **Arrange / Act / Assert** structure for all test functions.
- Each test function tests **one behaviour**. Do not combine multiple assertions about different behaviours in a single test.
- Test file must have a fixture or `beforeEach` setup — do not repeat setup code across individual tests.
- Happy path + at least one unhappy path required for every endpoint and service function.

**Backend fixtures (conftest.py):**
```python
# Provide: test_db (in-memory SQLite), client (FastAPI TestClient),
#          submitter_token, evaluator_token, admin_token
```

**Frontend mocking:**
- Mock all `fetch` / API module calls using `vi.mock('../../api/ideas')`.
- Do not make real HTTP requests in component tests.

---

## 6. Error Handling

### API Error Response Format

All FastAPI error responses must use this standard shape:

```json
{
  "detail": "Human-readable error message describing what went wrong."
}
```

This is FastAPI's default `HTTPException` format. Do not invent custom error envelopes — stay consistent with this shape.

For validation errors (Pydantic), FastAPI returns `422 Unprocessable Entity` with a `detail` array — this is acceptable and does not need to be overridden.

### HTTP Status Code Conventions

| Situation | Status Code |
|-----------|------------|
| Resource not found | 404 |
| Unauthenticated (no/invalid JWT) | 401 |
| Insufficient role | 403 |
| Invalid input / missing required field | 422 |
| Invalid state transition | 422 |
| Successful creation | 201 |
| Successful update | 200 |
| Successful deletion / deactivation | 200 (return updated resource) |

### Custom Exception Types

Define custom exceptions in `app/utils/exceptions.py`:

```python
class IdeaNotFoundError(Exception): ...
class InvalidStatusTransitionError(Exception): ...
class FileTooLargeError(Exception): ...
class DisallowedMIMETypeError(Exception): ...
class InsufficientRoleError(Exception): ...
```

Raise these in service functions. Catch and convert to `HTTPException` in routers — do not raise `HTTPException` directly from service functions (keeps services testable without FastAPI).

### Logging Requirements

| Event | Log Level | What to log |
|-------|-----------|-------------|
| Application startup | INFO | App version, environment, DB path |
| Successful status transition | INFO | `idea_id`, `from_status`, `to_status`, `evaluator_id` |
| Failed status transition (invalid) | WARNING | `idea_id`, `attempted_transition`, `reason` |
| Authentication failure (bad password / expired JWT) | WARNING | `email` (no passwords), `reason` |
| File rejected (MIME or size) | WARNING | `filename`, `mime_type`, `size`, `reason` |
| Unhandled exception | ERROR | Full traceback |

- Use Python's `logging` module with structured output (prefer `structlog` or JSON formatter in staging/production).
- **Never log passwords, JWT secrets, or raw tokens.**
- Log at the **service layer**, not the router layer, so log messages are captured even in tests.

### Frontend Error Handling

- All API calls must handle network errors and non-2xx responses — display a user-facing toast or inline error message.
- Use a centralised `api-client.ts` with a response interceptor to handle 401 (redirect to login) and 403 (show "Access denied") globally.
- Do not let unhandled Promise rejections propagate silently — always `.catch()` or `try/catch` in async handlers.

---

## 7. Quality Criteria

### Definition of Done (per User Story)

A story is done when **all** of the following are true:

- [ ] All acceptance criteria in the story file pass
- [ ] New code has no Ruff errors (`ruff check .` exits 0)
- [ ] New code has no ESLint errors (`eslint . --max-warnings 0` exits 0)
- [ ] Prettier formatting applied (`prettier --check .` exits 0)
- [ ] Backend coverage is still ≥ 80% after the change (`pytest --cov` check)
- [ ] Frontend coverage is still ≥ 70% after the change (Vitest coverage check)
- [ ] Happy path + at least one unhappy path tested for every new endpoint
- [ ] No `[PLACEHOLDER]` tokens remain in any committed spec file
- [ ] Feature is deployed and smoke-tested on staging
- [ ] PR reviewed and approved by at least one peer

### Code Review Checklist

Reviewers must verify:

**Correctness**
- [ ] Business logic matches the acceptance criteria in the story file
- [ ] RBAC guard applied to every new protected endpoint
- [ ] Invalid inputs are validated server-side (not only client-side)
- [ ] State machine transitions enforced for any status changes

**Security**
- [ ] No raw f-string SQL queries — only SQLAlchemy parameterised queries
- [ ] File uploads validated for MIME type and size server-side
- [ ] Evaluation comments and user inputs are sanitised / HTML-escaped before storage and rendering
- [ ] No secrets or tokens logged or included in error messages

**Code Quality**
- [ ] No function exceeds the length limit (Python: 40 lines, TS: 50 lines)
- [ ] No duplicated logic that should be extracted to a shared utility
- [ ] TODOs have a username and story reference
- [ ] Test coverage does not drop

**Spec Alignment**
- [ ] Endpoint path and HTTP method match the story's Technical Notes
- [ ] Response shape matches the Pydantic schema and the story's documented response
- [ ] DB indexes added for any new query filter patterns

### Performance Expectations

| Metric | Target | How to Verify |
|--------|--------|---------------|
| API response time | ≤ 500 ms p95 at 100 concurrent users | Load test with `locust` or `k6` before each milestone |
| Page LCP | ≤ 2.5 s | Lighthouse audit on staging |
| File upload | ≤ 10 s on 10 Mbps | Manual test with a 10 MB file on staging |
| DB query time | ≤ 50 ms for paginated list queries | SQLAlchemy echo log in development; add index if exceeded |

If a PR introduces a query on a column not covered by an index, the reviewer must request the index before approving.

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

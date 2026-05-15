---
name: backend
description: 'InnovatEPAM Portal backend knowledge. Use for: writing FastAPI endpoints, SQLAlchemy models, Pydantic v2 schemas, Alembic migrations, pytest integration tests, idea/draft service logic, file attachment handling, JWT auth, RBAC with require_role(). Covers project layout, naming conventions, draft rules, file storage limits, and common commands. DO NOT USE FOR: frontend React/TypeScript work (use frontend skill instead).'
argument-hint: 'Describe the backend task (e.g. "add PATCH endpoint", "write migration", "add pytest test")'
---

# Backend Skill — InnovatEPAM Portal

## When to Use
- Adding or modifying a FastAPI endpoint
- Creating or updating SQLAlchemy models
- Writing Pydantic v2 request/response schemas
- Generating or editing Alembic migrations
- Writing pytest integration tests
- Implementing service logic (idea, draft, file, auth)
- Debugging backend errors or coverage gaps

---

## Procedure: Add a New Endpoint

1. **Read** the relevant router file in `backend/app/routers/` to understand existing patterns.
2. **Add schema** in `backend/app/schemas/` if a new request/response shape is needed (Pydantic v2 `BaseModel`).
3. **Add service function** in `backend/app/services/` for all domain logic and DB mutations.
4. **Add the route** in the router using `@router.<method>("<path>", response_model=..., status_code=...)`.
5. **Guard with RBAC**: use `Depends(require_role("submitter"))` or `Depends(require_role("admin"))`.
6. **Raise HTTP errors** in the router: `404` not found, `403` forbidden, `409` conflict, `422` validation.
7. **Write integration tests** in `backend/tests/integration/` using the `client`, `submitter_token`, and `admin_token` fixtures from `conftest.py`.
8. **Run tests**: `.\.venv\Scripts\python.exe -m pytest tests/ --tb=short`

---

## Procedure: Add a Model Column + Migration

1. Add the column to the model class in `backend/app/models/<model>.py` using `Mapped[T]` + `mapped_column()`.
2. Update any affected Pydantic schemas in `backend/app/schemas/`.
3. Update service functions that construct or return the model.
4. Generate migration: `.\.venv\Scripts\python.exe -m alembic revision --autogenerate -m "<description>"`
5. Review the generated file in `backend/alembic/versions/` — confirm `upgrade` and `downgrade` are correct.
6. Apply: `.\.venv\Scripts\python.exe -m alembic upgrade head`

---

## Procedure: Write an Integration Test

1. Use the `client` (FastAPI `TestClient`) and token fixtures from `conftest.py` — do **not** create new fixtures unless necessary.
2. Group tests in a `class Test<Feature>` inside the appropriate `test_<area>_routes.py` file.
3. Use helper functions at the top of the file (e.g. `_create_draft(client, token)`) to avoid repetition.
4. Test both the **happy path** and all **error paths** (404, 403, 409, 422).
5. Assert the response `status_code` first, then inspect `resp.json()` fields.
6. Run: `.\.venv\Scripts\python.exe -m pytest tests/ -v --tb=short`

---

## Rules & Constraints

- **Routers** handle: HTTP errors, role guards, request parsing only.
- **Services** handle: domain validation, DB mutations, file I/O.
- Draft ideas (`status="draft"`) must **always** be excluded from admin/evaluator queues — hardcode `.where(Idea.status != "draft")`.
- On PATCH: call `update_idea()` **before** `delete_attachments()` — never delete files if save validation fails.
- File attachments: max **5** per idea, max **10 MB** each, accepted types: PNG, JPG, PDF, DOCX.
- Use `Mapped[T]` + `mapped_column()` for all new model columns (SQLAlchemy 2.x style).
- All models inherit from `Base` in `app/database.py`.

---

## Commands

```powershell
.\.venv\Scripts\python.exe -m pytest tests/                              # run tests
.\.venv\Scripts\python.exe -m pytest tests/ --cov=app --cov-report=term-missing  # coverage (gate ≥80%)
.\.venv\Scripts\python.exe -m ruff check app/                           # lint
.\.venv\Scripts\python.exe -m alembic upgrade head                      # apply migrations
uvicorn app.main:app --reload --port 8000                               # dev server
```

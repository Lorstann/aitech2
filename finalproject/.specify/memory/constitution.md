<!--
SYNC IMPACT REPORT
==================
Version change: (none) → 1.0.0
Added sections: Core Principles (I–V), Technology Stack, Domain Rules & Quality Gates, Governance
Removed sections: all placeholder tokens — none retained
Templates updated:
  ✅ .specify/memory/constitution.md — this file
  ✅ .specify/templates/plan-template.md — Constitution Check gates updated
  ⚠ .specify/templates/spec-template.md — no structural change required
  ⚠ .specify/templates/tasks-template.md — no structural change required
Deferred TODOs: none
-->

# InnovatEPAM Portal Constitution

## Core Principles

### I. Spec-Driven Development (NON-NEGOTIABLE)

No line of source code, no schema change, and no API endpoint may be created without a
traceable User Story in `specs/stories/`. Every implementation task MUST reference its
parent `US-###` identifier in the branch name (`feat/US-###-<title>`), commit message
(`feat(US-###): <title>`), and PR description. Work that cannot be traced to a story is
rejected at code review regardless of quality.

Rationale: The primary learning objective of this project is Specification-Driven Development.
Untraceable code defeats that objective and makes the delivery audit trail meaningless.

### II. Modular Monolith — Single Deployable Artefact

Phase 1 is a single FastAPI process (all 6 domain modules: auth, ideas, evaluations, files,
notifications, users) paired with a single React SPA built by Vite. No microservices, service
mesh, message broker, or inter-process API calls are permitted in Phase 1.

Each domain module MUST be internally self-contained:
- `app/routers/<domain>.py`, `app/services/<domain>_service.py`, `app/schemas/<domain>.py`,
  `app/models/<domain>.py` — one file per concern per domain.
- No module's service layer may import from another module's service layer directly.
  Cross-domain data resolved at the router layer or via explicit service-call interfaces.
- `app/main.py` assembles routers only — zero business logic permitted there.

Rationale: Phase 1 load (≤ 500 users, ≤ 1 000 submissions) does not justify distributed-system
overhead. Loose internal coupling enables extraction of specific domains in later phases without
a full rewrite.

### III. DB-Authoritative Security & Stateless Backend

**Authentication:** Stateless JWT only — 8-hour access tokens (HS256, `JWT_SECRET_KEY` env var,
minimum 32 bytes); 7-day rotating refresh tokens stored hashed (SHA-256) in a `refresh_tokens`
table. The `role` field MUST NOT appear in the JWT payload — ever. Any PR that adds `role` to
the token payload MUST be rejected in code review.

**RBAC:** On every authenticated request, `get_current_user` reads `role` and `is_active`
directly from `users` table using the `sub` claim. Role changes and deactivations take effect
on the user's next API call — no re-login, no cache invalidation required.

**General security:**
- bcrypt cost factor ≥ 12 for all password hashing.
- TLS 1.2+ terminated at the reverse proxy.
- SQLAlchemy parameterised queries only — no raw f-string SQL anywhere in application code.
- File MIME types validated server-side via magic bytes — the client-supplied `Content-Type`
  header is never trusted.
- All secrets (JWT_SECRET_KEY, DATABASE_URL, FILE_STORAGE_PATH) via environment variables only.
  No secret may appear in source code, log output, or error messages.
- OWASP Top 10 compliance verified at each milestone.

Rationale: Stateless backend satisfies NFR-SC2 (horizontal scaling). DB-authoritative role
enforcement satisfies UC-04 (immediate role propagation) and US-018 (immediate deactivation).

### IV. Test & Lint Gates (NON-NEGOTIABLE)

CI blocks merge on any violation of:
- **Zero lint errors:** Ruff (backend) and ESLint + Prettier (frontend). Warnings are not
  acceptable as a steady state — fix them before pushing.
- **Coverage thresholds:** ≥ 80% line coverage (backend, `pytest --cov`);
  ≥ 70% line coverage (frontend, `vitest --coverage`). A PR that drops coverage below
  threshold cannot merge regardless of other factors.
- **All ACs pass:** Every acceptance criterion in the parent User Story must have a
  corresponding automated test covering the happy path and every explicitly stated unhappy path.

Tests are written alongside implementation — not after the PR is opened. The test database
MUST be in-memory SQLite (`sqlite:///:memory:`) and MUST never read from or write to `app.db`.

Rationale: Automated quality gates are the only scalable way to maintain correctness across
7 phases and 20+ user stories. Manual gate-keeping does not scale.

### V. Phase-Bounded Scope & ORM Portability

No feature belonging to a future phase may be implemented, even partially, in the current phase.
When a story or ADR marks something "deferred to Phase N", that decision is final until the
phase plan is explicitly updated. Out-of-scope code is removed at code review.

**ORM portability rule (Phase 1 → Phase 4 PostgreSQL migration):**
- No SQLite-specific DDL, functions, or pragmas in SQLAlchemy models or Alembic scripts.
- All column types, constraints, and indexes MUST generate valid PostgreSQL DDL.
- No `Base.metadata.create_all()` in production startup — only `alembic upgrade head`.
- The Phase 4 migration target MUST be achievable by changing `DATABASE_URL` and replaying
  migrations — no application code changes permitted.

Explicitly deferred (do not build in Phase 1): SSO/OAuth, draft management (save before submit),
in-browser file preview, PostgreSQL migration, configurable SLA thresholds, multi-stage review,
blind review, scoring rubric.

Rationale: Scope creep is the primary risk to the Q3 2026 deadline. ORM portability protects
the Phase 4 migration investment.

## Technology Stack

The following choices are fixed for Phase 1 and MUST NOT be substituted without an accepted ADR.

| Layer | Technology | Constraint |
|-------|-----------|-----------|
| Frontend framework | React 18 + Vite | No Next.js, no CRA, no SSR in Phase 1 |
| Frontend language | TypeScript | Strict mode; no `any` without explicit justification |
| UI components | shadcn/ui + Tailwind CSS | shadcn/ui generated files in `components/ui/` — do not edit manually |
| Backend framework | FastAPI | All endpoints return Pydantic v2 response models |
| Backend language | Python 3.11+ | No Python < 3.11 |
| Validation | Pydantic v2 | No manual validation logic; Pydantic models for all request/response shapes |
| Database | SQLite + SQLAlchemy 2.x + Alembic | See Principle V for portability rules |
| Auth | JWT + bcrypt (passlib[bcrypt]) | See Principle III |
| Package managers | npm (frontend), pip / uv (backend) | |
| Linting | ESLint + Prettier / Ruff | See Principle IV |
| Testing | Vitest + RTL / pytest + pytest-cov | See Principle IV |

## Domain Rules & Quality Gates

**Status Lifecycle (server-side state machine — enforced on every PATCH):**
```
submitted → under_review → accepted   (terminal)
                        → rejected    (terminal)
```
All other transitions return HTTP 422 with a descriptive error message. Terminal-status ideas
cannot be transitioned further. The state machine lives in the evaluation service — never
inline in a route function.

**Evaluation Comment:** MUST be supplied (non-empty, ≤ 2 000 chars) when recording `accepted`
or `rejected`. Server returns HTTP 422 if absent. Not optional — no exceptions.

**Overdue Idea:** Open status (`submitted` or `under_review`) for more than 5 business days
(Monday–Friday only). Age calculated from `created_at` (submitted) or `status_changed_at`
(under_review). Flagged as `is_overdue: true` in list responses. Terminal-status ideas are
never overdue.

**File Uploads:** Maximum 10 MB. Allowed MIME types (validated via magic bytes):
`application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`,
`image/png`, `image/jpeg`,
`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`.
Client-supplied `Content-Type` header is never trusted. Filenames sanitised to
`[A-Za-z0-9._-]`, truncated at 100 chars, stored as display name only. Storage path:
`{FILE_STORAGE_PATH}/{idea_id}/{uuid4}-{sanitised_filename}` (relative path in `storage_path`
column — no absolute paths stored in the database).

**Definition of Done (every User Story):**
- All ACs pass (automated + manual smoke test on staging)
- Zero lint errors (Ruff + ESLint)
- Coverage thresholds maintained
- No secrets in diff; no unresolved `TODO` without `username/ticket` reference
- PR squash-merged: `feat(US-###): <story title>`; feature branch deleted after merge

## Governance

This constitution supersedes all other project conventions, guidelines, and preferences.
In case of conflict between this document and any other file (AGENTS.md, memory-banks, ADR,
story AC), this constitution is authoritative.

**Amendment procedure:**
1. Raise the proposed change as a discussion item with justification.
2. If the change affects an architectural decision (database, auth, architecture pattern, RBAC,
   file storage), create a new or superseding ADR in `specs/adrs/` first.
3. Update this constitution, increment the version per semantic versioning rules:
   - MAJOR: removal or redefinition of a principle; breaking governance change.
   - MINOR: new principle or section added; material expansion of guidance.
   - PATCH: clarification, wording fix, non-semantic refinement.
4. Update the Sync Impact Report comment at the top of this file.
5. Propagate changes to dependent templates (`plan-template.md`, `spec-template.md`,
   `tasks-template.md`) and memory-banks files as required.

All PRs and spec reviews MUST verify compliance with Principles I–V before approval.
Complexity beyond what the current phase requires MUST be explicitly justified and approved.
Reference `memory-banks/` for runtime development guidance (architecture, conventions, domain,
workflows).

**Version**: 1.0.0 | **Ratified**: 2026-05-15 | **Last Amended**: 2026-05-15

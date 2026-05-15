# Implementation Plan: Phase 2 Smart Submission Forms — InnovatEPAM Portal

**Branch**: `002-phase-2-smart-forms` | **Date**: 2026-05-15 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-phase-2-smart-forms/spec.md`

## Summary

Phase 2 adds dynamic, category-adaptive extra fields to the idea submission form. When a
Submitter selects a category, up to three category-specific fields (text, number, enum,
boolean) appear instantly client-side alongside a guidance blurb. Required extra fields block
submission; optional ones do not. The backend adds an `extra_fields` JSON column to the
`ideas` table, validates submitted data via a per-category Pydantic dispatcher, stores the
sanitised result, and returns it in all idea-read responses. Evaluators and Admins see a
generic key–value list of the stored extra fields in the idea-detail view.

## Technical Context

**Language/Version**: Python 3.13.1 (backend) · TypeScript strict mode (frontend)
**Primary Dependencies**:
- Backend: FastAPI 0.111+, Pydantic v2, SQLAlchemy 2.x + `JSON` column type, Alembic 1.13.x
- Frontend: React 18, Vite 5, React Hook Form + Zod, TanStack Query v5, shadcn/ui + Tailwind CSS

**Storage**: SQLite (dev/test) via SQLAlchemy 2.x; new `extra_fields` column uses SQLAlchemy
`JSON` type (serialises as TEXT in SQLite, portable to PostgreSQL JSON/JSONB); no new files
or external storage required  
**Testing**: pytest 8.x + httpx 0.27.x (backend); Vitest + React Testing Library (frontend)  
**Target Platform**: Linux server (production); Windows local dev  
**Project Type**: Web application — React SPA + FastAPI REST API (modular monolith, unchanged)  
**Performance Goals**: Extra-fields section renders within 200 ms of category selection (SC-002,
purely client-side; no network round-trip)  
**Constraints**: Financial fields capped 0–999,999,999; `payback_period_months` 1–120;
string max lengths enforced both client and server; `extra_fields` immutable post-submission;
ORM-portable DDL only  
**Scale/Scope**: Same as Phase 1 (≤ 500 users, ≤ 1 000 submissions); 6 categories, ≤ 3 extra
fields per category

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Spec-Driven:** Feature is backed by `specs/002-phase-2-smart-forms/spec.md`.
  User stories US-021 – US-024 (to be created in `specs/stories/`) will carry all
  implementation tasks. Branch `002-phase-2-smart-forms` and all commits will reference
  parent `US-###` identifiers.
- [x] **II. Modular Monolith:** No new services, processes, or inter-process calls. Backend
  change is a single new schema file (`extra_fields.py`) + an Alembic migration + edits to
  `idea.py` model and `idea_service.py`. Frontend change is confined to `IdeaForm.tsx`,
  `IdeaDetail.tsx`, and the evaluator/admin detail pages.
- [x] **III. DB-Authoritative Security:** No auth changes; `role` not touched; all new data
  enters via Pydantic v2 validated models; `extra_fields` unknown keys stripped before
  storage (FR-P2-008); no raw SQL; no file uploads in this feature.
- [x] **IV. Test & Lint Gates:** Plan covers all 12 acceptance criteria across US-021 – US-024
  (happy + unhappy paths); ≥ 80% backend coverage maintained; ≥ 70% frontend coverage
  maintained; Ruff + ESLint/Prettier enforced.
- [x] **V. Phase-Bounded Scope:** No styled per-category rendering (Phase 3+); no idea editing
  (Phase 4); no admin-configurable categories (future phase); SQLAlchemy `JSON` type is
  PostgreSQL-portable (maps to TEXT in SQLite, JSON/JSONB in PostgreSQL).

## Project Structure

### Documentation (this feature)

```text
specs/002-phase-2-smart-forms/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── rest-api.md      # REST API delta contract (changes from Phase 1)
└── tasks.md             # Phase 2 output (/speckit.tasks — not yet created)
```

### Source Code (repository root)

```text
backend/
├── alembic/versions/
│   └── <rev>_add_extra_fields_to_ideas.py    # new migration
├── app/
│   ├── models/
│   │   └── idea.py                           # +extra_fields column
│   ├── schemas/
│   │   ├── idea.py                           # +extra_fields in request/response
│   │   └── extra_fields.py                   # new — per-category Pydantic sub-models
│   └── services/
│       └── idea_service.py                   # +validate_extra_fields call
└── tests/
    └── integration/
        └── test_idea_routes.py               # extended with Phase 2 ACs

frontend/
└── src/
    ├── pages/
    │   ├── submitter/
    │   │   ├── IdeaForm.tsx                  # dynamic fields + category guidance
    │   │   └── IdeaDetail.tsx                # extra_fields read-only display
    │   ├── evaluator/
    │   │   └── IdeaDetail.tsx                # generic k/v list (FR-P2-012)
    │   └── admin/
    │       └── (IdeaDetail if exists)        # generic k/v list (FR-P2-012)
    └── types/
        └── idea.ts (or api/ideas.ts)         # +extra_fields typings
```

## Post-Design Constitution Re-Check

*Re-evaluated after Phase 1 design artifacts (data-model.md, contracts/, quickstart.md) are complete.*

- [x] **I. Spec-Driven:** All implementation is traceable to spec.md FRs (FR-P2-001 –
  FR-P2-012). User stories US-021 – US-024 will be created in `specs/stories/` before
  implementation begins, providing the required `US-###` traceability on every commit.
- [x] **II. Modular Monolith:** Only one new source file (`extra_fields.py`). Three existing
  files modified (`idea.py`, `idea_service.py`, `schemas/idea.py`). One Alembic migration.
  Frontend changes confined to 3–4 existing component files. No new services or processes.
- [x] **III. DB-Authoritative Security:** `extra_fields` passes through Pydantic validation
  (unknown keys stripped via `model_config = {"extra": "ignore"}`). No raw user-supplied
  strings reach the database without schema validation. No secrets; no SQL f-strings; no
  file uploads in this feature.
- [x] **IV. Test & Lint Gates:** All 12 ACs across US-021 – US-024 will have automated test
  coverage (happy + unhappy paths). Coverage thresholds maintained at ≥ 80% backend /
  ≥ 70% frontend. Ruff + ESLint enforced.
- [x] **V. Phase-Bounded Scope:** SQLAlchemy `JSON` type confirmed PostgreSQL-portable.
  No styled Evaluator rendering (Phase 3). No idea editing (Phase 4). No admin-configurable
  categories. Out-of-scope items unchanged from spec.

**Gate result**: All 5 gates pass. No violations to justify.

## Design Decisions (Summary)

| Decision | Choice | Reference |
|---|---|---|
| JSON storage | SQLAlchemy `JSON` type (portable to PostgreSQL) | research.md #1 |
| Per-category validation dispatch | Dispatcher function `validate_extra_fields(category, raw)` | research.md #2 |
| Frontend Zod validation | Base schema + `z.superRefine` cross-referencing `category` | research.md #3 |
| Category-change field reset | `useEffect` + `resetField` per extra-field key | research.md #4 |
| Evaluator/Admin k/v display | Static `EXTRA_FIELD_LABELS` map + `<dl>` description list | research.md #5 |

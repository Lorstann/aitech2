# Implementation Plan: Phase 4 — Draft Management

**Branch**: `004-draft-management` | **Date**: 2026-05-15 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/004-draft-management/spec.md`

## Summary

Submitters can save an idea as a draft (title + category required; all other fields optional), return to edit it, and either re-save or submit. Implemented via: (1) `updated_at` column added to Idea model via Alembic migration, (2) `intent` form field added to existing `POST /ideas`, (3) new `PATCH /ideas/{id}` and `DELETE /ideas/{id}` submitter endpoints, (4) draft exclusion hardcoded into admin/evaluator listing queries, (5) split My Ideas dashboard with Drafts section and inline `AlertDialog` delete confirmation.

## Technical Context

**Language/Version**: Python 3.11 (backend) · TypeScript 5.x strict (frontend)
**Primary Dependencies**: FastAPI 0.111 · Pydantic v2 · SQLAlchemy 2.x · Alembic 1.13 · React 18 · TanStack Query v5 · React Hook Form · Zod · axios 1.7 · shadcn/ui · Tailwind CSS 3
**Storage**: SQLite dev via SQLAlchemy · file storage at `./uploads/{idea_id}/{uuid}-{filename}`
**Testing**: pytest + httpx (backend) · vitest + @testing-library/react (frontend)
**Target Platform**: Local dev — Uvicorn port 8000 + Vite port 5173/5174
**Project Type**: Web application — FastAPI REST API + React SPA
**Performance Goals**: Draft save ≤10 s (SC-001) · full edit+submit ≤3 min (SC-004)
**Constraints**: PostgreSQL-portable DDL only; no SQLite pragmas; no new processes or services

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Spec-Driven:** US-024, US-025, US-026 created in `specs/stories/` (first task in Phase 1). All implementation tasks reference their parent US-###.
- [x] **II. Modular Monolith:** All changes are within the existing FastAPI process and React SPA. New router functions added to `routers/ideas.py`; new service functions in `services/idea_service.py` and `services/file_service.py`. No new processes or inter-process calls.
- [x] **III. DB-Authoritative Security:** `role` unchanged in JWT. New endpoints (`PATCH /ideas/{id}`, `DELETE /ideas/{id}`) use `require_role("submitter")` + owner check. MIME validation via magic bytes reused from Phase 3 `file_service.validate_all()`.
- [x] **IV. Test & Lint Gates:** Test tasks cover all 12 ACs across US-024/025/026 with happy + unhappy paths. Coverage will be maintained ≥80% backend / ≥70% frontend.
- [x] **V. Phase-Bounded Scope:** `updated_at` column uses `sa.DateTime()` — PostgreSQL-portable. No future-phase scope introduced.

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── models/
│   │   └── idea.py                   MODIFY  add updated_at column
│   ├── schemas/
│   │   └── idea.py                   MODIFY  add updated_at to response; IdeaSaveRequest
│   ├── services/
│   │   ├── idea_service.py           MODIFY  create_idea intent param; update_idea(); delete_idea()
│   │   └── file_service.py           MODIFY  add delete_attachments()
│   └── routers/
│       └── ideas.py                  MODIFY  POST intent; PATCH {id}; DELETE {id}; admin exclusion
├── alembic/versions/
│   └── <rev>_add_updated_at_to_ideas.py  NEW
└── tests/integration/
    ├── test_idea_routes.py           MODIFY  add draft intent tests
    └── test_draft_routes.py          NEW     PATCH/DELETE draft tests

frontend/src/
├── api/
│   └── ideas.ts                      MODIFY  saveDraft(); deleteDraft(); updated_at type
├── pages/submitter/
│   ├── Dashboard.tsx                 MODIFY  Drafts section; delete AlertDialog
│   ├── IdeaForm.tsx                  MODIFY  Save Draft button; intent field
│   └── DraftEdit.tsx                 NEW     pre-populated edit form for drafts
├── test/
│   └── DraftManagement.test.tsx      NEW     draft section, delete dialog tests
specs/stories/
├── US-024-save-idea-as-draft.md      NEW     (Constitution Gate I)
├── US-025-list-manage-drafts.md      NEW
└── US-026-edit-submit-draft.md       NEW
```

## Complexity Tracking

*No Constitution Check violations. All gates pass.*

---

## Phase 0: Research — Complete

All NEEDS CLARIFICATION items were resolved during the clarification session.
Findings documented in [research.md](research.md).

**Resolved decisions:**
- `updated_at` → new column via Alembic migration (not `status_changed_at` reuse)
- Draft creation → `intent` field on existing `POST /ideas` (not separate endpoint)
- Draft update → `PATCH /ideas/{id}` multipart with `attachments_to_remove_json`
- Admin exclusion → hardcoded `status != 'draft'` filter (not optional query param)
- Frontend draft display → separate section on same page (not tabs)
- Deletion confirmation → shadcn/ui `AlertDialog` (not immediate delete)
- Attachment removal → allowed on edit; files deleted on draft save

---

## Phase 1: Design — Complete

| Artifact | Location | Status |
|----------|----------|---------|
| Data model | [data-model.md](data-model.md) | ✅ |
| API contracts | [contracts/api.md](contracts/api.md) | ✅ |
| Developer quickstart | [quickstart.md](quickstart.md) | ✅ |

**Constitution Check post-design re-evaluation**: All five gates still pass. The `PATCH /ideas/{id}` endpoint requires ownership verification (submitter_id match) before any mutation — satisfies Gate III. The `DELETE /ideas/{id}` rejects non-draft ideas with 409 — no accidental data loss path.

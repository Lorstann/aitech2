# Implementation Plan: Phase 3 — Multiple File Attachments with Preview

**Branch**: `feature/003-phase-3-multi-file-attachments` | **Date**: 2026-05-15 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/003-phase-3-multi-file-attachments/spec.md`

## Summary

Phase 3 upgrades idea submissions from single-file to multi-file (0–5 files, PNG/JPG/PDF/DOCX, 10 MB each, 25 MB total). The `POST /ideas` endpoint switches from JSON to `multipart/form-data`. The `Attachment` table's `UNIQUE(idea_id)` constraint is dropped via an Alembic batch migration. The frontend gains a `FileDropZone` component with client-side image thumbnails (`URL.createObjectURL`) and a file preview list; attachment cards appear on both submitter and evaluator idea detail pages. All size and MIME validation happens server-side via streaming chunk reads and magic-byte detection.

## Technical Context

**Language/Version**: Python 3.11 (backend), TypeScript 5.x strict (frontend)
**Primary Dependencies**: FastAPI 0.111, SQLAlchemy 2.x, Alembic 1.13, filetype (magic-byte MIME), Pydantic v2; React 18, Vite 5, TanStack Query v5, React Hook Form, shadcn/ui + Tailwind CSS 3
**Storage**: SQLite (dev) via SQLAlchemy + local disk (`./uploads/{idea_id}/{uuid}-{filename}`)
**Testing**: pytest + pytest-cov (backend, ≥80% coverage); Vitest + @testing-library/react (frontend, ≥70% coverage)
**Target Platform**: Local dev server (Windows + Linux compatible)
**Project Type**: Web application — FastAPI REST API + React SPA
**Performance Goals**: Attachment list < 2 s; client-side image thumbnails < 1 s (no server round-trip); upload endpoint handles 5×10 MB in one request
**Constraints**: 5 files max, 10 MB each, 25 MB total; only PNG/JPG/PDF/DOCX; Uvicorn body limit raised to 30 MB; SQLAlchemy ORM only (no raw SQL); no secrets in source code
**Scale/Scope**: Phase 3 addition to existing Phase 1+2 codebase; ~1 Alembic migration, ~6 backend files changed, ~2 new frontend components, ~5 frontend pages/api files changed

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Spec-Driven:** ⚠ Stories US-021, US-022, US-023 must be created in `specs/stories/` **before any implementation task begins**. The first implementation task is story file creation.
- [x] **II. Modular Monolith:** Implementation stays within the single FastAPI process + React SPA. No new inter-process calls or services introduced. File service changes are internal to `app/services/file_service.py`.
- [x] **III. DB-Authoritative Security:** All new endpoints use `get_current_user` / `require_role` dependencies. Ownership check enforced on download (FR-014, US-2 AC). MIME validated via magic bytes (`filetype` library). No secrets hardcoded.
- [x] **IV. Test & Lint Gates:** Plan includes test tasks covering all 10 ACs for US-021 (happy + 6 unhappy paths), 4 ACs for US-022, 3 ACs for US-023. Coverage thresholds (≥80% backend, ≥70% frontend) will be maintained. Lint (Ruff + ESLint + Prettier) must pass.
- [x] **V. Phase-Bounded Scope:** No future-phase work (no virus scanning, no draft editing of attachments, no cloud storage). `batch_alter_table` migration is portable to PostgreSQL (Phase 4 target).

## Project Structure

### Documentation (this feature)

```text
specs/003-phase-3-multi-file-attachments/
├── plan.md              ← this file
├── research.md          ← Phase 0 complete
├── data-model.md        ← Phase 1 complete
├── quickstart.md        ← Phase 1 complete
├── contracts/
│   └── api.md           ← Phase 1 complete
└── tasks.md             ← generated ✅
```

### Source Code Changes

```text
backend/
├── app/
│   ├── models/
│   │   └── attachment.py          MODIFY — remove unique=True on idea_id
│   ├── routers/
│   │   ├── ideas.py               MODIFY — switch POST /ideas to multipart/form-data
│   │   └── files.py               MODIFY — add GET /ideas/{id}/attachments,
│   │                                         GET /attachments/{id}/download;
│   │                                         remove single-file endpoints
│   ├── schemas/
│   │   └── attachment.py          MODIFY — add AttachmentListItem (idea_id + download_url)
│   └── services/
│       └── file_service.py        REWRITE — multi-file streaming validation,
│                                             narrow MIME types, remove single-file guard
├── alembic/versions/
│   └── <rev>_drop_unique_attachments_idea_id.py    NEW

backend/tests/
├── test_files.py                  MODIFY — add multi-upload tests for all US-021/022 ACs
└── test_ideas.py                  MODIFY — update POST /ideas tests for multipart

frontend/
├── src/
│   ├── api/
│   │   ├── ideas.ts               MODIFY — createIdea switches to FormData
│   │   └── files.ts               NEW — getAttachments(ideaId), downloadUrl(attachmentId)
│   ├── components/attachments/
│   │   ├── FileDropZone.tsx       NEW — drop zone + preview list (thumbnails + icons)
│   │   └── AttachmentCard.tsx     NEW — single attachment card for detail views
│   └── pages/
│       ├── submitter/
│       │   ├── SubmitIdea.tsx     MODIFY — add FileDropZone, switch to FormData submit
│       │   └── IdeaDetail.tsx     MODIFY — add AttachmentCard list section
│       └── evaluator/
│           └── IdeaDetail.tsx     MODIFY — add AttachmentCard list section

frontend/src/test/
├── FileDropZone.test.tsx          NEW
└── AttachmentCard.test.tsx        NEW
```

**Structure Decision**: Option 2 (Web application). Backend follows existing domain module layout (`routers/`, `services/`, `schemas/`, `models/`). Frontend adds a new `components/attachments/` directory for the two reusable attachment components shared across submitter and evaluator views.

## Complexity Tracking

No constitution violations requiring justification. All gates pass.

---

## Phase 0: Research (Complete)

See [research.md](research.md) for full findings. Key resolved decisions:

| Unknown | Decision |
|---------|----------|
| SQLite UNIQUE constraint removal | `op.batch_alter_table` — PostgreSQL-portable |
| Multi-file + form fields in one request | `multipart/form-data` with `Form()` + `File(default=[])` |
| Total size validation + Uvicorn limit | Chunk-stream validation; `--limit-max-size 30000000` |
| Legacy `attachment_path` column | **Does not exist** — no data migration needed, only drop UNIQUE |

---

## Phase 1: Design (Complete)

| Artifact | Status | Link |
|----------|--------|------|
| Data model | ✅ | [data-model.md](data-model.md) |
| API contracts | ✅ | [contracts/api.md](contracts/api.md) |
| Quickstart | ✅ | [quickstart.md](quickstart.md) |

### Constitution Re-check (Post-Design)

All gates still pass. No new violations introduced by the design.

- `POST /ideas` multipart change is backward-incompatible for existing tests — **test files must be updated** (tracked in tasks).
- MIME type narrowing (removing ZIP, CSV, TXT) is a behaviour change — **existing test fixtures that upload non-allowed types must be updated** (tracked in tasks).

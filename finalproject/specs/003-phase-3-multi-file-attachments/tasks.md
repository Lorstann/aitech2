# Tasks: Phase 3 — Multiple File Attachments with Preview

**Input**: Design documents from `specs/003-phase-3-multi-file-attachments/`
**Prerequisites**: plan.md ✅ · spec.md ✅ · research.md ✅ · data-model.md ✅ · contracts/api.md ✅ · quickstart.md ✅

---

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel with other [P] tasks in the same phase (different files, no dependencies)
- **[US21] / [US22] / [US23]**: User story this task belongs to (maps to spec.md stories 1/2/3)
- Setup and Foundational tasks have no story label

---

## Phase 1: Setup — User Story Files

**Purpose**: Satisfy Constitution Gate I — no implementation may begin without traceable User Stories in `specs/stories/`.

- [X] T001 Create specs/stories/US-021-multi-file-attachment-upload.md from template with title, epic link (EPIC-002), acceptance scenarios from spec.md US-1
- [X] T002 [P] Create specs/stories/US-022-view-download-attachments.md from template with title, epic link (EPIC-002), acceptance scenarios from spec.md US-2
- [X] T003 [P] Create specs/stories/US-023-drag-and-drop-file-input.md from template with title, epic link (EPIC-002), acceptance scenarios from spec.md US-3

**Checkpoint**: All three story files exist in `specs/stories/`. Implementation tasks may now begin.

---

## Phase 2: Foundational — Blocking Prerequisites

**Purpose**: Backend model, migration, service, and schema changes that MUST be complete before any user story can be implemented. All Phase 3 user stories depend on this phase.

- [X] T004 Remove `unique=True` from `idea_id` column and add `index=True` in `backend/app/models/attachment.py` (enables one-to-many; index maintains query performance)
- [X] T005 Generate and fill in Alembic migration using `op.batch_alter_table("attachments")` → `batch_op.drop_constraint("idea_id", type_="unique")` with matching downgrade in `backend/alembic/versions/<rev>_drop_unique_attachments_idea_id.py`
- [X] T006 [P] Rewrite `backend/app/services/file_service.py`: replace `validate_and_store()` with `validate_and_store_multiple(idea_id, uploads, db)` — chunk-stream size validation (10 MB per file, 25 MB total running total), narrow `ALLOWED_MIME_TYPES` to `{image/jpeg, image/png, application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document}`, filename deduplication via UUID prefix, remove single-file guard
- [X] T007 [P] Update `backend/app/schemas/attachment.py`: rename `AttachmentResponse` → `AttachmentUploadResponse`; add `AttachmentListItem` with fields `id`, `idea_id`, `display_filename`, `mime_type`, `file_size_bytes`, `uploaded_at`, `download_url`; update all import sites of `AttachmentResponse` in `backend/app/routers/files.py` and `backend/tests/test_files.py`

**Checkpoint**: Model, migration, service, and schemas are ready. Run `alembic upgrade head` to confirm migration applies cleanly before proceeding.

---

## Phase 3: User Story US-021 — Attach Multiple Files at Submission (Priority: P1) 🎯 MVP

**Goal**: Submitter can attach 0–5 files (PNG/JPG/PDF/DOCX, ≤10 MB each, ≤25 MB total) via the submission form. Preview list shows filename, size, thumbnail or icon, and a remove button. Form state (including files) is retained on backend error. All files travel in a single `multipart/form-data` request.

**Independent Test**: Start backend + frontend, log in as submitter, open Submit Idea, select 2 mixed-type files, verify preview list, remove one, submit — confirm idea is created with 1 attachment and submitter is redirected to My Ideas.

- [X] T008 [US21] Update `backend/app/routers/ideas.py` `POST /ideas` endpoint: change from JSON body to `Form()` text fields + `extra_fields_json: str = Form(default="{}")` + `attachments: List[UploadFile] = File(default=[])`, parse `extra_fields_json` with `json.loads()`, call `file_service.validate_and_store_multiple()`, wrap idea creation + file storage in a single transaction (rollback idea on file validation failure); also update the `uvicorn` start command in `README.md` to append `--limit-max-size 30000000` — without this flag Uvicorn's 16 MB default silently rejects payloads before the handler runs
- [X] T009 [P] [US21] Update `frontend/src/api/ideas.ts` `createIdea()`: replace JSON body with `FormData` — append each text field via `fd.append()`, serialize `extraFields` as `fd.append("extra_fields_json", JSON.stringify(...))`, append each file via `fd.append("attachments", file)`, remove `Content-Type: application/json` header (let browser set multipart boundary automatically)
- [X] T010 [P] [US21] Create `frontend/src/components/attachments/FileDropZone.tsx`: `useState<File[]>` for queued files; `onChange` handler validates type (allowedTypes set) and size (≤10 MB) per file and total (≤25 MB) inline, generating per-file error strings; renders preview list with `URL.createObjectURL` thumbnails for `image/*` types and SVG file-type icons for PDF/DOCX; remove (×) button per file; exposes `files` and `onFilesChange` props; does NOT clear files on external submit error
- [X] T011 [US21] Update `frontend/src/pages/submitter/SubmitIdea.tsx`: import and render `FileDropZone` below the category-specific fields section; pass `files` state to `createIdea()`; retain files in state when mutation returns an error (do not reset file state in the `onError` callback)
- [X] T012 [P] [US21] Update `backend/tests/test_ideas.py`: replace all `POST /ideas` test payloads from `json=` to `files=` + `data=` multipart format; add test for transaction rollback (idea not created when file validation fails); add test asserting the 201 response body contains the created idea `id` (confirms the successful-submission payload that the frontend uses to trigger its redirect — covers US-021 AC-3)
- [X] T013 [P] [US21] Update `backend/tests/test_files.py`: add multi-upload acceptance tests covering US-021 ACs — happy path (2 valid files), 6th file rejected (400), single file >10 MB rejected (413), total >25 MB rejected (413), unsupported MIME type rejected (422), 0 files accepted (201)
- [X] T014 [P] [US21] Create `frontend/src/test/FileDropZone.test.tsx`: unit tests covering — preview list renders on file selection (AC1), remove button removes file (AC2), 6th file shows inline error (AC4), >10 MB file shows inline error (AC5), unsupported type shows inline error (AC6), files retained when parent signals error (AC7)

**Checkpoint**: `POST /ideas` accepts multipart, FileDropZone renders correctly, all US-021 ACs covered by tests. Backend and frontend test suites pass.

---

## Phase 4: User Story US-022 — View & Download Attachments (Priority: P2)

**Goal**: Submitters, evaluators, and admins see all attachment cards (filename, size, type icon, download link) on idea detail pages. Downloads stream the file with the original filename. Stale files return 404. Attachment list ordered oldest-first.

**Independent Test**: Seed an idea with 2 attachments directly in the DB (or via the Phase 3 upload flow). Open the submitter and evaluator idea detail pages — both should render 2 attachment cards with working download links.

- [X] T015 [US22] Rewrite `backend/app/routers/files.py`: remove deprecated `POST /ideas/{id}/attachment` and `GET /ideas/{id}/attachment`; add `GET /ideas/{idea_id}/attachments` — verifies idea exists (404), enforces ownership (submitter 403 on foreign idea), returns `list[AttachmentListItem]` ordered by `uploaded_at` ASC (single `select` with `order_by`, no N+1); add `GET /attachments/{attachment_id}/download` — fetches attachment, verifies ownership, checks `Path(settings.file_storage_path / attachment.storage_path).exists()` returning 404 if missing, streams via `FileResponse` with `Content-Disposition: attachment; filename="{display_filename}"`
- [X] T016 [P] [US22] Create `frontend/src/api/files.ts`: export `getAttachments(ideaId: number): Promise<AttachmentListItem[]>` (GET `/ideas/{ideaId}/attachments`) and `attachmentDownloadUrl(attachmentId: number): string` (returns `/attachments/{attachmentId}/download` — used directly in `<a href>` for native browser download)
- [X] T017 [P] [US22] Create `frontend/src/components/attachments/AttachmentCard.tsx`: renders a card row with file-type icon (PDF/DOCX = document SVG, image = photo SVG), `display_filename`, formatted `file_size_bytes` (e.g. "204 KB"), and an `<a href={attachmentDownloadUrl(id)} download>` Download button; no click handler needed (native anchor download)
- [X] T018 [US22] Update `frontend/src/pages/submitter/IdeaDetail.tsx`: add `useQuery` for `getAttachments(idea.id)`; render an Attachments section below the idea fields using `AttachmentCard` for each item; show "No attachments" empty state when list is empty
- [X] T019 [P] [US22] Update `frontend/src/pages/evaluator/IdeaDetail.tsx`: same as T018 — add attachments query and `AttachmentCard` list section
- [X] T020 [P] [US22] Add backend tests for new file endpoints in `backend/tests/test_files.py`: `GET /ideas/{id}/attachments` happy path (returns ordered list), submitter 403 on foreign idea, 404 on missing idea; **legacy compatibility**: seed an idea whose attachment was created via the Phase 1 single-upload path and verify it is returned by the new list endpoint without errors (covers US-022 AC-4); `GET /attachments/{id}/download` happy path (file streamed), 403 on wrong submitter, 404 on missing attachment record, 404 on missing disk file
- [X] T021 [P] [US22] Create `frontend/src/test/AttachmentCard.test.tsx`: renders filename + formatted size + download anchor with correct href; empty-state string renders when list is empty

**Checkpoint**: Both detail pages show attachment cards. Downloads work. All US-022 ACs covered by backend and frontend tests.

---

## Phase 5: User Story US-023 — Drag-and-Drop File Input (Priority: P3)

**Goal**: Submitters can drag files from their OS file manager directly onto the `FileDropZone`. Same validation rules as click-to-browse apply.

**Independent Test**: Open Submit Idea in a desktop browser. Drag a valid PNG onto the drop zone. Confirm it appears in the preview list and can be submitted.

- [X] T022 [US23] Enhance `frontend/src/components/attachments/FileDropZone.tsx`: add `onDragOver` (prevent default + set `isDragging` state), `onDragLeave` (clear `isDragging`), and `onDrop` (prevent default, extract `event.dataTransfer.files`, merge into current file list, apply same per-file and total validation as click-to-browse); add visual highlight ring (`ring-2 ring-primary-500`) when `isDragging` is true
- [X] T023 [P] [US23] Add drag-and-drop tests to `frontend/src/test/FileDropZone.test.tsx`: drag valid file → appears in preview (AC1); drag invalid type → error shown, not added (AC2); drag file when count is 5 → count error shown (AC3)

**Checkpoint**: Drag-and-drop works in all three US-023 ACs. Existing T014 tests still pass.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final verification, lint, build, and coverage checks.

- [X] T024 [P] Run `cd backend && .\.venv\Scripts\pytest tests/ -v --cov=app --cov-report=term-missing` and verify all tests pass with ≥80% line coverage; fix any failures before marking done
- [X] T025 [P] Run `cd frontend && npm run build && npm run test` and verify clean build (no TypeScript errors) and all Vitest tests pass with ≥70% coverage; fix any failures before marking done

**Checkpoint**: All tests green, coverage thresholds met, build clean. Feature is ready for review.

---

## Dependencies

```
T001 → T004
T002 → T004 (parallel with T001)
T003 → T004 (parallel with T001)

T004 → T005
T004, T006, T007 → T008

T008 → T011, T012, T013
T009 → T011
T010 → T011, T014, T022

T007 → T015
T006 → T015
T015 → T016, T018, T019, T020
T016 → T017, T020
T017 → T018, T019
T018 → T021
T019 → T021

T010 → T022
T022 → T023

(all tasks) → T024, T025
```

## Parallel Execution Examples

**Foundation phase (after T001-T003 complete)**:
- T004 + T006 + T007 in parallel (different files)
- T005 after T004 only

**US-021 phase (after Foundation complete)**:
- T008 + T009 + T010 in parallel (ideas.py, api/ideas.ts, FileDropZone.tsx — different files)
- T011 after T009 + T010
- T012 + T013 + T014 in parallel after T008

**US-022 phase (after US-021 complete)**:
- T015 → T016 (same file, sequential)
- T016 + T017 + T018 (files.ts, AttachmentCard.tsx — parallel)
- T018 + T019 in parallel (different pages)
- T020 + T021 in parallel after T015 + T016

**US-023 phase (after US-021 complete, independent of US-022)**:
- T022 → T023

## Implementation Strategy

**MVP scope (deploy after Phase 3 complete — T001–T014)**: Submitters can attach multiple files at submission. US-021 delivers full value independently.

**Increment 2 (add Phase 4 — T015–T021)**: Evaluators and submitters can view and download attached files on detail pages.

**Increment 3 (add Phase 5 — T022–T023)**: Drag-and-drop enhances submission UX.

## Summary

| Metric | Value |
|--------|-------|
| Total tasks | 25 |
| Phase 1 (Setup) | 3 tasks |
| Phase 2 (Foundational) | 4 tasks |
| Phase 3 (US-021, P1) | 7 tasks |
| Phase 4 (US-022, P2) | 7 tasks |
| Phase 5 (US-023, P3) | 2 tasks |
| Phase 6 (Polish) | 2 tasks |
| Parallelizable tasks | 15 |
| Backend files changed | 6 |
| Frontend files changed / created | 9 |
| New Alembic migrations | 1 |

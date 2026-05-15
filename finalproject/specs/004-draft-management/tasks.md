# Tasks: Phase 4 — Draft Management

**Input**: Design documents from `specs/004-draft-management/`
**Prerequisites**: plan.md ✅ · spec.md ✅ · research.md ✅ · data-model.md ✅ · contracts/api.md ✅ · quickstart.md ✅

---

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel with other [P] tasks in the same phase (different files, no dependencies)
- **[US24] / [US25] / [US26]**: User story this task belongs to (maps to spec.md stories 1/2/3)
- Setup and Foundational tasks have no story label

---

## Phase 1: Setup — User Story Files

**Purpose**: Satisfy Constitution Gate I — no implementation may begin without traceable User Stories in `specs/stories/`.

- [X] T001 Create `specs/stories/US-024-save-idea-as-draft.md` from template with title "Save Idea as Draft", epic link (EPIC-002), and acceptance scenarios from spec.md US-1
- [X] T002 [P] Create `specs/stories/US-025-list-manage-drafts.md` from template with title "List and Manage Drafts", epic link (EPIC-002), and acceptance scenarios from spec.md US-2
- [X] T003 [P] Create `specs/stories/US-026-edit-submit-draft.md` from template with title "Edit and Submit a Draft", epic link (EPIC-002), and acceptance scenarios from spec.md US-3

**Checkpoint**: All three story files exist in `specs/stories/`. Implementation tasks may now begin.

---

## Phase 2: Foundational — Backend Data Layer

**Purpose**: Model, migration, service, and schema changes that ALL user stories depend on. Must be complete and migration applied before any user story can be implemented.

- [X] T004 Add `updated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)` to the `Idea` class in `backend/app/models/idea.py`; add `datetime` import from `sqlalchemy` as needed
- [X] T005 Generate Alembic migration `add_updated_at_to_ideas` in `backend/alembic/versions/<rev>_add_updated_at_to_ideas.py`: `upgrade` adds nullable `DateTime` column to `ideas` table; `downgrade` drops it; apply with `alembic upgrade head`
- [X] T006 [P] In `backend/app/schemas/idea.py`: add `updated_at: datetime | None = None` field to **both** `IdeaListItem` (so `GET /ideas/mine` exposes it for the Drafts section) and `IdeaDetailResponse`; add new `IdeaSaveRequest` schema with fields `title: str`, `category: str`, `description: str | None = None`, `expected_impact: str | None = None`, `extra_fields: dict[str, Any] | None = None`; ensure the `GET /ideas/mine` SQLAlchemy query selects `Idea.updated_at`
- [X] T007 [P] In `backend/app/services/idea_service.py`: update `create_idea()` to accept `intent: Literal["draft", "submit"] = "submit"` — when `"draft"` set `status="draft"` and skip full extra-field validation, set `updated_at=datetime.utcnow()`; add `update_idea(db, idea, payload, intent)` function that updates all provided fields, re-validates on submit, sets `updated_at`; add `delete_idea(db, idea)` function that calls `file_service.delete_attachments()` then deletes the idea row
- [X] T008 [P] Add `delete_attachments(attachment_ids: list[int], db: Session) -> None` to `backend/app/services/file_service.py`: fetches each `Attachment` row, removes the file from disk (silently ignores `FileNotFoundError`), deletes the DB row

**Checkpoint**: Run `alembic upgrade head` to confirm migration applies cleanly. Confirm `updated_at` column exists in `app.db` before proceeding to user story phases.

---

## Phase 3: User Story US-024 — Save Idea as Draft (Priority: P1) 🎯 MVP

**Goal**: Submitter can save a partial idea (title + category required, all other fields optional) as a draft using a "Save Draft" button on the submission form. The draft is invisible to evaluators and admins. Attachments are preserved with the draft.

**Independent Test**: Log in as submitter → Submit Idea form → fill only Title + Category → click Save Draft → confirm redirect to My Ideas with draft showing "Draft" badge → log in as evaluator → confirm draft absent from evaluator queue.

- [X] T009 [US24] Update `POST /ideas` endpoint in `backend/app/routers/ideas.py`: add `intent: str = Form(default="submit")` parameter; pass it to `idea_service.create_idea(intent=intent)`; when `intent="draft"` the lenient validation in `create_idea()` applies and the response returns `status="draft"` with `updated_at` set
- [X] T010 [P] [US24] In `backend/app/routers/ideas.py`: add `.where(Idea.status != "draft")` hardcoded filter to the admin `GET /ideas` query and to any evaluator idea listing queries so drafts never appear in non-submitter queues (satisfies FR-003 / SC-003)
- [X] T011 [P] [US24] In `frontend/src/api/ideas.ts`: add optional `intent?: "draft" | "submit"` field to `IdeaCreatePayload`; in `createIdea()` append `form.append("intent", data.intent ?? "submit")` after the existing `extra_fields_json` append; add `updated_at: string | null` to **both** the `IdeaListItem` interface (consumed by `listMyIdeas()` for the Drafts section) and the `IdeaDetail` interface
- [X] T012 [P] [US24] In `frontend/src/pages/submitter/IdeaForm.tsx`: add `intent` state (`useState<"draft" | "submit">("submit")`); add a "Save Draft" button alongside the "Submit" button that sets `intent` state to `"draft"` then calls `handleSubmit(onSubmit)()`; pass `intent` to `ideasApi.createIdea()`; on successful draft save redirect to `/submitter` (same as submit success); on error retain form fields and files (AC-4 from spec)
- [X] T013 [P] [US24] Add US-024 backend tests in `backend/tests/integration/test_idea_routes.py`: `test_create_draft_with_title_and_category_returns_draft_status`, `test_create_draft_without_description_succeeds`, `test_create_draft_without_title_returns_422`, `test_draft_excluded_from_admin_list`, `test_draft_excluded_from_evaluator_list`, `test_create_draft_with_attachment_preserves_file`

**Checkpoint**: POST /ideas with `intent=draft` returns 201 with `status="draft"` and `updated_at` set; evaluator and admin lists return zero drafts; "Save Draft" button visible and functional in the frontend.

---

## Phase 4: User Story US-025 — List and Manage Drafts (Priority: P1)

**Goal**: Submitter sees a "Drafts" section above the submitted ideas list on My Ideas page. Each draft shows title, last-modified date, Edit and Delete buttons. Deleting requires confirmation dialog and permanently removes the draft and its attachments.

**Independent Test**: Create 2 drafts → My Ideas page shows both in "Drafts" section with last-modified timestamps and Edit/Delete buttons → delete one → confirm removed → cancel delete on the other → confirm it remains.

- [X] T014 [US25] Add `DELETE /ideas/{id}` endpoint to `backend/app/routers/ideas.py`: authenticate with `require_role("submitter")`; load idea, return 404 if not found; return 403 if `idea.submitter_id != current_user.id`; return 409 if `idea.status != "draft"`; call `idea_service.delete_idea(db, idea)`; return 204 No Content
- [X] T015 [P] [US25] Add `deleteDraft(id: number): Promise<void>` to `frontend/src/api/ideas.ts` (sends `DELETE /ideas/{id}` via axios, expects 204)
- [X] T016 [P] [US25] Update `frontend/src/pages/submitter/Dashboard.tsx`: after `listMyIdeas` returns data, split into `drafts` (items where `status === "draft"`) and `submitted` (all others); render a "Drafts" section above the existing ideas list containing each draft's title, last-modified date displayed as `new Date(draft.updated_at).toLocaleDateString()` (locale date string, consistent with `created_at` format used elsewhere on the page), an "Edit" link (to `/submitter/drafts/{id}/edit`), and a "Delete" button; wrap Delete in a shadcn/ui `AlertDialog` — confirm calls `deleteDraft(id)` then invalidates the query; cancel closes dialog without action; show "No drafts" empty state when `drafts` is empty
- [X] T017 [P] [US25] Add US-025 backend tests to `backend/tests/integration/test_draft_routes.py` (create new file): `test_delete_draft_returns_204`, `test_delete_draft_removes_attachment_file`, `test_delete_submitted_idea_returns_409`, `test_delete_another_users_draft_returns_403`, `test_delete_nonexistent_idea_returns_404`
- [X] T018 [P] [US25] Create `frontend/src/test/DraftManagement.test.tsx`: test "Drafts" section renders with title and last-modified date (AC-1); test "Drafts" section appears above submitted list (AC-2); test Delete button opens AlertDialog (AC-3); test confirming dialog calls `deleteDraft` and re-renders without the deleted draft (AC-3); test cancelling dialog does not call `deleteDraft` (AC-3); test "No drafts" empty-state message when draft list is empty (AC-4)

**Checkpoint**: My Ideas page shows Drafts section with correct data; delete flow (dialog → confirm → removed) works end-to-end; backend returns correct status codes for all error paths.

---

## Phase 5: User Story US-026 — Edit and Submit a Draft (Priority: P1)

**Goal**: Submitter can reopen a draft, see all previously saved fields pre-populated (including existing attachments with remove buttons), add new files, and either re-save as draft or submit. Submitting transitions the idea to "submitted" and it appears in the evaluator queue.

**Independent Test**: Create draft with only title → Edit → pre-populated title visible → fill all required fields + attach a file → Submit → idea appears in evaluator queue with status "submitted" → draft no longer in Drafts section.

- [X] T019 [US26] Add `PATCH /ideas/{id}` endpoint to `backend/app/routers/ideas.py`: authenticate with `require_role("submitter")`; load idea (404 if missing); return 403 if not owner; return 409 if `idea.status != "draft"`; accept same multipart form fields as `POST /ideas` plus `attachments_to_remove_json: str = Form(default="[]")`; validate and store new files via `file_service.validate_all()` + `file_service.store_all()`; enforce combined attachment count ≤ 5; call `idea_service.update_idea(db, idea, payload, intent)` **first** — only call `file_service.delete_attachments(removal_ids, db)` **after** `update_idea()` succeeds (prevents attachment data-loss if validation raises before the save commits); return `IdeaDetailResponse`
- [X] T020 [P] [US26] Add `saveDraft(id: number, payload: DraftSavePayload): Promise<IdeaDetail>` to `frontend/src/api/ideas.ts`: builds `FormData` with all fields (matching `IdeaCreatePayload` shape plus `intent`, `attachments_to_remove_json`); sends `PATCH /ideas/{id}`; export `DraftSavePayload` interface
- [X] T021 [P] [US26] Create `frontend/src/pages/submitter/DraftEdit.tsx`: load draft via `useQuery(['idea', id], () => ideasApi.getIdea(id))`; pre-populate all form fields using React Hook Form `reset()` when data loads; add a `useEffect` that watches the `category` field — when `category` changes from its loaded value, call `setValue('extra_fields', {})` to clear stale extra-field values from the previous category (mirrors the same pattern in `IdeaForm.tsx`); fetch existing attachments via `filesApi.listAttachments(id)` and display each with filename, size, and a × remove button (adds ID to `attachmentsToRemove` state, removes from displayed list); render `FileDropZone` with `maxFiles={5 - existingCount + toRemoveCount}` for new uploads; "Save Draft" button submits with `intent="draft"`; "Submit" button submits with `intent="submit"` and enforces full Zod validation (same schema as IdeaForm); calls `ideasApi.saveDraft(id, payload)`; on submit-success navigates to `/submitter`; on draft-save-success navigates to `/submitter`
- [X] T022 [P] [US26] Add route `/submitter/drafts/:id/edit` in `frontend/src/App.tsx` (or the main router config file) pointing to `<DraftEdit />`; verify the Edit link set in T016 (`/submitter/drafts/{id}/edit`) resolves to this route
- [X] T023 [P] [US26] Add US-026 backend tests to `backend/tests/integration/test_draft_routes.py`: `test_patch_draft_resave_keeps_draft_status`, `test_patch_draft_submit_sets_submitted_status`, `test_patch_submitted_draft_appears_in_evaluator_queue`, `test_patch_non_draft_idea_returns_409`, `test_patch_submit_missing_description_returns_422`, `test_patch_remove_attachment_deletes_file`, `test_patch_too_many_attachments_returns_error`, `test_patch_other_users_draft_returns_403`, `test_patch_attachment_not_deleted_when_submit_validation_fails` (send PATCH with `intent="submit"`, missing description, and an attachment ID to remove — assert the attachment file still exists on disk after the 422 response)
- [X] T024 [P] [US26] Add US-026 tests to `frontend/src/test/DraftManagement.test.tsx`: DraftEdit pre-populates title, category, description from loaded draft (AC-1); Save Draft button calls `saveDraft` with `intent="draft"` (AC-2); Submit button calls `saveDraft` with `intent="submit"` (AC-3); Zod inline validation errors appear on submit with empty required field (AC-4); existing attachment displayed with × remove button (AC-5); clicking × adds ID to removal list and hides attachment from display (AC-5); changing category field resets extra_fields to `{}` (Edge Case: category change clears stale extra fields)

**Checkpoint**: DraftEdit form loads with all fields pre-populated; Save Draft re-saves; Submit transitions to submitted; all US-026 ACs have backend and frontend test coverage.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T025 [P] Run `cd backend && .\.venv\Scripts\python.exe -m pytest tests/ -v --cov=app --cov-report=term-missing` and verify all tests pass with ≥80% line coverage; fix any failures before marking done
- [X] T026 [P] Run `cd frontend && npx vitest run` and `npm run build` and verify all Vitest tests pass with ≥70% coverage and TypeScript build is clean (no errors); fix any failures before marking done

**Checkpoint**: All tests green, coverage thresholds met, build clean. Feature is ready for review.

---

## Dependencies

```
T001 → T004
T002 → T004 (parallel with T001)
T003 → T004 (parallel with T001)

T004 → T005
T004, T005 → T006, T007, T008 (parallel)

T007 → T009
T009 → T010, T011, T012, T013 (parallel)

T007, T008 → T014
T014 → T015, T016, T017, T018 (parallel)

T007, T008 → T019
T019 → T020, T021, T022, T023, T024 (parallel)

T013, T017, T023 → T025
T012, T018, T024 → T026
```

## Parallel Execution Examples

**Phase 2**: T006, T007, T008 can all start once T005 is applied (run alembic upgrade head first).

**Phase 3**: T010, T011, T012, T013 can run in parallel once T009 is merged.

**Phase 4**: T015, T016, T017, T018 can run in parallel once T014 is merged.

**Phase 5**: T020, T021, T022, T023, T024 can run in parallel once T019 is merged.

## Implementation Strategy

**MVP (minimum demonstrable value)**: Complete Phase 1 + Phase 2 + Phase 3 (T001–T013).
This delivers a working "Save Draft" flow with evaluator exclusion — the most valuable increment.

**Full feature**: Add Phase 4 (list/delete) then Phase 5 (edit/submit) incrementally.
Each phase is independently testable per the quickstart smoke tests.

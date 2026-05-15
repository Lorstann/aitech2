# Research: Phase 4 — Draft Management

**Date**: 2026-05-15
**Status**: Complete — all NEEDS CLARIFICATION resolved

---

## 1. Existing Codebase Audit

### Idea Model (`backend/app/models/idea.py`)

**Finding**: The `Idea` model has `status: String(20)` defaulting to `"submitted"`. No `updated_at` column exists. The model has `status_changed_at` which tracks status transitions only.

**Decision**: Add a new `updated_at: DateTime` column (nullable) via Alembic migration. Set explicitly in the service layer on every save rather than relying on DB-level `onupdate` triggers (which are SQLite-unreliable and would break ORM portability).

**Alternatives considered**:
- Reuse `status_changed_at` for last-modified display → Rejected: conflates two distinct semantics (status transition vs content edit).
- Derive from attachment `uploaded_at` → Rejected: breaks when idea has no attachments.

---

### `create_idea()` in `idea_service.py`

**Finding**: `create_idea()` hard-codes `status = "submitted"`. It validates `category` against `VALID_CATEGORIES` and `extra_fields` via `validate_extra_fields()`.

**Decision**: Accept an `intent: Literal["draft", "submit"]` parameter. When `"draft"`: set `status = "draft"`, skip full required-field validation (only title + category required). When `"submit"`: keep current full validation and `status = "submitted"`.

**Alternatives considered**:
- Separate `create_draft()` and `create_idea()` service functions → Rejected: duplicates schema validation logic; harder to maintain.
- Separate `POST /ideas/drafts` endpoint → Rejected: adds URL complexity; spec assumption prefers single endpoint with `intent` field.

---

### `GET /ideas/mine` (`routers/ideas.py`)

**Finding**: Returns all ideas for the authenticated submitter with no status filter — drafts will automatically appear in results after the model change.

**Decision**: Keep `GET /ideas/mine` returning all statuses. The frontend separates items by `status === "draft"` for the Drafts section vs all other statuses for the submitted ideas list. No backend change needed.

**Alternatives considered**:
- Add `include_drafts: bool` query param → Rejected: unnecessary complexity; client-side separation is simpler and cheaper.

---

### `GET /ideas` (admin/evaluator endpoints)

**Finding**: Admin's `GET /ideas` uses optional `status_filter`. Evaluator dashboard endpoints also query ideas without an explicit draft exclusion. After adding "draft" as a valid status, drafts would appear if a user queries without a status filter.

**Decision**: Hardcode `Idea.status != "draft"` exclusion in all admin and evaluator listing queries. This satisfies FR-003 and SC-003 without requiring callers to pass an extra param.

---

### File Deletion Capability

**Finding**: Neither `file_service.py` nor `files.py` router has a delete function. Attachments are insert-only today.

**Decision**: Add `delete_attachments(attachment_ids: list[int], db: Session)` to `file_service.py`. This function: (1) fetches each Attachment row, (2) deletes the file from disk (ignores `FileNotFoundError`), (3) deletes the DB row. This function is used by both draft deletion and attachment removal during edit.

---

### Frontend My Ideas (`submitter/Dashboard.tsx`)

**Finding**: Single card list rendering all ideas with status badge. No delete button, no edit routing for drafts, no separate Drafts section.

**Decision**: Split the existing `listMyIdeas` data into two arrays in the component. Render a "Drafts" section (with Edit + Delete buttons) above the existing "Submitted Ideas" list. Delete triggers a confirmation dialog (shadcn/ui `AlertDialog`).

A dedicated `DraftEditForm.tsx` page reuses `IdeaForm.tsx` logic with pre-populated values and an additional `attachments_to_remove` tracking state.

---

## 2. Key Design Decisions Summary

| Decision | Chosen | Alternatives Rejected |
|----------|--------|----------------------|
| Draft creation API | `intent` field on existing `POST /ideas` | Separate endpoint |
| Draft update API | New `PATCH /ideas/{id}` multipart | Separate `POST /ideas/drafts/{id}` |
| Draft delete API | New `DELETE /ideas/{id}` submitter-only | Soft delete / archive |
| Updated_at tracking | New column + service-layer set | `status_changed_at` reuse |
| Admin/evaluator draft exclusion | Hardcoded `status != "draft"` filter | Optional query param |
| Frontend draft section | Separate section same page (no tabs) | Tab-based routing |
| Attachment removal during edit | `attachments_to_remove` JSON array in PATCH | Immutable draft attachments |
| Deletion confirmation | `AlertDialog` confirm before `DELETE` | Immediate / undo-toast |

---

## 3. New User Stories Required (Constitution Gate I)

Before implementation, three User Story files must be created in `specs/stories/`:

| ID | Title | Epic |
|----|-------|------|
| US-024 | Save Idea as Draft | EPIC-002 |
| US-025 | List and Manage Drafts | EPIC-002 |
| US-026 | Edit and Submit a Draft | EPIC-002 |

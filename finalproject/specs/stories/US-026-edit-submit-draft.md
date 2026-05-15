# User Story: Edit and Submit a Draft

**Story ID:** US-026  
**Epic:** EPIC-002 — Idea Submission & Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 4

---

## 1. Story ID and Title

**US-026 — Edit and Submit a Draft**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to reopen a saved draft, fill in the remaining fields, and submit it  
> so that my idea enters the evaluation workflow when I'm ready.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a submitter opens a draft, when the edit form loads, then all previously saved field values are pre-populated (title, description, category, extra fields, and attached files list).
- [ ] **AC-2:** Given a submitter edits a draft and clicks "Save Draft" again, when the save succeeds, then the draft's last-modified date is updated and the status remains "draft".
- [ ] **AC-3:** Given a submitter opens a draft, edits it, and clicks "Submit", when all required fields are valid, then the idea status changes to "submitted", it appears in the evaluator queue, and it is removed from the submitter's drafts list.
- [ ] **AC-4:** Given a submitter tries to submit a draft with missing required fields, when they click Submit, then inline validation errors are shown and the idea remains a draft.
- [ ] **AC-5:** Given a submitter wants to add more files to a draft, when they open the draft for editing, then the existing attached files are shown with a remove button (×) each, and they can add up to (5 minus existing count plus count of attachments marked for removal) additional files. Removed files are deleted from disk only after the draft save succeeds.

### Out of Scope for This Story
- Creating a new draft — covered by US-024.
- Listing or deleting drafts — covered by US-025.
- Reverting a submitted idea back to draft — explicitly forbidden (FR-009).

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `PATCH /ideas/{id}` (new) — owner check (403), draft-only guard (409), multipart; accepts all fields + `attachments_to_remove_json`; calls `update_idea()` first, then `delete_attachments()` after save succeeds to prevent data loss on validation failure
- `frontend/src/pages/submitter/DraftEdit.tsx` (new) — pre-populated edit form; category-change resets extra_fields
- Route `/submitter/drafts/:id/edit` → `DraftEdit` added to `App.tsx`
- `frontend/src/api/ideas.ts` — add `saveDraft(id, payload)` and `DraftSavePayload` interface

### Data / Schema Considerations
- `PATCH` enforces combined attachment count (existing − removed + new) ≤ 5.
- `update_idea()` sets `updated_at = datetime.utcnow()` on every save.
- When `intent="submit"`, full field validation is applied (same as `POST /ideas`); when `intent="draft"`, only title and category are required.

### Security Notes
- `PATCH /ideas/{id}` returns 403 if `idea.submitter_id != current_user.id`.
- `PATCH /ideas/{id}` returns 409 if `idea.status != "draft"` (submitted ideas cannot be edited back to draft).
- Attachment files are not deleted until after the DB update succeeds (transactional ordering to prevent orphaned disk state).

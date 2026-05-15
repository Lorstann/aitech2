# Feature Specification: Phase 4 — Draft Management

**Feature Branch**: `004-draft-management`
**Created**: 2026-05-15
**Status**: Planning
**Input**: User description: "Phase 4 — Draft Management: Save and edit ideas before submission."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Save Idea as Draft (Priority: P1)

A submitter fills in the idea form partially or fully and clicks "Save Draft" instead of "Submit". The idea is saved with status "draft" and the submitter is taken to a confirmation screen or back to their drafts list. The draft is not visible to evaluators or admins in their queues.

**Why this priority**: This is the core deliverable of Phase 4. All other draft stories depend on having a persisted draft. Without it, no other story in this phase has value.

**Independent Test**: Open the Submit Idea form, fill in title and description only (leave category default), click Save Draft. Navigate to My Ideas / Drafts. Confirm the draft appears with a "Draft" badge. Log in as an evaluator and confirm the draft does NOT appear in the evaluator queue.

**Acceptance Scenarios**:

1. **Given** a submitter is on the Submit Idea form, **When** they click "Save Draft" with title and a category selected (all other fields blank), **Then** the idea is saved with status "draft" and the submitter sees a success message or is redirected to their drafts list.
2. **Given** a submitter saves a draft, **When** an evaluator browses the idea list, **Then** the draft does not appear in the evaluator's queue.
3. **Given** a submitter saves a draft with attachments, **When** the draft is saved, **Then** the attached files are preserved and associated with the draft.
4. **Given** the Save Draft action fails due to a server error, **When** the error is returned, **Then** the form fields and attached files remain intact so the submitter can retry without re-entering data.

---

### User Story 2 — List and Manage Drafts (Priority: P1)

The submitter's My Ideas page shows drafts in a dedicated section or tab with a "Draft" status badge. Each draft shows title, last-modified date, and action buttons: "Edit" and "Delete".

**Why this priority**: Without visibility into saved drafts, save-as-draft has no user value. A submitter needs to be able to find and act on drafts they have previously saved.

**Independent Test**: Save two drafts. Navigate to My Ideas. Confirm both drafts appear under the Drafts section with "Edit" and "Delete" buttons and a last-modified timestamp. Delete one and confirm it is permanently removed from the list.

**Acceptance Scenarios**:

1. **Given** a submitter has 2 saved drafts, **When** they view the My Ideas page, **Then** both drafts are listed with a "Draft" badge, the draft title, and a last-modified date.
2. **Given** a submitter has a draft and some submitted ideas, **When** they view My Ideas, **Then** a "Drafts" section appears above the submitted ideas list, containing only draft entries with Edit and Delete buttons.
3. **Given** a submitter clicks "Delete" on a draft, **When** a confirmation dialog appears and they confirm, **Then** the draft is permanently removed and no longer appears in the list. If they cancel the dialog, the draft is unchanged.
4. **Given** a submitter has no drafts, **When** they view My Ideas, **Then** an empty-state message ("No drafts") is shown in the drafts section.

---

### User Story 3 — Edit and Submit a Draft (Priority: P1)

A submitter opens a saved draft, edits any fields (title, description, category, extra fields, attachments), and can either save the changes as a draft again or submit the idea. On submission, the idea transitions from "draft" to "submitted" status and enters the normal evaluation workflow.

**Why this priority**: The edit-and-submit path is the completion of the draft workflow. Without it, drafts are a dead end — the submitter can save but never progress their idea.

**Independent Test**: Save a draft with only a title. Reopen it. Fill in all required fields and add a file. Click Submit. Confirm the idea appears in the evaluator queue with status "submitted" and no longer appears in the submitter's drafts list.

**Acceptance Scenarios**:

1. **Given** a submitter opens a draft, **When** the edit form loads, **Then** all previously saved field values are pre-populated (title, description, category, extra fields, and attached files list).
2. **Given** a submitter edits a draft and clicks "Save Draft" again, **When** the save succeeds, **Then** the draft's last-modified date is updated and the status remains "draft".
3. **Given** a submitter opens a draft, edits it, and clicks "Submit", **When** all required fields are valid, **Then** the idea status changes to "submitted", it appears in the evaluator queue, and it is removed from the submitter's drafts list.
4. **Given** a submitter tries to submit a draft with missing required fields, **When** they click Submit, **Then** inline validation errors are shown and the idea remains a draft.
5. **Given** a submitter wants to add more files to a draft, **When** they open the draft for editing, **Then** the existing attached files are shown with a remove button (×) each, and they can add up to (5 minus existing count plus count of attachments marked for removal) additional files. Removed files are deleted from disk only after the draft save succeeds.

---

### Edge Cases

- What happens if a submitter tries to delete a draft that has associated attachments? Attachment files on disk and database rows must be cleaned up.
- What happens if a submitter removes an attachment from a draft and then the save fails? The file must not be deleted until the save is confirmed successful.
- What happens if a submitter submits a draft that has exactly 5 attachments and tries to add one more before submitting? The file count cap must be enforced on the edit form.
- What happens if two browser tabs have the same draft open simultaneously and both save? Last write wins; no conflict resolution is required.
- How does the system handle a draft whose `category` changes on edit — the extra fields from the old category should be cleared.

## Clarifications

### Session 2026-05-15

- Q: Can a submitter remove an existing attachment from a draft while editing it? → A: Yes — existing draft attachments can be removed; removed files are deleted from disk when the draft is saved.
- Q: What is the minimum field requirement to save a draft? → A: Title + category required; all other fields (description, expected impact, extra fields, attachments) are optional at draft-save time.
- Q: Does deleting a draft require a confirmation step? → A: Yes — a confirmation dialog must be shown before permanent deletion.
- Q: Is `updated_at` an existing field or does it require a new migration? → A: A new `updated_at` column is added to the Idea model via Alembic migration; it is populated on every save.
- Q: How are drafts visually distinguished from submitted ideas on My Ideas? → A: A dedicated "Drafts" section is displayed above the submitted ideas list on the same page (no tabs).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow submitters to create a draft with only title and category non-empty; all other fields (description, expected impact, extra fields, attachments) are optional at draft-save time.
- **FR-002**: System MUST persist drafts server-side, associated with the creating submitter's account.
- **FR-003**: Drafts MUST be excluded from all evaluator and admin idea listing and queue endpoints.
- **FR-004**: System MUST preserve all saved field values (title, description, category, expected impact, extra fields, and attachment references) when a draft is saved or re-saved.
- **FR-005**: System MUST display a dedicated "Drafts" section above the submitted ideas list on the submitter's My Ideas page, listing all drafts with title, last-modified date, and Edit/Delete action buttons.
- **FR-006**: System MUST present a confirmation dialog before permanently deleting a draft. On confirmation, the draft record and all associated attachment files (disk and database) MUST be removed.
- **FR-007**: System MUST pre-populate the edit form with all previously saved values when a submitter reopens a draft.
- **FR-008**: System MUST allow submitters to transition a draft to "submitted" status when all required fields are valid.
- **FR-009**: Submitted ideas MUST NOT be revertible to draft status.
- **FR-010**: Only the submitter who created a draft MUST be able to view, edit, or delete it; any other user receives a not-found or access-denied response.
- **FR-011**: The draft edit form MUST enforce the same attachment rules as the submission form (max 5 files, ≤10 MB each, supported types only), counting existing attachments toward the cap. Submitters MUST be able to remove existing attachments from a draft; removed files are deleted from disk and the database when the draft is saved.
- **FR-012**: System MUST update the draft's last-modified timestamp on every successful save.

### Key Entities

- **Draft (Idea with status "draft")**: An idea record with `status = "draft"`. Shares the existing Idea table with submitted ideas. Key attributes: `id`, `title`, `description`, `category`, `expected_impact`, `extra_fields`, `status`, `submitter_id`, `created_at`, `updated_at` (new column, set on every save). Not surfaced to evaluators or admins.
- **Attachment**: Already established in Phase 3. Attachments can be associated with drafts using the same model. Deleted when a draft is deleted.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Submitters can save a partial idea as a draft in under 10 seconds from clicking "Save Draft".
- **SC-002**: All previously saved draft field values are present and correctly pre-populated when the edit form loads.
- **SC-003**: Zero draft records appear in any evaluator or admin idea queue.
- **SC-004**: Submitters can complete the full edit-and-submit flow (open draft → fill fields → submit) in under 3 minutes.
- **SC-005**: Deleting a draft leaves no orphaned attachment files on disk or database rows.
- **SC-006**: A submitter who attempts to access another submitter's draft receives a not-found or forbidden response 100% of the time.

## Assumptions

- The `status` field on the existing Idea model is extended to include `"draft"` as a valid value (no new database table required).
- Saving a draft requires `title` and `category` to be non-empty; all other fields are optional at draft-save time. Required field validation for description, expected impact, and category-specific extra fields is enforced only at submit time.
- Attachments uploaded to a draft follow Phase 3 upload rules (PNG/JPG/PDF/DOCX, max 5 files, ≤10 MB each). Existing attachment files count toward the 5-file cap when the draft is edited.
- Deleting a draft also deletes all associated attachment files from disk and their database rows.
- A new `updated_at` column is added to the Idea model via a dedicated Alembic migration. It is populated with the current UTC timestamp on every draft save and on idea submission. It is distinct from `status_changed_at`, which tracks only status transitions.
- Drafts are **explicitly** excluded from all evaluator and admin idea listing endpoints via a hardcoded `Idea.status != 'draft'` filter added in T010. The admin `GET /ideas` endpoint currently returns all statuses with no implicit filtering; the exclusion must be applied in code.
- The existing `POST /ideas` multipart endpoint is reused for draft creation by adding an `intent` form field (`"draft"` or `"submit"`), avoiding a separate endpoint.
- Mobile responsiveness for the drafts section follows the existing My Ideas page layout patterns.

# Feature Specification: Phase 3 — Multiple File Attachments with Preview

**Feature Branch**: `feature/003-phase-3-multi-file-attachments`
**Created**: 2026-05-15
**Status**: Draft
**Input**: User description: "Phase 3 — Multiple File Attachments with Preview"

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Attach Multiple Files at Submission (Priority: P1)

A submitter fills in the idea submission form and needs to attach supporting documents. They can add up to 5 files of accepted types (PDF, PNG, JPG, DOCX) via a drop zone or file browser. Before submitting, they see an inline preview list with filename, size, a thumbnail (images) or type icon (PDF/DOCX), and a remove button per file. On submit, all files travel with the form in a single request.

**Why this priority**: This is the core deliverable of Phase 3. Without it, no other story in this phase has value. It directly replaces the existing single-file attachment behaviour.

**Independent Test**: Can be fully tested by opening the Submit Idea page, attaching 2–3 files of mixed types, verifying the preview list renders correctly, submitting, and confirming the files appear on the idea detail page.

**Acceptance Scenarios**:

1. **Given** a submitter is on the Submit Idea form, **When** they open the file picker and select 2 PNG images and 1 PDF, **Then** the drop zone shows a preview list with image thumbnails for the PNGs and a PDF icon for the PDF, each with the correct filename and formatted file size.
2. **Given** a submitter has 3 files in the preview list, **When** they click the × on the second file, **Then** that file is removed from the list and only 2 previews remain.
3. **Given** a submitter has a valid form with 3 attached files, **When** they click Submit, **Then** the idea is created and all 3 files are stored, and the submitter is redirected to their ideas list.
4. **Given** a submitter has already selected 5 files, **When** they attempt to add a 6th file, **Then** they are shown an inline message "Maximum 5 files allowed" and the 6th file is not added.
5. **Given** a submitter selects a file larger than 10 MB, **When** the file is added to the preview list, **Then** an inline error appears next to that file stating "File exceeds 10 MB limit" and the file is not queued for upload.
6. **Given** a submitter selects a file with an unsupported type (e.g., `.mp4`), **When** the file is added, **Then** an inline error appears "Unsupported file type. Allowed: PDF, PNG, JPG, DOCX" and the file is not queued.
7. **Given** a submitter has valid files in the preview list and clicks Submit, **When** the backend returns a validation error on a text field, **Then** the error is shown and the file preview list is unchanged so the submitter can correct the field and resubmit without re-selecting files.

---

### User Story 2 — View Attachments on Idea Detail (Priority: P2)

After an idea is submitted, both the submitter (on `/submitter/ideas/:id`) and the evaluator/admin (on `/evaluator/ideas/:id`) can see all attachments listed as cards, each showing the filename, file size, file type icon, and a download link. Clicking the download link delivers the file to the browser with the original filename.

**Why this priority**: Viewing and downloading submitted files is the expected read-side of the upload capability. Without it, reviewers cannot access evidence. It can be developed independently once the upload story is done.

**Independent Test**: Seed an idea with 2 pre-uploaded attachments in the database. Navigate to the idea detail pages for both submitter and evaluator roles and confirm all attachment cards render with correct metadata and working download links.

**Acceptance Scenarios**:

1. **Given** an idea has 3 attachments, **When** a submitter views that idea's detail page, **Then** they see 3 attachment cards each with filename, file size, and a download button.
2. **Given** an idea has 3 attachments, **When** an evaluator views that idea's detail page, **Then** they see the same 3 attachment cards with the same information and working download links.
3. **Given** a user clicks the download button for a DOCX attachment, **When** the download completes, **Then** the browser saves a file with the original filename and the correct DOCX content type.
4. **Given** an idea was submitted before Phase 3 (single legacy attachment), **When** either the submitter or evaluator views that idea's detail page, **Then** the legacy file is displayed as a single attachment card without errors.

---

### User Story 3 — Drag-and-Drop File Input (Priority: P3)

Submitters can drag files from their file manager directly onto the drop zone on the submission form. The same validation rules (type, size, count) apply as for click-to-browse selection.

**Why this priority**: Drag-and-drop is a usability enhancement on top of the core upload story. The form is fully functional without it; this story improves the interaction quality for power users.

**Independent Test**: Open the Submit Idea form in a desktop browser. Drag 2 valid files onto the drop zone. Confirm they appear in the preview list and can be submitted.

**Acceptance Scenarios**:

1. **Given** a submitter drags a valid PNG file over the drop zone, **When** they release it, **Then** the file appears in the preview list with a thumbnail and correct filename.
2. **Given** a submitter drags an invalid file type over the drop zone, **When** they release it, **Then** the drop zone shows the unsupported file type error and does not add the file to the preview list.
3. **Given** the drop zone already has 5 files, **When** a user drags an additional file, **Then** a "Maximum 5 files allowed" message is shown and the dragged file is rejected.

---

### Edge Cases

- What happens when a user submits with 0 files? → The idea is saved successfully; the attachment section on the detail page shows an empty state ("No attachments").
- What happens when two uploaded files have the same filename? → The backend disambiguates by appending a unique suffix (e.g., `report_1.pdf`, `report_2.pdf`) before storing.
- What happens when disk write fails mid-upload? → The request returns an error; no partial files are stored and the idea is not created.
- What happens when a network timeout occurs during upload of a large batch? → The browser shows an upload error; the file preview list is retained so the submitter can retry without re-selecting files.
- What happens when the total payload exceeds 25 MB even though each file is within 10 MB? → The system rejects the request before saving any files and returns an error identifying the total size violation.
- What happens when a file record exists in the database but the file has been deleted from disk? → The download endpoint returns 404 Not Found with a user-friendly error message; no server internals are exposed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001a**: The submission form MUST display a file drop zone that accepts files via click-to-browse.
- **FR-001b**: The submission form SHOULD also support drag-and-drop file input (implemented as US-023, Priority P3; implementing only P1+P2 does not violate this spec).
- **FR-002**: The system MUST allow a submitter to attach between 0 and 5 files per idea.
- **FR-003**: The system MUST accept only the following file types: PDF, PNG, JPG, DOCX. Validation MUST use MIME type, not file extension alone.
- **FR-004**: The system MUST reject any single file exceeding 10 MB and display an inline error message adjacent to the rejected file.
- **FR-005**: The system MUST reject a submission where the combined size of all files exceeds 25 MB and display a clear error message.
- **FR-006**: The submission form MUST display an inline preview list below the drop zone showing: filename, formatted file size, image thumbnail (PNG/JPG) or file-type icon (PDF/DOCX), and a remove (×) button per file.
- **FR-007**: Image thumbnails in the preview list MUST be generated client-side without a server request.
- **FR-008**: All attached files MUST be submitted together with the idea form fields in a single request.
- **FR-009**: The idea detail page (submitter view) MUST display all attachments as cards with: filename, file size, file type icon, and a download link.
- **FR-010**: The idea detail page (evaluator/admin view) MUST display the same attachment cards as the submitter view.
- **FR-011**: Clicking a download link MUST deliver the file to the browser with its original filename and correct MIME type in the Content-Disposition header.
- **FR-012**: An Alembic migration MUST drop the `UNIQUE(idea_id)` constraint on the `attachments` table to enable one-to-many attachments per idea. No data migration of a legacy column is required — the `attachment_path` column does not exist in the codebase; all pre-Phase-3 attachments are already stored in the `attachments` table via the Phase 1 single-upload endpoint.
- **FR-013**: The attachment list endpoint MUST return all attachments for an idea without performing N+1 database queries.
- **FR-014**: The download endpoint MUST require authentication. A submitter MUST only be able to download attachments belonging to their own ideas; any attempt to download another submitter's attachment MUST return 403 Forbidden. Evaluators and admins MUST be able to download any attachment.
- **FR-015**: If the idea submission request fails for any reason (client-side validation, backend validation error, or network error), the file preview list MUST be retained in its current state so the submitter can correct the error and resubmit without re-selecting files.
- **FR-016**: If the download endpoint is called for an attachment whose file no longer exists on disk, the endpoint MUST return 404 Not Found with a user-friendly error message and MUST NOT expose server path or internal error details.
- **FR-017**: The attachment list endpoint MUST return attachments ordered by creation timestamp ascending (upload order, oldest first). The frontend MUST render them in the order received.

### Key Entities

- **Attachment**: Represents a single uploaded file linked to one idea. Key attributes: unique identifier, idea reference, original filename, stored filename (disambiguated), file size in bytes, MIME content type, storage path on disk, creation timestamp.
- **Idea** (existing, extended): Now has a one-to-many relationship with Attachment. No column is added or removed from the Idea model — the `attachment_path` column does not exist; all attachments (pre- and post-Phase-3) live in the `attachments` table.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A submitter can attach, preview, and submit 5 files in a single form interaction without page reloads.
- **SC-002**: Image thumbnails appear in the preview list within 1 second of file selection, with no server requests made.
- **SC-003**: All attachment cards on the idea detail page load within 2 seconds of the page opening, regardless of the number of files attached.
- **SC-004**: 100% of ideas submitted before Phase 3 continue to display their legacy attachment without errors after the upgrade.
- **SC-005**: File downloads deliver the correct file content with the original filename on all supported browsers (Chrome, Firefox, Edge).
- **SC-006**: Invalid file type or size errors are surfaced inline within 500 ms of file selection — no server round-trip required.
- **SC-007**: A submitter requesting another submitter's attachment download receives a 403 Forbidden response; the file is not served.

## Clarifications

### Session 2026-05-15

- Q: Should the download endpoint require authentication and restrict access by ownership? → A: Authenticated + ownership-scoped — submitters can only download attachments on their own ideas; evaluators/admins can download any attachment.
- Q: How should legacy ideas with a single `attachment_path` value be handled? → A: No `attachment_path` column exists in the codebase (confirmed by research.md codebase audit). Pre-Phase-3 attachments are already stored in the `attachments` table via the Phase 1 upload endpoint. The only migration needed is dropping the `UNIQUE(idea_id)` constraint to enable one-to-many.
- Q: When submission fails (backend error), should selected files in the preview list be retained or cleared? → A: Retain — files stay in the preview list so the submitter can correct the error and resubmit without re-selecting files.
- Q: What should the download endpoint return if the file record exists in the DB but the file is missing from disk? → A: 404 Not Found with a user-friendly message.
- Q: In what order should attachments be displayed on the idea detail page and returned by the API? → A: Upload order, oldest first (insertion/creation timestamp ascending).

## Assumptions

- Users have modern desktop browsers supporting the File API and drag-and-drop (Chrome, Firefox, Edge latest two major versions).
- Local disk storage continues to be the file backend (per ADR-005); no cloud object storage is introduced in this phase.
- An Alembic migration will drop the `UNIQUE(idea_id)` constraint on the `attachments` table. The `attachment_path` column does not exist in the codebase — all pre-Phase-3 attachments are already stored in the `attachments` table via the Phase 1 upload API. After the migration, the table supports multiple attachments per idea.
- Authentication and RBAC are unchanged from Phase 1; file access permissions follow idea visibility rules (submitter sees own ideas' files; evaluators/admins see all).
- Mobile support (touch drag-and-drop) is a nice-to-have but not a P1 requirement for this phase.
- No antivirus scanning is performed on uploaded files.
- In-browser PDF preview is out of scope; a download link is sufficient.

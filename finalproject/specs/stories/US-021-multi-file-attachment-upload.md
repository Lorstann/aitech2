# User Story: Multi-File Attachment Upload

**Story ID:** US-021  
**Epic:** EPIC-002 — Idea Submission & Submitter Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 3

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Depends on US-006 (idea submission) being complete; independent of US-022/US-023.
     - [x] Negotiable   — Describes what (attach up to 5 files when submitting), not how (UI component and storage layout are negotiable).
     - [x] Valuable     — Asel can include supporting documents (PDFs, images) with her idea submission, improving evaluator context.
     - [x] Estimable    — Full-stack scope is clear: multipart POST, MIME validation, storage write, Attachment rows.
     - [x] Small        — Core multi-file upload (click-to-browse) is achievable in 2–3 developer-days.
     - [x] Testable     — Every AC has a concrete pass/fail outcome verifiable by automated or manual test.
-->

---

## 1. Story ID and Title

**US-021 — Multi-File Attachment Upload**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to attach up to 5 supporting files when submitting an idea  
> so that evaluators have the evidence and context they need to assess my proposal.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given an authenticated Submitter is on the "Submit Idea" page, when they attach between 1 and 5 files (each ≤ 10 MB, PNG/JPG/PDF/DOCX only) and submit, then all files are stored and linked to the idea; the 201 response confirms the idea was created.
- [ ] **AC-2:** Given a Submitter selects more than 5 files, when they attempt to submit, then an inline error appears stating "Maximum 5 files allowed" and the form is not submitted.
- [ ] **AC-3:** Given a Submitter selects a file that is not PNG, JPG, PDF, or DOCX, when they attempt to submit, then the backend rejects the individual file with HTTP 422 and a descriptive error message.
- [ ] **AC-4:** Given a Submitter selects a file larger than 10 MB, when they attempt to submit, then the backend rejects with HTTP 422 and a message "File exceeds 10 MB limit".
- [ ] **AC-5:** Given a Submitter submits an idea with no attachments, when the idea is created, then the idea is persisted normally with an empty attachments list.
- [ ] **AC-6:** Given a Submitter uploads 3 files, when the idea is created, then each file is stored at `{idea_id}/{uuid}-{filename}` under the configured upload path and an `Attachment` row exists for each.
- [ ] **AC-7:** Given a Submitter submits the form, when the attachments array contains an invalid file type among otherwise valid files, then the entire batch is rejected before the idea is created (no orphaned ideas).

### Out of Scope for This Story
- Drag-and-drop upload — handled by US-023.
- Viewing and downloading attachments post-submission — handled by US-022.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `POST /api/ideas` — changed to `multipart/form-data`; accepts `title`, `description`, `category`, `expected_impact`, `extra_fields_json`, and `attachments[]` (up to 5 files)
- Backend: `file_service.validate_all()` runs before idea creation to prevent orphaned ideas
- Frontend: `FileDropZone` component replaces the single `<input type="file">` in `IdeaForm.tsx`

### Data / Schema Considerations
- `attachments` table: `unique=True` on `idea_id` dropped (migration); `index=True` added
- `display_filename`: original sanitised filename, max 100 chars
- `storage_path`: relative path `{idea_id}/{uuid4}-{filename}` stored in DB
- Allowed MIME types (magic-byte detection): `image/jpeg`, `image/png`, `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`

### Edge Cases to Handle
- All-empty attachments list → idea created successfully, no Attachment rows created
- Total payload > 30 MB → Uvicorn `--limit-max-size 30000000` guards at server level
- File with spoofed Content-Type → `filetype` library detects real MIME from magic bytes

### Non-Functional Constraints
- NFR-P1: POST /api/ideas (with 5×2 MB attachments) must respond in ≤ 5 s at p95
- NFR-S3: MIME detection must use magic bytes, not client-supplied Content-Type
- Max 5 files per submission enforced both client-side and server-side

---

## 5. Estimation

**Story Points:** 5  
**Estimated Effort:** ~2–3 days  
**Confidence:** High  
**Sizing Notes:** Multipart migration of existing endpoint plus new validation/storage logic; complexity is medium-high due to transaction safety requirement.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Backend tests: valid multi-upload, >5 files, invalid MIME, oversized, empty list
- [ ] Frontend tests: FileDropZone renders, file selection, max-file guard
- [ ] Alembic migration committed and HEAD verified
- [ ] No new Ruff or ESLint errors introduced

---

## Revision History

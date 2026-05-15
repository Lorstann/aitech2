# User Story: Attach File to Idea Submission

**Story ID:** US-007  
**Epic:** EPIC-002 — Idea Submission & Submitter Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 2

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Can ship after US-006 (the ideas endpoint and table must exist); no dependency on any other EPIC-002 sibling.
     - [x] Negotiable   — Describes what (attaching an allowlisted file to an idea), not how (multipart vs. separate upload endpoint is negotiable).
     - [x] Valuable     — Asel can provide supporting documents so evaluators have full context — a key pain point for Marcus today.
     - [x] Estimable    — Multipart file upload + MIME validation + file storage is a well-understood pattern with clear scope.
     - [x] Small        — File input UI + upload endpoint + MIME check + storage fits comfortably in 2 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome, including file type and size boundary tests.
-->

---

## 1. Story ID and Title

**US-007 — Attach File to Idea Submission**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to attach one or more supporting files to my idea before submitting  
> so that evaluators have the full context — diagrams, data, or documents — needed to assess my idea fairly.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a Submitter is on the "Submit Idea" form, when they attach a file of an allowed type (PDF, DOCX, PNG, JPG, XLSX) that is 10 MB or smaller and submit the idea, then the file is stored and associated with the idea record, and the confirmation screen lists the filename as attached.
- [ ] **AC-2:** Given a Submitter attempts to attach a file larger than 10 MB, when they select the file, then the form immediately displays "File exceeds the 10 MB limit" and the file is not queued for upload.
- [ ] **AC-3:** Given a Submitter attempts to attach a file with a disallowed extension (e.g., `.exe`, `.zip`), when they select the file, then the form displays "File type not supported. Allowed types: PDF, DOCX, PNG, JPG, XLSX" and the file is rejected before upload.
- [ ] **AC-4:** Given a Submitter submits an idea without attaching any file, when the form is submitted, then the idea is created successfully — attachment is optional.
- [ ] **AC-5:** Given a file passes client-side validation but the server detects a MIME-type mismatch (e.g., a renamed `.exe` with a `.pdf` extension), when the server processes the upload, then the API returns a 422 error and the file is not stored.

### Out of Scope for This Story
- In-browser file preview (thumbnail or PDF viewer) — deferred to Phase 3 (Multi-Media Support).
- Attaching files to an already-submitted idea (post-submission edit) — deferred to Phase 4 (Draft Management).
- Multiple file attachment UI (drag-and-drop, bulk select) — basic multi-file input is acceptable in Phase 1; rich UI deferred to Phase 3.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `POST /api/ideas` (extended) or `POST /api/ideas/{id}/attachments` — accepts `multipart/form-data`; stores file and creates `attachments` record
- React component: file `<input type="file" multiple accept=".pdf,.docx,.png,.jpg,.xlsx">` added to `SubmitIdeaPage`
- Client-side pre-validation: check `file.size` and `file.name` extension before attaching

### Data / Schema Considerations
- `attachments` table: `id` (UUID), `idea_id` (FK → ideas.id), `filename` (original name), `stored_path` (server path or key), `mime_type`, `size_bytes`, `uploaded_at`
- File storage: local filesystem under `uploads/{idea_id}/` (Phase 1 default); path resolved from environment variable `UPLOAD_DIR`

### Edge Cases to Handle
- MIME-type sniffing server-side using `python-magic` or equivalent — do not trust the `Content-Type` header or file extension alone (NFR-S6)
- Concurrent uploads for the same idea — each file creates a separate `attachments` row; no race condition on idea record
- Disk quota / storage full — return 507 Insufficient Storage with a user-friendly message

### Non-Functional Constraints
- NFR-P3: File upload up to 10 MB must complete within 10 seconds on a 10 Mbps connection
- NFR-S6: Server must validate MIME type against allowlist; disallowed types must be rejected and not persisted
- NFR-S3: No executable or script file types may be stored; validation must occur server-side

### External Dependencies
- File storage path decision (US-007 is blocked until `UPLOAD_DIR` strategy is confirmed — EPIC-002 open question).

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~2 days  
**Confidence:** Medium  
**Sizing Notes:** Standard file upload pattern, but MIME-type server-side sniffing and storage path configuration add moderate uncertainty; sized at 2 pts assuming filesystem storage is confirmed.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: valid file types and sizes, oversized file (client + server), disallowed extension (client), MIME mismatch (server), no attachment (idea still submits)
- [ ] `attachments` table migration committed
- [ ] `UPLOAD_DIR` environment variable documented in deployment guide
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

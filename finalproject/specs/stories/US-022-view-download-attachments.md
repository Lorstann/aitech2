# User Story: View and Download Attachments

**Story ID:** US-022  
**Epic:** EPIC-002 — Idea Submission & Submitter Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 3

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Depends on US-021 (attachments stored); independent of US-023.
     - [x] Negotiable   — Describes what (list and download attachments on detail pages), not how (UI cards layout is negotiable).
     - [x] Valuable     — Both submitters and evaluators can review supporting files attached to an idea.
     - [x] Estimable    — Scope is clear: two new GET endpoints + AttachmentCard component in two detail pages.
     - [x] Small        — Backend + frontend changes achievable in 1–2 developer-days.
     - [x] Testable     — Every AC has a concrete pass/fail outcome verifiable by automated or manual test.
-->

---

## 1. Story ID and Title

**US-022 — View and Download Attachments**

---

## 2. User Story

> As **Asel — The Idea Submitter** and **Bekzod — The Evaluator**,  
> I want to see the list of files attached to an idea and download any of them  
> so that I can review supporting evidence without leaving the idea detail page.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given an authenticated user views an idea detail page, when the idea has attachments, then all attachment cards are displayed showing filename and file size; when no attachments exist, a "No attachments" message is shown.
- [ ] **AC-2:** Given an authenticated user clicks a download link on an attachment card, when the file exists on disk, then the file is streamed with `Content-Disposition: attachment; filename="{display_filename}"` and the correct MIME type.
- [ ] **AC-3:** Given a Submitter attempts to download an attachment belonging to another submitter's idea, when the request is made, then HTTP 403 is returned.
- [ ] **AC-4:** Given an attachment record exists but the file has been deleted from disk (stale), when the download endpoint is called, then HTTP 404 is returned (not 500).

### Out of Scope for This Story
- In-browser preview of images or PDFs — deferred to a future phase.
- Deleting individual attachments — deferred to a future phase.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /api/ideas/{idea_id}/attachments` — returns `List[AttachmentListItem]` ordered by `uploaded_at` ASC; authenticated + ownership-scoped
- `GET /api/attachments/{attachment_id}/download` — streams file with `Content-Disposition: attachment`; authenticated + ownership check
- Frontend: `AttachmentCard` component renders filename, size, and download link
- `AttachmentListItem` schema: `id, idea_id, display_filename, mime_type, file_size_bytes, uploaded_at, download_url`

### Data / Schema Considerations
- `download_url` is computed server-side as `/attachments/{id}/download` — not stored in DB
- Access control: submitter can only access their own idea's attachments; admin/evaluator can access any idea's attachments
- Ordering: attachments returned ordered by `uploaded_at` ASC

### Edge Cases to Handle
- Idea with 0 attachments → `GET /ideas/{id}/attachments` returns `[]` (200, not 404)
- File deleted from disk → 404 with detail "File not found on disk"
- Attachment ID not owned by requester (submitter) → 403

---

## 5. Estimation

**Story Points:** 3  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** Two new GET endpoints and a reusable AttachmentCard component in two detail pages — well-scoped work.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Backend tests: list endpoint, download endpoint, 403 ownership, 404 stale-file
- [ ] Frontend tests: AttachmentCard renders filename and size
- [ ] No new Ruff or ESLint errors introduced

---

## Revision History

# User Story: Submit Idea with Structured Fields

**Story ID:** US-006  
**Epic:** EPIC-002 — Idea Submission & Submitter Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 2

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Depends on EPIC-001 (authenticated user context) being done; independent of all EPIC-002 siblings.
     - [x] Negotiable   — Describes what (create a persisted idea from structured fields), not how (form layout and API shape are negotiable).
     - [x] Valuable     — Asel can for the first time submit an idea that is durably captured in the system with her identity attached.
     - [x] Estimable    — Full-stack scope is clear: React form + POST endpoint + SQLite ideas table.
     - [x] Small        — Multi-field form + validation + API + DB write is achievable in 2–3 developer-days.
     - [x] Testable     — Every AC has a concrete pass/fail outcome verifiable by automated or manual test.
-->

---

## 1. Story ID and Title

**US-006 — Submit Idea with Structured Fields**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to fill in and submit an idea form with a title, description, category, and expected impact  
> so that my innovation is captured in the system with my identity attached and immediately visible to evaluators.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given an authenticated Submitter is on the "Submit Idea" page, when they fill in all required fields (title, description, category, expected impact) and click "Submit", then the idea is persisted with a unique ID, a `created_at` timestamp, the submitter's user ID, and status "Submitted" — and the user is redirected to a confirmation screen showing the idea's ID.
- [ ] **AC-2:** Given a Submitter leaves one or more required fields empty, when they attempt to submit, then inline validation errors appear next to each empty field and no API call is made.
- [ ] **AC-3:** Given a Submitter submits a title exceeding 200 characters, when the form is submitted, then a field-level error appears stating "Title must be 200 characters or fewer" and the idea is not created.
- [ ] **AC-4:** Given the API returns a server error (5xx) during submission, when the error is received, then the form displays a dismissible banner "Something went wrong — please try again" and the user remains on the form with their input preserved.
- [ ] **AC-5:** Given an unauthenticated visitor navigates to the submission page, when the page loads, then they are redirected to the login page without seeing the form.

### Out of Scope for This Story
- File attachment — handled by US-007.
- Category field being dynamically driven by API — categories are a hardcoded enum in Phase 1; Admin-configurable categories deferred to Phase 2.
- Draft save before final submission — deferred to Phase 4 (Draft Management).

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `POST /api/ideas` — accepts `{ title, description, category, expected_impact }`, returns 201 with `{ id, status, created_at }` or 422 on validation failure
- React page: `SubmitIdeaPage` with controlled form; redirects to `/ideas/{id}/confirmation` on success
- React component: `ConfirmationBanner` or `/ideas/{id}/confirmation` page showing idea ID and "Your idea has been received" message

### Data / Schema Considerations
- `ideas` table: `id` (UUID), `title` (varchar 200), `description` (text), `category` (enum), `expected_impact` (text), `submitter_id` (FK → users.id), `status` (enum: submitted | under_review | accepted | rejected, default: submitted), `created_at`, `updated_at`
- Category enum (Phase 1 hardcoded): Process Improvement, Product Idea, Technology, Cost Saving, Other
- `status` defaults to `submitted` on creation; never accepted from client request

### Edge Cases to Handle
- Submitter submits the same idea title twice — allowed (no deduplication in Phase 1); two separate records are created
- Extremely long `description` or `expected_impact` — enforce server-side max length (e.g., 5,000 chars) to prevent DB bloat

### Non-Functional Constraints
- NFR-U2: Submission form must be completable within 5 minutes by a first-time user
- NFR-P1: POST /api/ideas must respond in ≤ 500 ms at p95
- NFR-S3: All inputs validated server-side via Pydantic; client-side validation is supplementary

### External Dependencies
- EPIC-001 (US-001, US-002) must be complete — submission requires an authenticated user ID for `submitter_id`.

---

## 5. Estimation

**Story Points:** 3  
**Estimated Effort:** ~2–3 days  
**Confidence:** High  
**Sizing Notes:** Multi-field form with server-side validation, ideas table creation, and a confirmation redirect — straightforward full-stack work, sized at 3 pts due to the breadth of fields and validation cases to test.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Unit tests: valid submission, missing fields, title too long, unauthenticated access
- [ ] Integration test: POST /api/ideas returns 201 with correct payload; 422 on invalid input
- [ ] `ideas` table migration committed and tested
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

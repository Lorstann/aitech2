# User Story: Record Accept or Reject Decision with Comment

**Story ID:** US-014  
**Epic:** EPIC-003 — Evaluation Workflow & Decision Management  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 3

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires US-013 (idea must be in Under Review state); the comment form and decision endpoint are independently buildable.
     - [x] Negotiable   — Describes what (final decision + mandatory comment), not how (inline form vs. modal, character limit is negotiable).
     - [x] Valuable     — Marcus can close the loop on an idea with a documented decision; Asel receives a concrete outcome and written reasoning for the first time.
     - [x] Estimable    — PATCH endpoint for terminal transition + evaluation comment persistence + React form is well-scoped.
     - [x] Small        — Decision form + comment field + PATCH endpoint + `evaluations` table write fits in 2 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome including the missing-comment unhappy path.
-->

---

## 1. Story ID and Title

**US-014 — Record Accept or Reject Decision with Comment**

---

## 2. User Story

> As **Marcus — The Innovation Evaluator**,  
> I want to accept or reject an idea and record a written rationale for my decision  
> so that the submitter receives documented feedback and the organisation has a permanent audit trail of every evaluation decision.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given Marcus is viewing an idea in "Under Review" status, when he selects "Accept" or "Reject", fills in an evaluation comment, and confirms, then the idea status changes to "Accepted" or "Rejected", the comment is persisted with Marcus's user ID and a timestamp, and the status badge updates on both the detail page and the dashboard list.
- [ ] **AC-2:** Given Marcus attempts to submit the decision form without entering an evaluation comment, when he clicks confirm, then the form displays "Evaluation comment is required" and the status change is not submitted to the API.
- [ ] **AC-3:** Given an idea is in "Submitted" status (not yet "Under Review"), when a request is made to transition it directly to "Accepted" or "Rejected", then the API returns 422 with `"detail": "Invalid status transition: idea must be Under Review before a final decision can be recorded"`.
- [ ] **AC-4:** Given an idea has already been "Accepted" or "Rejected" (terminal state), when Marcus views its detail page, then the accept/reject action controls are absent and the existing evaluation comment is displayed as read-only.
- [ ] **AC-5:** Given Marcus successfully records an accept/reject decision, when the page reloads, then the evaluation comment, Marcus's display name, and the decision timestamp are all visible in the "Evaluation History" section — confirming the data was persisted.

### Out of Scope for This Story
- Editing or deleting an evaluation comment after it has been saved — deferred to a post-Phase 1 admin story.
- Multiple evaluator comments per idea — Phase 1 supports one evaluation comment; multi-reviewer threads deferred to Phase 5.
- Submitter notification on decision — owned by EPIC-002 (US-010); this story creates the status change event that triggers US-010.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `PATCH /api/admin/ideas/{id}/status` (extended from US-013) — accepts `{ status: "accepted" | "rejected", comment: string (required for terminal transitions) }`
- `evaluations` table: `id` (UUID), `idea_id` (FK → ideas.id, unique — one evaluation per idea in Phase 1), `decision` (enum: accepted | rejected), `comment` (text, not null), `evaluator_id` (FK → users.id), `evaluated_at`
- React: `EvaluationDecisionForm` on `EvaluatorIdeaDetailPage` — radio or button group for Accept/Reject + textarea for comment + confirm button; only rendered when `status === "under_review"`

### Data / Schema Considerations
- `evaluations` table is created in this story; US-009 and US-012 already handle the case where this table/join returns null
- `idea.status` updated to terminal value in the same DB transaction as the `evaluations` insert — use a single transaction to prevent partial state
- Comment max length: 2,000 characters (enforced server-side via Pydantic)

### Edge Cases to Handle
- Transaction failure mid-write (e.g., DB error after status update but before evaluation insert) — wrap both writes in a single SQLite transaction; rollback on failure
- Comment containing HTML or script tags — sanitise server-side; store as plain text; render escaped in the UI
- Evaluator changes mind immediately after submitting — not supported in Phase 1; corrections require Admin action (deferred)

### Non-Functional Constraints
- NFR-P1: PATCH endpoint must respond in ≤ 500 ms at p95
- NFR-S3: Comment field must be sanitised server-side to prevent stored XSS — escape HTML on output in the React component
- NFR-S5: Only Evaluator/Admin role tokens may call this endpoint; Submitter returns 403

### External Dependencies
- US-013 must ship first — the idea must be in "Under Review" status before a final decision can be recorded.
- US-010 (EPIC-002): Notification is triggered by the status change produced here; no direct code dependency but end-to-end testing requires US-010.

---

## 5. Estimation

**Story Points:** 3  
**Estimated Effort:** ~2 days  
**Confidence:** High  
**Sizing Notes:** New `evaluations` table + transactional write + React decision form + state machine terminal transitions + comment sanitisation — slightly more complex than US-013 due to the new table, mandatory field, and transaction safety requirement.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: valid accept + comment → 200, data persisted; valid reject + comment → 200; missing comment → 422; invalid transition Submitted → Accepted → 422; terminal state shows read-only
- [ ] `evaluations` table migration committed; transaction safety verified
- [ ] Comment HTML-escape verified in React rendering
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

# User Story: Mark Idea as Under Review

**Story ID:** US-013  
**Epic:** EPIC-003 — Evaluation Workflow & Decision Management  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 3

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires US-012 (evaluator detail view) as the UI entry point; independent of US-014 and US-015.
     - [x] Negotiable   — Describes what (first status transition with timestamp), not how (button placement, confirmation modal is negotiable).
     - [x] Valuable     — Marcus can claim an idea for review, signalling to the submitter and other evaluators that it is being assessed — creating the first accountability record.
     - [x] Estimable    — PATCH endpoint + state machine validation for one transition + timestamp recording is well-scoped.
     - [x] Small        — One status transition + React button + status update in list and detail fits in 1–2 days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome including the invalid-transition unhappy path.
-->

---

## 1. Story ID and Title

**US-013 — Mark Idea as Under Review**

---

## 2. User Story

> As **Marcus — The Innovation Evaluator**,  
> I want to mark a submitted idea as "Under Review"  
> so that the submitter and other evaluators know I have taken ownership of the assessment and it is actively being worked on.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given Marcus is viewing a "Submitted" idea in the evaluator detail page, when he clicks "Mark as Under Review" and confirms, then the idea status changes to "Under Review", a `status_changed_at` timestamp is recorded, and the status badge on both the detail page and the evaluator dashboard list updates immediately.
- [ ] **AC-2:** Given an idea is already in "Under Review" status, when Marcus views its detail page, then the "Mark as Under Review" button is absent or disabled — preventing a redundant re-trigger.
- [ ] **AC-3:** Given an idea is in "Accepted" or "Rejected" status (a terminal state), when a request is made to transition it to "Under Review", then the API returns 422 Unprocessable Entity with `"detail": "Invalid status transition: cannot move from [current] to under_review"`.
- [ ] **AC-4:** Given a Submitter-role token is used to call the status-change endpoint, when the request is processed, then the server returns 403 Forbidden — only Evaluator/Admin roles may change idea status.
- [ ] **AC-5:** Given Marcus marks an idea as "Under Review", when the transition succeeds, then the `status_changed_at` timestamp is persisted and is retrievable via the idea detail API response — enabling turnaround time calculations for the PRD metric.

### Out of Scope for This Story
- Final accept/reject decision with evaluation comment — handled by US-014.
- Submitter notification triggered by this status change — owned by EPIC-002 (US-010, FR-10); this story creates the status change event that US-010 listens to.
- Assigning a specific evaluator to an idea — deferred to Phase 5 (Multi-Stage Review).

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `PATCH /api/admin/ideas/{id}/status` — accepts `{ status: "under_review" }`; validates transition server-side; records `status_changed_at`; returns updated idea object
- React: "Mark as Under Review" button on `EvaluatorIdeaDetailPage`; disabled/hidden when idea is not in `submitted` state
- State machine transitions allowed from `submitted`: → `under_review` only
- `status_changed_at` field added to `ideas` table (or `status_history` table if full audit trail is desired — team decision)

### Data / Schema Considerations
- Option A (simple): Add `status_changed_at` column to `ideas` table — overwritten on each transition; sufficient for Phase 1 turnaround metric
- Option B (audit trail): Create `status_history` table: `(id, idea_id, from_status, to_status, changed_by_user_id, changed_at)` — preferred if audit log is a near-term requirement; discuss with team
- `changed_by_user_id` should be recorded regardless of option chosen

### Edge Cases to Handle
- Concurrent evaluators both clicking "Mark as Under Review" on the same idea simultaneously — the second request should succeed idempotently (idea is already `under_review`; return 200 not 422)
- Missing `status` field in PATCH body — return 422 with `"detail": "status field is required"`

### Non-Functional Constraints
- NFR-P1: PATCH endpoint must respond in ≤ 500 ms at p95
- NFR-S5: Role check must be enforced server-side; Submitter token returns 403

### External Dependencies
- US-012 (evaluator detail view) must ship first to provide the action panel UI.
- US-010 (EPIC-002 notifications) hooks into the status-change event created here; coordinate to ensure the event is emitted after this story ships.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** Single-transition PATCH endpoint with state machine validation + timestamp recording + React button wiring; the main complexity is the concurrency edge case and the status history schema decision.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: valid transition Submitted → Under Review succeeds; already Under Review returns 200 idempotently; Accepted → Under Review returns 422; Submitter token returns 403; `status_changed_at` is persisted
- [ ] Schema decision (option A vs. B) documented and migration committed
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

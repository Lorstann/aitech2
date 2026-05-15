# User Story: View Idea Detail and Evaluator Feedback

**Story ID:** US-009  
**Epic:** EPIC-002 — Idea Submission & Submitter Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 2

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires US-008 (My Ideas list) to exist as the entry point; independent of US-010 (notifications).
     - [x] Negotiable   — Describes what (full idea detail including evaluator comment visible to submitter), not how (modal vs. dedicated page is negotiable).
     - [x] Valuable     — Asel can read the evaluator's reasoning for an Accept/Reject decision, closing the feedback loop that today leaves her with no information.
     - [x] Estimable    — GET by ID endpoint + React detail page with evaluator comment section is well-scoped.
     - [x] Small        — Detail page with all idea fields + optional evaluator comment fits in 1–2 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome, including the cross-user access control test.
-->

---

## 1. Story ID and Title

**US-009 — View Idea Detail and Evaluator Feedback**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to open any of my submitted ideas to see its full details and any evaluator feedback  
> so that I understand the reasoning behind the decision on my idea and can learn for future submissions.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given an authenticated Submitter clicks on an idea in their "My Ideas" list, when the detail page loads, then they see the idea's title, description, category, expected impact, submission date, current status, list of attached filenames, and — if present — the evaluator's comment.
- [ ] **AC-2:** Given an idea has not yet received an evaluation comment, when the Submitter views its detail page, then the evaluator feedback section displays "No feedback yet — check back after your idea has been reviewed" rather than an empty or broken section.
- [ ] **AC-3:** Given an idea has been accepted or rejected and an evaluator has left a comment, when the Submitter views the detail page, then the evaluator comment is displayed in full with the evaluator's display name and the date the comment was added.
- [ ] **AC-4:** Given Submitter A tries to access the detail page of an idea belonging to Submitter B (by guessing the idea's UUID in the URL), when the request is processed, then the server returns 403 Forbidden and the page shows an "Access denied" message.
- [ ] **AC-5:** Given an authenticated Submitter navigates to a detail page for an idea ID that does not exist, when the request is processed, then the server returns 404 and the page displays a "Idea not found" message with a link back to "My Ideas".

### Out of Scope for This Story
- Downloading or previewing attached files from the detail page — deferred to Phase 3 (Multi-Media Support).
- Editing the idea after submission — deferred to Phase 4 (Draft Management).
- The evaluator's ability to add or edit comments — owned by EPIC-003 (FR-08).

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /api/ideas/{id}` — returns full idea detail; server must verify `submitter_id = current_user.id` OR `current_user.role = admin` before returning
- Response shape: `{ id, title, description, category, expected_impact, status, created_at, updated_at, attachments: [{ filename, size_bytes }], evaluation: { comment, evaluated_by_name, evaluated_at } | null }`
- React page: `IdeaDetailPage` — route `/ideas/{id}`; reached from `MyIdeasPage`; evaluator comment section renders conditionally

### Data / Schema Considerations
- No new DB tables — joins `ideas`, `attachments`, and `evaluations` (created by EPIC-003); evaluations join may return null in Phase 1 until EPIC-003 ships
- Evaluator display name: `users.email` or a `display_name` field; confirm with team

### Edge Cases to Handle
- `evaluation` data not yet available (EPIC-003 not yet shipped) — the API must return `"evaluation": null` gracefully; the React detail page must handle null without crashing
- Idea ID is a valid UUID format but belongs to another user — server returns 403, not 404, to avoid confirming the ID exists

### Non-Functional Constraints
- NFR-P1: GET /api/ideas/{id} must respond in ≤ 500 ms at p95
- NFR-S5: Ownership check (`submitter_id = current_user.id`) must be enforced server-side; a Submitter must never receive another user's idea data regardless of URL manipulation

### External Dependencies
- US-008 (My Ideas list) must ship first to provide navigation to the detail page.
- EPIC-003 (Evaluation Workflow) creates the evaluation comment; this story must handle `null` evaluation gracefully before EPIC-003 ships.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** Read-only detail page with a join query and conditional evaluator comment section; the main complexity is the server-side ownership check and graceful null handling for the evaluation join.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: own idea detail renders fully; cross-user access returns 403; non-existent ID returns 404; null evaluation section renders "No feedback yet"
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

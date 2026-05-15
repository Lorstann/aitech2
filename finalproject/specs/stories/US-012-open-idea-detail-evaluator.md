# User Story: Open Full Idea Detail as Evaluator

**Story ID:** US-012  
**Epic:** EPIC-003 — Evaluation Workflow & Decision Management  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 3

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires US-011 (dashboard list) to exist as the entry point; independent of US-013, US-014, US-015.
     - [x] Negotiable   — Describes what (evaluator sees full idea content + evaluation action panel), not how (modal vs. page, tab layout negotiable).
     - [x] Valuable     — Marcus can read the complete submission context and attachments before deciding — eliminating the time spent chasing documents today.
     - [x] Estimable    — GET by ID endpoint already partially created in EPIC-002 (US-009); this story extends it with evaluator-specific action panel and attachment download.
     - [x] Small        — Evaluator detail view builds on the submitter detail from US-009; additional work is the action panel UI and attachment filename display. Fits in 1–2 days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome, including the role-based content difference test.
-->

---

## 1. Story ID and Title

**US-012 — Open Full Idea Detail as Evaluator**

---

## 2. User Story

> As **Marcus — The Innovation Evaluator**,  
> I want to open the full detail view of any submitted idea including its description, category, impact, and attached files  
> so that I have all the context I need to make an informed evaluation decision without leaving the portal.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given Marcus clicks on an idea in the evaluator dashboard, when the detail page loads, then he sees the idea title, description, category, expected impact, submitter name, submission date, current status, and the list of attached filenames with their sizes.
- [ ] **AC-2:** Given the idea has no attachments, when the detail page loads, then the attachments section displays "No files attached" rather than an empty or broken section.
- [ ] **AC-3:** Given the idea has an existing evaluation comment from a previous status change, when the detail page loads, then the comment is displayed in a read-only "Evaluation History" section showing the comment text, evaluator name, and date recorded.
- [ ] **AC-4:** Given a Submitter-role user attempts to access the evaluator detail URL for an idea they did not submit (e.g., `/admin/ideas/{id}`), when the request is processed, then the server returns 403 and the page displays "Access denied".
- [ ] **AC-5:** Given Marcus navigates to a detail URL for an idea ID that does not exist, when the request is processed, then the server returns 404 and the page displays "Idea not found" with a link back to the evaluator dashboard.

### Out of Scope for This Story
- Status transition controls (marking as Under Review, accepting, rejecting) — handled by US-013 and US-014; this story delivers the read-only detail view with an action panel placeholder.
- Downloading or previewing attached file content — deferred to Phase 3 (Multi-Media Support).
- Multiple evaluator comments / comment thread — Phase 1 supports one evaluation comment per idea; multi-comment threading deferred to a later phase.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /api/admin/ideas/{id}` — accessible to Evaluator/Admin role; returns full idea detail including `attachments` array and `evaluation` object (may be null)
- This extends the response from US-009's `GET /api/ideas/{id}` — the admin variant has no `submitter_id` ownership check; any Evaluator/Admin may access any idea
- React page: `EvaluatorIdeaDetailPage` — route `/dashboard/evaluate/ideas/{id}`; includes evaluation action panel section (buttons rendered but disabled until US-013/US-014 ship)
- Evaluation history section: renders `evaluation.comment`, `evaluation.evaluated_by_name`, `evaluation.evaluated_at` if not null

### Data / Schema Considerations
- No new DB tables — reads `ideas`, `attachments`, and `evaluations` tables (evaluations table created in US-014)
- If `evaluations` table does not yet exist (before US-014 ships), the join should return `null` gracefully via a LEFT JOIN

### Edge Cases to Handle
- Idea belongs to a deactivated submitter — still display; evaluators must be able to process all submitted ideas regardless of submitter account status
- Very long description or expected impact — use `overflow-y: auto` container with max height; do not truncate content

### Non-Functional Constraints
- NFR-P1: `GET /api/admin/ideas/{id}` must respond in ≤ 500 ms at p95
- NFR-S5: RBAC must ensure Submitter-role tokens return 403 on this endpoint (distinct from US-009 which checks ownership)

### External Dependencies
- US-011 (evaluator dashboard) must ship first to provide the navigation entry point.
- US-009 (submitter detail) may share API logic; coordinate with EPIC-002 team to avoid duplication.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** Largely parallels the submitter detail view (US-009) with different RBAC and an action panel placeholder; the additional work is the evaluator-specific route, role guard, and evaluation history section.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: evaluator opens any idea detail; Submitter token on admin route returns 403; non-existent ID returns 404; null evaluation renders "Evaluation History" section gracefully
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

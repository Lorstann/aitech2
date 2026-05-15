# User Story: Browse and Filter Ideas in Evaluator Dashboard

**Story ID:** US-011  
**Epic:** EPIC-003 — Evaluation Workflow & Decision Management  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 3

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Depends on EPIC-001 (Evaluator role token) and EPIC-002 (idea records to display); independent of all EPIC-003 siblings.
     - [x] Negotiable   — Describes what (filtered, paginated idea list for evaluators), not how (table vs. card layout, filter placement is negotiable).
     - [x] Valuable     — Marcus gains a single place to see all submitted ideas instead of chasing email threads — his core pain point.
     - [x] Estimable    — GET endpoint with query params + React dashboard page is well-scoped and well-understood.
     - [x] Small        — Paginated list + status filter + date sort fits in 2 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome including pagination boundary and role-restriction tests.
-->

---

## 1. Story ID and Title

**US-011 — Browse and Filter Ideas in Evaluator Dashboard**

---

## 2. User Story

> As **Marcus — The Innovation Evaluator**,  
> I want to view a paginated, filterable list of all submitted ideas on my evaluator dashboard  
> so that I can prioritise my review queue and quickly find ideas that need my attention.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given an authenticated Evaluator/Admin navigates to the evaluator dashboard, when the page loads, then they see a paginated list of all ideas (newest first by default), each row showing idea title, submitter name, category, submission date, and status badge.
- [ ] **AC-2:** Given the evaluator selects a status filter (e.g., "Submitted"), when the filter is applied, then the list updates to show only ideas with that status, and the page resets to page 1.
- [ ] **AC-3:** Given the evaluator clicks the "Submission Date" column header to sort ascending, when the sort is applied, then ideas are re-ordered with the oldest submission at the top.
- [ ] **AC-4:** Given there are more than 20 ideas matching the current filter, when the evaluator views the dashboard, then pagination controls are visible and navigating to page 2 loads the next set of up to 20 ideas without a full page reload.
- [ ] **AC-5:** Given an authenticated Submitter-role user navigates directly to the evaluator dashboard URL, when the page loads, then they receive a 403 response and see an "Access denied" message — the idea list is not rendered.

### Out of Scope for This Story
- Opening an idea's full detail — handled by US-012.
- Filtering by date range or text search — deferred to a post-Phase 1 enhancement.
- Real-time list refresh as new ideas are submitted — deferred to a post-Phase 1 story; manual page refresh is acceptable in Phase 1.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /api/admin/ideas` — query params: `status` (optional enum filter), `sort` (`created_at_asc` | `created_at_desc`, default `desc`), `page` (default 1), `page_size` (default 20)
- Response shape: `{ total, page, page_size, items: [{ id, title, submitter_name, category, created_at, status }] }`
- React page: `EvaluatorDashboard` — route `/dashboard/evaluate`; reuses `ProtectedRoute` with `role: admin` guard from US-004
- Status filter: dropdown or tab component; persists in URL query string for shareability

### Data / Schema Considerations
- No new DB tables — queries `ideas` table joined with `users` (for `submitter_name`); no `submitter_id` filter (evaluators see all ideas)
- Index required on `ideas(status, created_at DESC)` for performant filtered queries

### Edge Cases to Handle
- No ideas exist yet (fresh install) — render empty state: "No ideas have been submitted yet"
- Filter returns zero results — render "No ideas match the selected filter" with a "Clear filter" link
- `submitter_name` from deactivated user — still display; do not hide idea if submitter account is deactivated

### Non-Functional Constraints
- NFR-P1: `GET /api/admin/ideas` must respond in ≤ 500 ms at p95 under 100 concurrent users
- NFR-S5: RBAC enforced server-side — Submitter-role token returns 403 on this endpoint

### External Dependencies
- EPIC-001 (US-004, US-005): Evaluator role routing and server-side RBAC must be complete.
- EPIC-002 (US-006): Ideas must exist in the DB for meaningful testing; test with seed data if EPIC-002 is not yet deployed.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~2 days  
**Confidence:** High  
**Sizing Notes:** Paginated, filtered GET endpoint + React list page is a well-understood read-only slice; the main complexity is the DB index and ensuring the RBAC guard is correctly wired from EPIC-001.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: list returns all ideas for evaluator; status filter narrows results; Submitter token returns 403; pagination at boundary; empty state renders
- [ ] DB index on `(status, created_at DESC)` added to migration
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

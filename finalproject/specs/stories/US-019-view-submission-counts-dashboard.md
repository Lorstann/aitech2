# User Story: View Submission Counts by Status on Metrics Dashboard

**Story ID:** US-019  
**Epic:** EPIC-004 — Admin Panel & Metrics Dashboard  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 4

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires EPIC-002 (ideas exist to count); the aggregation endpoint and React dashboard page are independently buildable from US-016/017/018.
     - [x] Negotiable   — Describes what (counts by status displayed on a dashboard), not how (bar chart vs. stat cards, colour scheme is negotiable).
     - [x] Valuable     — Lena can see the innovation pipeline health at a glance and report submission volumes to leadership without manual spreadsheet compilation.
     - [x] Estimable    — Aggregation SQL query + React stat cards is well-understood read-only work with no complex business logic.
     - [x] Small        — One aggregation endpoint + React metrics page with 5 stat cards fits in 1–2 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome including the zero-submissions edge case.
-->

---

## 1. Story ID and Title

**US-019 — View Submission Counts by Status on Metrics Dashboard**

---

## 2. User Story

> As **Lena — The Portal Administrator**,  
> I want to view the total number of idea submissions and a breakdown by status on the Admin Metrics Dashboard  
> so that I can report on innovation pipeline health and immediately see whether ideas are accumulating in any one status.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given Lena navigates to the Admin Metrics Dashboard, when the page loads, then she sees five headline figures: Total Submissions, and counts for each status (Submitted, Under Review, Accepted, Rejected) — all accurate to the current database state at the time of page load.
- [ ] **AC-2:** Given a new idea is submitted after Lena has loaded the dashboard, when she manually refreshes the page, then the counts update to include the new submission — confirming the data is read from the database on each page load, not cached.
- [ ] **AC-3:** Given no ideas have been submitted yet (fresh installation), when Lena views the Metrics Dashboard, then all five counts display as 0 — no error or blank section is rendered.
- [ ] **AC-4:** Given Lena views the dashboard, when she looks at the status breakdown, then the sum of the four status counts equals the Total Submissions count — confirming no ideas are double-counted or omitted.
- [ ] **AC-5:** Given an Evaluator-role token is used to access the metrics endpoint, when the request is processed, then the server returns 403 — only Admin-role tokens may view the metrics dashboard.

### Out of Scope for This Story
- Average evaluation turnaround time — handled by US-020.
- Real-time auto-refreshing metrics (WebSocket or server-sent events) — deferred to a future phase; manual page refresh is acceptable in Phase 1.
- Filtering metrics by date range or department — deferred to a post-Phase 1 reporting story.
- Metrics export (CSV/Excel download) — out of scope per EPIC-004 Section 5.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /api/admin/metrics` — returns:
  ```json
  {
    "total_submissions": 42,
    "by_status": {
      "submitted": 10,
      "under_review": 8,
      "accepted": 20,
      "rejected": 4
    }
  }
  ```
- Query: single `SELECT status, COUNT(*) FROM ideas GROUP BY status` — no joins required; counts all ideas regardless of submitter
- React page: `AdminMetricsDashboard` — route `/admin/metrics`; renders 5 `StatCard` components (shadcn/ui `Card`); protected by `ProtectedRoute` with `role: admin`
- Navigation: link from the Admin Panel sidebar/nav added alongside "User Management"

### Data / Schema Considerations
- No new DB tables or columns — pure aggregation on `ideas.status`
- All four status values must appear in the response even if their count is 0 (handle in the service layer by initialising counts to 0 before the GROUP BY results are applied)

### Edge Cases to Handle
- Empty database (no ideas) — all counts return 0; no 404 or error
- Future status values added in later phases — the response shape should not break if an unexpected status value appears; log a warning and include it in `by_status` with its count

### Non-Functional Constraints
- NFR-P1: `GET /api/admin/metrics` must respond in ≤ 500 ms at p95 — a simple GROUP BY query is well within this target for Phase 1 volumes
- NFR-S5: Admin RBAC enforced server-side; Evaluator and Submitter tokens return 403

### External Dependencies
- EPIC-002 (US-006): Idea records must exist in the database for meaningful values; test with seed data if EPIC-002 has not yet shipped.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** Single aggregation query + React stat cards — the simplest story in EPIC-004; main effort is the React dashboard page layout and ensuring zero-count states render gracefully.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: correct counts returned for mixed-status dataset; zero-count state returns all statuses as 0; sum of by_status equals total; Evaluator token returns 403
- [ ] All four status keys present in response even when count is 0
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

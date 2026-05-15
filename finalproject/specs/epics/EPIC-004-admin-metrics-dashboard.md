# Epic: Admin Panel & Metrics Dashboard

**Epic ID:** EPIC-004  
**PRD Reference:** specs/prds/prd-innovatepam-portal.md  
**Owner:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** Backlog  
**Target Release:** Phase 1 — Q3 2026

---

## 1. Epic Title

**Admin Panel & Metrics Dashboard**

---

## 2. Description

This epic delivers the administrative control plane for the InnovatEPAM Portal — allowing Lena to manage user accounts, assign and change roles, and monitor the innovation pipeline through a read-only metrics dashboard showing submission volumes, status breakdowns, and average evaluation times. It directly addresses Lena's pain point of having no real-time visibility into submission volumes or evaluation backlog and the manual effort required to compile reports for senior leadership. It implements FR-11 and FR-12 from `prd-innovatepam-portal.md` and is the primary driver of the "admin evaluation backlog < 10% of open ideas" success metric.

---

## 3. Primary Persona

**Persona:** Lena — The Portal Administrator  
**Why they benefit:** Lena currently has no single place to manage users or view innovation metrics, requiring manual effort to compile reports; this epic gives her a self-service admin panel and a live dashboard so she can govern the programme and report to leadership without leaving the portal.

**Secondary Personas:**
- Marcus — The Innovation Evaluator — benefits indirectly when Lena promotes him to the Evaluator role or reassigns stalled reviews.
- Asel — The Idea Submitter — benefits indirectly when Lena ensures the evaluation backlog stays healthy.

---

## 4. Success Criteria

- [ ] FR-11 implemented: Lena can search for a user by name or email, view their current role, update their role (Submitter ↔ Admin/Evaluator), and deactivate their account; deactivated users receive a 401 on their next authenticated request.
- [ ] FR-12 implemented: The metrics dashboard displays total submission count, counts grouped by status (Submitted / Under Review / Accepted / Rejected), and average time from submission to first evaluation action — all accurate to within 1 minute of the current database state.
- [ ] PRD metric — Admin evaluation backlog < 10%: the dashboard highlights ideas open for > 5 business days, enabling Lena to take action before the backlog threshold is breached.
- [ ] PRD metric — Average idea evaluation turnaround time ≤ 5 business days by Q4 2026: the metrics dashboard surfaces the current rolling average so Lena can track progress against this target without manual calculation.
- [ ] NFR-P1 satisfied: All admin API endpoints (user list, user update, metrics) respond in ≤ 500 ms at p95 under 100 concurrent users.

---

## 5. Scope / Complexity

**Estimate:** M  
**Justification:** Two FRs covering a CRUD user-management interface, role-change and deactivation logic, and a read-only aggregation dashboard — well-understood CRUD patterns with a straightforward aggregation query, but requires careful permission checks so Admin endpoints cannot be accessed by Evaluator or Submitter roles.

### In Scope
- FR-11: User management — search, view, role assignment (Submitter / Admin/Evaluator), account deactivation
- FR-12: Admin metrics dashboard — total submissions, by-status breakdown, average evaluation turnaround time
- Enforcement: only Admin-role tokens may access FR-11 and FR-12 endpoints (server-side RBAC, building on EPIC-001)
- Deactivated user handling: active JWT tokens for deactivated users are rejected on next API call
- NFR-P1 (admin endpoints ≤ 500 ms at p95)

### Out of Scope
- Real-time push metrics or WebSocket-based dashboard updates — read-only polling is sufficient in Phase 1
- Metrics export (CSV/Excel) — deferred to a future release
- Configurable evaluation workflow settings (e.g., SLA thresholds) — deferred to Phase 5
- Password reset initiated by Admin on behalf of a user — deferred to a follow-on story post-Phase 1
- New user invitation by email — noted in UC-04 as an alternative flow; deferred to a post-Phase 1 story if capacity allows
- Audit log / activity history — deferred to a future release

---

## 6. Dependencies

| # | Dependency                                           | Type  | Status  | Owner           |
|---|------------------------------------------------------|-------|---------|-----------------|
| 1 | EPIC-001: User Authentication & Identity Management — Admin role, RBAC middleware, and user table must exist | Epic | Pending | EPIC-001 team  |
| 2 | EPIC-002 & EPIC-003: Idea Submission and Evaluation Workflow — idea records and status-change timestamps must be populated for metrics to be meaningful | Epic | Pending | EPIC-002/003 teams |

---

## 7. User Stories

| Story ID | Title                                                            | Status | Story File |
|----------|------------------------------------------------------------------|--------|------------|
| US-016   | Search and View Users in Admin Panel                             | To Do  | specs/stories/US-016-search-view-users-admin.md |
| US-017   | Change a User's Role                                             | To Do  | specs/stories/US-017-change-user-role.md |
| US-018   | Deactivate a User Account                                        | To Do  | specs/stories/US-018-deactivate-user-account.md |
| US-019   | View Submission Counts by Status on Metrics Dashboard            | To Do  | specs/stories/US-019-view-submission-counts-dashboard.md |
| US-020   | View Average Evaluation Turnaround Time on Metrics Dashboard     | To Do  | specs/stories/US-020-view-avg-turnaround-dashboard.md |

---

## Notes & Open Questions

- [ ] Should the metrics dashboard show organisation-wide totals only, or allow Lena to filter by department/team in Phase 1?
- [ ] Confirm whether a deactivated user's existing idea submissions should remain visible to evaluators or be hidden.

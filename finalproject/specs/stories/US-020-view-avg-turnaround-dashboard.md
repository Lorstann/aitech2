# User Story: View Average Evaluation Turnaround Time on Metrics Dashboard

**Story ID:** US-020  
**Epic:** EPIC-004 — Admin Panel & Metrics Dashboard  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 4

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires EPIC-003 (evaluations table and status_changed_at) and US-019 (metrics dashboard page to host the new stats); independently buildable once those data sources exist.
     - [x] Negotiable   — Describes what (avg turnaround in business days + overdue backlog %), not how (line chart vs. stat card, time period selector is negotiable).
     - [x] Valuable     — Lena can track the ≤ 5 business day PRD metric and the < 10% backlog metric from a single screen, replacing manual spreadsheet calculation.
     - [x] Estimable    — Business day aggregation reuses the utility from US-015; the query and React cards are well-scoped.
     - [x] Small        — Two new metric calculations + two new stat cards on the existing dashboard fits in 2–3 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome with explicit numeric boundary conditions.
-->

---

## 1. Story ID and Title

**US-020 — View Average Evaluation Turnaround Time on Metrics Dashboard**

---

## 2. User Story

> As **Lena — The Portal Administrator**,  
> I want the Admin Metrics Dashboard to show the average evaluation turnaround time and the percentage of open ideas that are overdue  
> so that I can track progress against the PRD targets (≤ 5 business days, < 10% backlog) without manually querying the database.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given at least one idea has reached a terminal status (Accepted or Rejected), when Lena views the Metrics Dashboard, then she sees an "Avg. Turnaround Time" figure showing the rolling average number of business days from `ideas.created_at` to `evaluations.evaluated_at`, rounded to one decimal place (e.g., "3.2 days").
- [ ] **AC-2:** Given no ideas have yet been decided (all still open), when Lena views the Metrics Dashboard, then the "Avg. Turnaround Time" card displays "No decisions yet" instead of 0 or NaN — distinguishing the zero-data case from a genuine zero-day turnaround.
- [ ] **AC-3:** Given there are open ideas (status `submitted` or `under_review`), when Lena views the Metrics Dashboard, then she sees an "Overdue Backlog %" figure showing the percentage of open ideas that have been open for more than 5 business days, expressed as a percentage rounded to one decimal place (e.g., "8.3%"), and the figure is highlighted in red if it is ≥ 10%.
- [ ] **AC-4:** Given all open ideas are within the 5-business-day SLA, when Lena views the dashboard, then "Overdue Backlog %" displays "0.0%" with no red highlight — confirming the threshold is met.
- [ ] **AC-5:** Given Lena refreshes the Metrics Dashboard after a new evaluation decision is recorded, when the page reloads, then the "Avg. Turnaround Time" figure updates to include the newly decided idea — confirming there is no stale cache.

### Out of Scope for This Story
- Filtering metrics by date range (e.g., "last 30 days") — deferred to a post-Phase 1 reporting story.
- Trend charts or time-series graphs — deferred to a post-Phase 1 visualisation story.
- KPI drill-down (e.g., clicking "Overdue Backlog %" to see the specific overdue ideas) — the evaluator dashboard (US-015) already surfaces individual overdue flags; an Admin drill-down is deferred.
- Metrics export — out of scope per EPIC-004 Section 5.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /api/admin/metrics` (extended from US-019) — add two fields to the existing response:
  ```json
  {
    "total_submissions": 42,
    "by_status": { ... },
    "avg_turnaround_business_days": 3.2,
    "overdue_backlog_pct": 8.3
  }
  ```
- `avg_turnaround_business_days`: `AVG(business_days(ideas.created_at, evaluations.evaluated_at))` over all ideas with a terminal status; `null` if no decided ideas (returned as `null` in JSON — React renders "No decisions yet")
- `overdue_backlog_pct`: `(count of open ideas where is_overdue = true) / (count of all open ideas) * 100`; uses the same business day logic as `app/utils/business_days.py` (US-015); `null` if no open ideas exist (render as "N/A" in React)
- React: two new `StatCard` components added to `AdminMetricsDashboard`; the overdue card applies a red text/border class when `overdue_backlog_pct >= 10`

### Data / Schema Considerations
- `evaluations.evaluated_at` (from US-014) is the end-time for turnaround calculation
- `ideas.created_at` is the start-time (time of original submission — consistent with the PRD metric definition: "time between `created_at` and first status change to Accepted/Rejected")
- Business day calculation reuses `calculate_business_days()` from `app/utils/business_days.py` — do not duplicate the logic
- For overdue backlog: reuse the same `is_overdue` logic from US-015 service layer; do not re-implement separately

### Edge Cases to Handle
- Division by zero for overdue backlog: if there are no open ideas, return `null` (renders as "N/A")
- `avg_turnaround_business_days` when some decided ideas have `evaluated_at` before `created_at` (data integrity issue) — log a WARNING and exclude those records from the average; do not raise an error
- Very large datasets: the business day calculation iterates per-idea; for Phase 1 volumes (< 1,000 ideas) this is acceptable; add a note to revisit with a DB-native calculation if volumes grow

### Non-Functional Constraints
- NFR-P1: The extended `GET /api/admin/metrics` must still respond in ≤ 500 ms at p95; verify that the business day iteration over ≤ 1,000 ideas is within budget
- NFR-S5: Admin RBAC still enforced; no change from US-019

### External Dependencies
- US-019 (submission counts dashboard) must ship first — this story extends that page and endpoint.
- EPIC-003 US-014 (`evaluations` table and `evaluated_at`) must be populated for meaningful turnaround data.
- EPIC-003 US-015 (`business_days.py` utility) should be reviewed for reuse — do not duplicate the business day function.

---

## 5. Estimation

**Story Points:** 3  
**Estimated Effort:** ~2–3 days  
**Confidence:** High  
**Sizing Notes:** Two new metric calculations with business day logic, null-state handling, and a conditional visual highlight — slightly more complex than US-019 due to the per-idea iteration and the two distinct null scenarios; reuse of `business_days.py` reduces risk.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: avg turnaround calculated correctly for known dataset; null returned when no decisions; overdue backlog % calculated correctly; 0.0% with no ideas > 5 days; red highlight at ≥ 10%; division-by-zero for zero open ideas returns null; data integrity guard for invalid timestamps
- [ ] `calculate_business_days()` reused from `app/utils/business_days.py` — no duplicate implementation
- [ ] Performance verified: endpoint responds in ≤ 500 ms with 1,000-idea seed dataset
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

# User Story: Surface Stale Ideas Overdue for Review

**Story ID:** US-015  
**Epic:** EPIC-003 — Evaluation Workflow & Decision Management  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 3

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires US-011 (dashboard list) as the UI host; independent of US-013 and US-014.
     - [x] Negotiable   — Describes what (visually flag stale ideas > 5 business days), not how (badge colour, tooltip wording is negotiable).
     - [x] Valuable     — Lena gains the ability to identify evaluation backlog at a glance and chase stalled reviews — directly tracking the PRD "backlog < 10%" success metric.
     - [x] Estimable    — Age calculation on the existing list endpoint + visual indicator in the React dashboard is well-scoped.
     - [x] Small        — Server-side age flag + React staleness badge fits comfortably in 1 developer-day; merge with US-011 would exceed 3 days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome with clear time-boundary conditions.
-->

---

## 1. Story ID and Title

**US-015 — Surface Stale Ideas Overdue for Review**

---

## 2. User Story

> As **Lena — The Portal Administrator**,  
> I want ideas that have been open (Submitted or Under Review) for more than 5 business days to be visually flagged in the evaluator dashboard  
> so that I can identify and chase stalled evaluations before the backlog threshold is breached.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given an idea has been in "Submitted" or "Under Review" status for more than 5 business days (calculated from `created_at` for Submitted, or `status_changed_at` for Under Review), when the evaluator dashboard loads, then that idea row displays a visible "Overdue" indicator (e.g., a red badge or warning icon) next to its status.
- [ ] **AC-2:** Given an idea has been open for exactly 5 business days or fewer, when the dashboard loads, then no "Overdue" indicator is shown for that idea.
- [ ] **AC-3:** Given an idea has been accepted or rejected (terminal status), when the dashboard loads, then no "Overdue" indicator is shown regardless of how long it took — only open ideas are flagged.
- [ ] **AC-4:** Given Lena applies the "Submitted" status filter on the dashboard, when the results load, then overdue ideas within that filtered set still display their "Overdue" indicator.
- [ ] **AC-5:** Given all open ideas are within the 5-business-day threshold, when the dashboard loads, then no "Overdue" indicators appear anywhere and no false positives are shown.

### Out of Scope for This Story
- Automated email alerts or escalation notifications for overdue ideas — deferred to a post-Phase 1 story.
- Configurable SLA threshold (currently hardcoded at 5 business days) — deferred to Phase 5 (Multi-Stage Review).
- The Admin metrics dashboard showing aggregate backlog percentage — owned by EPIC-004 (FR-12).

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /api/admin/ideas` (extended from US-011) — add `is_overdue: bool` field to each item in the response; computed server-side
- Staleness logic: `is_overdue = True` if `status in ("submitted", "under_review")` AND `age_in_business_days(reference_date, today) > 5`
- `reference_date` = `status_changed_at` if status is `under_review`, else `created_at` (i.e., time in current open state)
- Business day calculation: Mon–Fri, excluding weekends; public holiday exclusion is out of scope for Phase 1
- React: `EvaluatorDashboard` — add `OverdueBadge` component rendered conditionally when `item.is_overdue === true`

### Data / Schema Considerations
- No new DB columns required — `is_overdue` is computed at query time
- If performance is a concern with many ideas, the calculation can be pre-computed and cached; for Phase 1 volumes (< 1,000 ideas), on-the-fly calculation is acceptable

### Edge Cases to Handle
- Idea created on a Friday afternoon — business day count should not include the weekend; verify boundary with a test case (created Friday 17:00, checked Monday 09:00 = 0 business days elapsed)
- `status_changed_at` is null for ideas that have never transitioned — fall back to `created_at`
- Timezone handling — use UTC consistently for all timestamps; business day boundary is calculated in UTC

### Non-Functional Constraints
- NFR-P1: Adding `is_overdue` computation must not push `GET /api/admin/ideas` beyond the 500 ms p95 target; verify with the load test from US-011

### External Dependencies
- US-011 (evaluator dashboard list) must ship first; this story extends that endpoint and UI.
- US-013 (status transitions) must record `status_changed_at` — required for accurate Under Review age calculation.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** Business day age calculation is a small but edge-case-rich utility function; the React badge is trivial; the main effort is thorough testing of the date boundary conditions.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: idea > 5 business days open → `is_overdue: true`; idea ≤ 5 days → false; terminal status → false; Friday-created idea checked Monday → boundary verified; filter + overdue indicator coexist correctly
- [ ] Business day utility function has dedicated unit tests covering Mon–Fri boundary and weekend skip
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

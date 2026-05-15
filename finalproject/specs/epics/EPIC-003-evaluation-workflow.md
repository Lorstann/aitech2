# Epic: Evaluation Workflow & Decision Management

**Epic ID:** EPIC-003  
**PRD Reference:** specs/prds/prd-innovatepam-portal.md  
**Owner:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** Backlog  
**Target Release:** Phase 1 — Q3 2026

---

## 1. Epic Title

**Evaluation Workflow & Decision Management**

---

## 2. Description

This epic delivers the evaluator-facing dashboard and decision workflow that allows Marcus and other reviewers to discover all submitted ideas in one place, examine their full detail and attachments, progress them through the status lifecycle, and record a written rationale for each decision. It directly resolves Marcus's pain point of ideas arriving in inconsistent formats with no single view and no audit trail for decisions. It is the primary driver of the "average evaluation turnaround ≤ 5 business days" and "admin evaluation backlog < 10%" success metrics defined in `prd-innovatepam-portal.md`.

---

## 3. Primary Persona

**Persona:** Marcus — The Innovation Evaluator  
**Why they benefit:** Marcus currently receives ideas sporadically via email and spends significant time chasing context; this epic gives him a filterable dashboard of all submissions with complete detail and a structured workflow to record decisions and rationale in one place.

**Secondary Personas:**
- Lena — The Portal Administrator — gains visibility into the evaluation pipeline and can intervene on stalled reviews through the same dashboard.
- Asel — The Idea Submitter — indirectly benefits as her ideas receive structured, documented feedback instead of silence.

---

## 4. Success Criteria

- [ ] FR-07 implemented: An authenticated Evaluator/Admin can view a paginated list of all ideas, filtered by status (Submitted / Under Review / Accepted / Rejected) and sorted by submission date (default: newest first).
- [ ] FR-08 implemented: An Evaluator/Admin can transition an idea's status following the enforced lifecycle (Submitted → Under Review → Accepted / Rejected) and save an evaluation comment; invalid transitions (e.g., Submitted → Accepted, skipping Under Review) are rejected by the API.
- [ ] PRD metric — Average evaluation turnaround time: the system records `created_at` and each status-change timestamp, enabling calculation of time-to-first-action and time-to-decision.
- [ ] PRD metric — Admin evaluation backlog: the dashboard can surface ideas in Submitted/Under Review status older than 5 business days, enabling Lena to identify and chase stalled reviews.
- [ ] NFR-P1 satisfied: The idea list endpoint responds in ≤ 500 ms at p95 under 100 concurrent users (verified by load test).

---

## 5. Scope / Complexity

**Estimate:** M  
**Justification:** Two FRs spanning a paginated, filterable React dashboard, a FastAPI list endpoint with query parameters, a status-transition state machine, and evaluation comment persistence — straightforward domain logic but requires careful state-machine enforcement and performance validation.

### In Scope
- FR-07: Evaluator/Admin idea list — paginated, filterable by status, sortable by date
- FR-08: Idea detail view for evaluators — status transition controls and evaluation comment field
- Status lifecycle enforcement: Submitted → Under Review → Accepted / Rejected (server-side state machine)
- Evaluation comment storage and display in submitter view (consumed by EPIC-002 / FR-09)
- Timestamps recorded for each status transition (required for PRD turnaround metrics)
- NFR-P1 (list API ≤ 500 ms at p95 / 100 users)

### Out of Scope
- Multi-stage (4-stage) evaluation pipeline — deferred to Phase 5 (Multi-Stage Review)
- Blind / anonymous evaluation mode — deferred to Phase 6 (Blind Review)
- 1–5 dimensional scoring rubric — deferred to Phase 7 (Scoring System)
- Admin metrics dashboard (submission counts, average times) — owned by EPIC-004 (FR-12)
- User account management — owned by EPIC-004 (FR-11)
- Submitter notification on status change — owned by EPIC-002 (FR-10)

---

## 6. Dependencies

| # | Dependency                                        | Type  | Status  | Owner           |
|---|---------------------------------------------------|-------|---------|-----------------|
| 1 | EPIC-001: User Authentication & Identity Management — Evaluator/Admin role token required to access dashboard | Epic | Pending | EPIC-001 team  |
| 2 | EPIC-002: Idea Submission & Submitter Tracking — submitted ideas must exist in the database before the evaluation dashboard has data to display | Epic | Pending | EPIC-002 team  |

---

## 7. User Stories

| Story ID | Title                                              | Status | Story File |
|----------|----------------------------------------------------|--------|------------|
| US-011   | Browse and Filter Ideas in Evaluator Dashboard     | To Do  | specs/stories/US-011-browse-filter-evaluator-dashboard.md |
| US-012   | Open Full Idea Detail as Evaluator                 | To Do  | specs/stories/US-012-open-idea-detail-evaluator.md |
| US-013   | Mark Idea as Under Review                          | To Do  | specs/stories/US-013-mark-idea-under-review.md |
| US-014   | Record Accept or Reject Decision with Comment      | To Do  | specs/stories/US-014-record-evaluation-decision.md |
| US-015   | Surface Stale Ideas Overdue for Review             | To Do  | specs/stories/US-015-surface-stale-ideas.md |

---

## Notes & Open Questions

- [ ] Should multiple evaluators be able to add comments on a single idea in Phase 1, or is only one evaluator comment per idea required?
- [ ] Confirm whether "Under Review" status change should trigger a submitter notification (owned by EPIC-002 FR-10) — cross-epic coordination needed.

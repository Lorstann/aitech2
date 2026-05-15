# User Story: View List of My Submitted Ideas

**Story ID:** US-008  
**Epic:** EPIC-002 — Idea Submission & Submitter Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 2

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires US-006 to have shipped (ideas must exist to display); independent of US-007, US-009, US-010.
     - [x] Negotiable   — Describes what (a personal list of submitted ideas with status), not how (table vs. card layout is negotiable).
     - [x] Valuable     — Asel can see all her submissions and their current statuses in one place, eliminating the need to ask anyone.
     - [x] Estimable    — GET endpoint with submitter filter + React list page is a well-understood, well-scoped story.
     - [x] Small        — API endpoint + React list page with status badges fits in 1–2 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome including the isolation (no cross-user data) test.
-->

---

## 1. Story ID and Title

**US-008 — View List of My Submitted Ideas**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to see a list of all the ideas I have submitted along with their current status  
> so that I can track the progress of each submission without having to contact anyone.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given an authenticated Submitter navigates to "My Ideas", when the page loads, then they see a list of all ideas they have submitted, each showing the idea title, category, submission date, and current status badge (Submitted / Under Review / Accepted / Rejected).
- [ ] **AC-2:** Given a Submitter has not yet submitted any ideas, when they navigate to "My Ideas", then the page displays an empty state message ("You haven't submitted any ideas yet") with a prominent "Submit Your First Idea" call-to-action link.
- [ ] **AC-3:** Given Submitter A and Submitter B both have submitted ideas, when Submitter A views "My Ideas", then they see only their own ideas — Submitter B's ideas do not appear and are not accessible via the list.
- [ ] **AC-4:** Given a Submitter has submitted more than 20 ideas, when they view "My Ideas", then the list is paginated with a maximum of 20 ideas per page and pagination controls are visible.
- [ ] **AC-5:** Given an unauthenticated visitor navigates to the "My Ideas" URL directly, when the page loads, then they are redirected to the login page without seeing any idea data.

### Out of Scope for This Story
- Idea detail view with full description and evaluator comments — handled by US-009.
- Filtering or sorting the "My Ideas" list — deferred to a post-Phase 1 enhancement.
- Evaluator/Admin view of all ideas — owned by EPIC-003 (FR-07).

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /api/ideas/mine` — returns paginated list of ideas belonging to the authenticated user; query params: `page` (default 1), `page_size` (default 20)
- Response shape: `{ total, page, page_size, items: [{ id, title, category, created_at, status }] }`
- React page: `MyIdeasPage` — renders idea cards/rows with status badge component; includes empty state and pagination controls
- RBAC: endpoint accessible to Submitter and Admin/Evaluator roles (evaluators may also submit ideas)

### Data / Schema Considerations
- No new DB fields — queries `ideas` table filtered by `submitter_id = current_user.id`
- Status badge color mapping: Submitted → blue, Under Review → amber, Accepted → green, Rejected → red

### Edge Cases to Handle
- Submitter whose account was deactivated mid-session — the API JWT validation (US-005) handles this; `GET /api/ideas/mine` returns 401 if token is invalid
- Very large number of historical submissions (> 1,000) — pagination prevents N+1 rendering; ensure DB query uses `LIMIT`/`OFFSET` with index on `(submitter_id, created_at DESC)`

### Non-Functional Constraints
- NFR-P1: GET /api/ideas/mine must respond in ≤ 500 ms at p95 under 100 concurrent users
- NFR-S5: Server must enforce `submitter_id = current_user.id` filter server-side; client must not be able to request another user's ideas by passing a different ID

### External Dependencies
- US-006 must be complete so that idea records exist to display.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** Filtered GET endpoint + paginated React list is a straightforward read-only slice; the isolation requirement (no cross-user data) is enforced server-side and adds one important test case but no significant implementation complexity.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: list returns only own ideas; empty state renders correctly; pagination works at boundary (20 items); unauthenticated access redirects
- [ ] DB query verified to use index on `(submitter_id, created_at DESC)`
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

# User Story: Evaluator Filters Dashboard by Pipeline Stage

**Story ID:** US-024  
**Epic:** EPIC-003 — Evaluation Workflow  
**Created:** 2026-05-15  
**Status:** In Progress  
**Branch:** `005-multistage-review`

---

## 1. Story ID and Title

**[US-024] — Evaluator Filters Dashboard by Pipeline Stage**

---

## 2. User Story

> As an **evaluator**,  
> I want to **filter the idea queue by current pipeline stage and see a stage progress indicator per row**  
> so that **I can focus on ideas at the stage I am responsible for reviewing**.

---

## 3. Acceptance Criteria

- [x] **AC-1:** Given ideas at various pipeline stages, when the evaluator selects "Technical Review" from the stage filter, then only ideas with status `technical_review` are shown.
- [x] **AC-2:** Given an evaluator dashboard row where the idea is at stage 3 of 4, then the stage indicator shows 2 filled dots, 1 active dot, and 1 hollow dot.
- [x] **AC-3:** Given a legacy idea (status `submitted`, `under_review`, `accepted`, `rejected`), when it appears in the dashboard, then it shows its existing status text badge — no dot indicator — ensuring backward compatibility.
- [x] **AC-4:** Given an idea in `needs_revision` status in the evaluator dashboard, then it shows a "Needs Revision" badge and the stage-advance panel on its detail page is disabled.
- [x] **AC-5:** Given no filter selected, when the evaluator views the dashboard, then all non-draft ideas are shown (unchanged behaviour).

### Out of Scope for This Story
- Assigning specific evaluators to specific stages — out of scope for Phase 5.
- Bulk actions on filtered results — deferred.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /ideas?stage=<status>` — new optional query parameter
- `backend/app/routers/ideas.py` — add `stage: str | None = Query(None)` parameter
- `backend/app/services/idea_service.py` — `get_queue()` filter clause
- `frontend/src/pages/evaluator/Dashboard.tsx` — stage filter chip + StageProgress per row
- `frontend/src/api/ideas.ts` — forward `stage` query param

### Data / Schema Considerations
- No new schema changes; filters on existing `ideas.status` column
- TanStack Query key updated to `['ideas', { stage }]`

### Edge Cases to Handle
- Filter value not a known status → returns empty list (no 422; filters are advisory)
- `needs_revision` in filter → shows revision-requested ideas

---

## 5. Estimation

**Story Points:** 3  
**Estimated Effort:** ~1 day  
**Confidence:** High  
**Sizing Notes:** Backend is a single filter clause; frontend is a select control + column replacement.

# User Story: Evaluator Advances Idea Through Pipeline

**Story ID:** US-021  
**Epic:** EPIC-003 — Evaluation Workflow  
**Created:** 2026-05-15  
**Status:** In Progress  
**Branch:** `005-multistage-review`

---

## 1. Story ID and Title

**[US-021] — Evaluator Advances Idea Through Pipeline**

---

## 2. User Story

> As an **evaluator**,  
> I want to **record a stage review and advance an idea through the 4-stage pipeline**  
> so that **ideas are evaluated systematically before reaching a final approval decision**.

---

## 3. Acceptance Criteria

- [x] **AC-1:** Given an idea in `submitted` status, when an evaluator submits a stage-1 `/advance` POST with outcome `pass`, then the idea status changes atomically to `technical_review` and a stage_review row is recorded.
- [x] **AC-2:** Given an idea in `technical_review` status, when an evaluator submits a stage-2 review with outcome `feasible`, then the idea advances to `business_review`.
- [x] **AC-3:** Given an idea in `business_review` status, when an evaluator submits a stage-3 review with outcome `high_impact` or `low_impact`, then the idea advances to `final_review`.
- [x] **AC-4:** Given an idea in `final_review` status, when an admin submits a stage-4 review with outcome `accepted`, then the idea status becomes `approved`.
- [x] **AC-5:** Given an evaluator who has already recorded a stage-2 review on an idea, when the same evaluator submits another stage-2 review on the same idea, then the system returns HTTP 409.
- [x] **AC-6:** Given an idea in `technical_review` status, when an evaluator tries to submit a stage-3 review (skipping stage 2), then the system returns HTTP 422.

### Out of Scope for This Story
- Stage-4 reviews by evaluators (admin-only — US-022 handles admin rejection).
- Re-submission after `needs_revision` — deferred to a future phase.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /stages` — list all pipeline stages
- `POST /ideas/{idea_id}/advance` — submit a stage review and advance the idea
- `GET /ideas/{idea_id}/reviews` — list stage reviews for an idea
- `backend/app/services/stage_service.py` — `advance()` with STATUS_TO_STAGE state machine
- `frontend/src/components/shared/StageProgress.tsx` — reusable 4-dot progress indicator
- `frontend/src/pages/evaluator/IdeaDetail.tsx` — stage-aware review panel

### Data / Schema Considerations
- New tables: `pipeline_stages` (seeded), `stage_reviews` (UniqueConstraint on idea_id+stage_id+reviewer_id)
- `ideas.status` widened from VARCHAR(20) to VARCHAR(30) via Alembic migration

### Edge Cases to Handle
- Stage-4 attempted by evaluator → HTTP 403
- Advance on terminal state (`approved`, `rejected`) → HTTP 422
- Skip stage → HTTP 422
- Duplicate review by same evaluator → HTTP 409

### Non-Functional Constraints
- `POST /ideas/{id}/advance` ≤ 500 ms p95
- Status transition is atomic — no intermediate status while composing review

---

## 5. Estimation

**Story Points:** 8  
**Estimated Effort:** ~3–4 days  
**Confidence:** High  
**Sizing Notes:** Backend state machine + migration + evaluator frontend panel all included.

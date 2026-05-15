# User Story: Submitter Tracks Pipeline Progress

**Story ID:** US-023  
**Epic:** EPIC-002 — Idea Submission & Tracking  
**Created:** 2026-05-15  
**Status:** In Progress  
**Branch:** `005-multistage-review`

---

## 1. Story ID and Title

**[US-023] — Submitter Tracks Pipeline Progress**

---

## 2. User Story

> As a **submitter**,  
> I want to **see a read-only progress indicator showing which pipeline stage my idea is at**  
> so that **I can track its journey through evaluation without needing to contact an evaluator**.

---

## 3. Acceptance Criteria

- [x] **AC-1:** Given an idea that has passed Initial Screening, when the submitter opens the idea detail, then a 4-step progress bar shows stage 1 as completed (filled), stage 2 as active, and stages 3–4 as pending.
- [x] **AC-2:** Given an idea returned with `needs_revision`, when the submitter opens the idea detail, then a read-only informational panel shows the reviewer's comment and the stage at which revision was requested; no edit or resubmit action is available.
- [x] **AC-3:** Given an idea in `approved` status, when the submitter opens the idea, then all 4 steps are shown as completed and an "Approved for implementation" label is visible.
- [x] **AC-4:** Given a legacy idea (status `draft`, `submitted`, `under_review`, `accepted`, `rejected`), when the submitter opens the idea detail, then no pipeline progress indicator is shown — existing status display is unchanged.

### Out of Scope for This Story
- Submitter editing and resubmitting from `needs_revision` — deferred to a future phase.
- Push notifications on stage changes — out of scope for Phase 5.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /ideas/{id}/reviews` — used to populate stage history for the progress bar
- `frontend/src/components/shared/StageProgress.tsx` — reused here (read-only, no review panel)
- `frontend/src/pages/submitter/IdeaDetail.tsx` — add progress bar + needs_revision message

### Data / Schema Considerations
- Progress indicator is derived purely from `idea.status` + `StageReview[]` from `/reviews`
- No new fields on the `Idea` model required

### Edge Cases to Handle
- Ideas with no stage_reviews yet: all 4 dots hollow, no progress bar label shown
- Ideas in `rejected` from pipeline: show red dot at the rejecting stage

---

## 5. Estimation

**Story Points:** 3  
**Estimated Effort:** ~1 day  
**Confidence:** High  
**Sizing Notes:** Purely frontend; `StageProgress` component already exists from US-021.

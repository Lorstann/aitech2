# User Story: Evaluator Rejects or Returns Idea at Any Stage

**Story ID:** US-022  
**Epic:** EPIC-003 — Evaluation Workflow  
**Created:** 2026-05-15  
**Status:** In Progress  
**Branch:** `005-multistage-review`

---

## 1. Story ID and Title

**[US-022] — Evaluator Rejects or Returns Idea at Any Stage**

---

## 2. User Story

> As an **evaluator**,  
> I want to **record a rejection or revision-request outcome at any pipeline stage**  
> so that **unsuitable ideas are closed early and submitters receive actionable feedback**.

---

## 3. Acceptance Criteria

- [x] **AC-1:** Given an idea in `submitted` status, when an evaluator records outcome `reject_early` via a stage-1 `/advance` POST, then the idea status changes to `rejected` and no further advances are accepted.
- [x] **AC-2:** Given an idea in `technical_review` status, when an evaluator records outcome `needs_revision`, then the idea status changes to `needs_revision` and the submitter can see the reviewer comment.
- [x] **AC-3:** Given an idea in `needs_revision` status, when an evaluator calls `/advance`, then the system returns HTTP 422.
- [x] **AC-4:** Given an idea in `rejected` or `approved` status, when any user calls `/advance`, then the system returns HTTP 422.
- [x] **AC-5:** When recording a rejection or `needs_revision` outcome, a comment is required; submitting without a comment returns HTTP 422.
- [x] **AC-6:** An idea in `needs_revision` status displays a "Needs Revision" badge in the evaluator dashboard and shows a disabled advance panel with message "This idea is awaiting submitter action before it can be advanced."

### Out of Scope for This Story
- Re-submission / re-entry from `needs_revision` — deferred to a future phase.
- Email notifications on rejection — out of scope for Phase 5.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `POST /ideas/{idea_id}/advance` — `is_rejection` flag in `valid_outcomes` drives `rejected` transition; `needs_revision` is a named special case
- `frontend/src/pages/evaluator/IdeaDetail.tsx` — disabled panel for `needs_revision`
- `frontend/src/pages/evaluator/Dashboard.tsx` — "Needs Revision" amber badge

### Data / Schema Considerations
- `stage_service.advance()` checks `is_rejection` flag from loaded stage's `valid_outcomes` JSON
- `needs_revision` outcome: `is_rejection: false`, but transitions to `needs_revision` status (not `advances_to_status`)
- Comment required for rejection and `needs_revision` outcomes → validated in service before DB write

### Edge Cases to Handle
- `reject` at stages 2–4 → `rejected` (terminal)
- `needs_revision` only available at stage 2 — stage service validates outcome against stage's `valid_outcomes`
- Missing comment on rejection/needs_revision → HTTP 422

---

## 5. Estimation

**Story Points:** 5  
**Estimated Effort:** ~2 days  
**Confidence:** High  
**Sizing Notes:** Builds on US-021 infrastructure; primarily adds the `is_rejection` branch and frontend disabled-panel UI.

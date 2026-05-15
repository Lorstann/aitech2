# User Story: Category-Adaptive Idea Submission Form

**Story ID:** US-021
**Epic:** EPIC-002 — Idea Submission & Submitter Tracking
**Author:** InnovatEPAM Product Team
**Created:** 2026-05-15
**Status:** To Do
**Sprint / Iteration:** Sprint 3

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Depends on US-022 (backend extra_fields storage) being deployed; independently demonstrable once US-022 is done.
     - [x] Negotiable   — Describes dynamic form behaviour and display, not layout specifics or component library choices.
     - [x] Valuable     — Submitters can now provide richer, category-relevant context with their ideas without seeing irrelevant fields.
     - [x] Estimable    — Frontend-only scope: form watch/reset, Zod superRefine, conditional rendering, two detail-view updates.
     - [x] Small        — Achievable in 3–4 developer-days; no backend work required.
     - [x] Testable     — Every AC has a concrete pass/fail outcome verifiable by Vitest component tests or manual smoke test.
-->

---

## 1. Story ID and Title

**US-021 — Category-Adaptive Idea Submission Form**

---

## 2. User Story

> As **Asel — The Idea Submitter**,
> I want the submission form to show me relevant extra fields and guidance text the moment I pick a category
> so that I can provide the right supporting context for my idea without seeing fields that don't apply to me.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a Submitter opens the idea form with no category selected, when the page loads, then only the four core fields (title, description, category, expected impact) are visible and no guidance blurb is shown.

- [ ] **AC-2:** Given a Submitter selects "Cost Reduction", when the selection is made, then a guidance blurb and three optional numeric fields (estimated savings, payback period, implementation cost) appear below the core fields without any page reload.

- [ ] **AC-3:** Given a Submitter selects "Technology & Innovation", when they attempt to submit with the required `technology_stack` or `complexity` fields empty, then inline validation errors appear beside each empty required field and the form is not submitted.

- [ ] **AC-4:** Given a Submitter has entered values into "Process Improvement" extra fields, when they change the category to "Customer Experience", then all Process Improvement values are cleared and Customer Experience fields appear in their place.

- [ ] **AC-5:** Given a Submitter selects "Other", when the selection is made, then a single optional free-text field appears and the form can be submitted without filling it.

- [ ] **AC-6:** Given a Submitter submits a valid idea with category "Cost Reduction" and an estimated saving of 50 000 USD, when they open the saved idea detail, then the estimated saving value and all other submitted extra fields are displayed.

- [ ] **AC-7:** Given a Submitter views an idea they submitted in Phase 1 (no extra fields stored), when the idea detail loads, then the page displays normally with no errors or missing-field warnings.

- [ ] **AC-8:** Given an Evaluator opens an idea that has extra fields stored, when the idea detail loads, then a generic key–value list of the extra fields is displayed (e.g., "Technology Stack: React, Python"); the section is hidden when no extra fields are stored.

### Out of Scope for This Story

- Styled, per-category extra-field rendering in the Evaluator view — deferred to Phase 3.
- Admin idea-detail page — no such page exists in Phase 2; deferred.
- Editing extra fields after submission — deferred to Phase 4.
- Draft saving of partially completed extra fields — deferred to Phase 4.

---

## 4. Technical Notes

### Relevant Components / Files

- `frontend/src/pages/submitter/IdeaForm.tsx` — `watch("category")`, `useEffect` + `resetField`, `z.superRefine`, conditional JSX groups, `CATEGORY_GUIDANCE` blurb
- `frontend/src/pages/submitter/IdeaDetail.tsx` — `<ExtraFieldsDisplay>` for submitted extra-field values
- `frontend/src/pages/evaluator/IdeaDetail.tsx` — `<ExtraFieldsDisplay>` generic k/v (AC-8)
- `frontend/src/components/ExtraFieldsDisplay.tsx` — shared component; hides when `extra_fields` is empty
- `frontend/src/config/extraFieldLabels.ts` — `EXTRA_FIELD_LABELS` and `CATEGORY_GUIDANCE` constants
- `frontend/src/api/ideas.ts` — `extra_fields: Record<string, unknown>` field on idea response types

### Dependency

US-022 must be complete (backend accepts and stores `extra_fields`) before this story's AC-6 and AC-8 can be fully verified end-to-end.

### Test Coverage

Vitest tests required for AC-1 through AC-5 (IdeaForm component), AC-6/AC-7 (IdeaDetail rendering), and AC-8 (ExtraFieldsDisplay). See tasks T021–T023.

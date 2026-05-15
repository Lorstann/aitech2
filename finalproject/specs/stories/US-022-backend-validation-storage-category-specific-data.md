# User Story: Backend Validation and Storage of Category-Specific Idea Data

**Story ID:** US-022
**Epic:** EPIC-002 — Idea Submission & Submitter Tracking
**Author:** InnovatEPAM Product Team
**Created:** 2026-05-15
**Status:** To Do
**Sprint / Iteration:** Sprint 3

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Fully testable via API alone (curl / pytest) with no frontend required.
     - [x] Negotiable   — Describes validation contract and storage behaviour, not the Pydantic model names or migration tooling.
     - [x] Valuable     — Ensures extra-field data is trustworthy and durable; enables evaluators to act on reliable category context.
     - [x] Estimable    — Clear scope: 1 migration, 1 new schema file, 2 service edits, integration tests.
     - [x] Small        — Backend-only, achievable in 2–3 developer-days.
     - [x] Testable     — Every AC maps directly to an HTTP request/response pair verifiable by pytest.
-->

---

## 1. Story ID and Title

**US-022 — Backend Validation and Storage of Category-Specific Idea Data**

---

## 2. User Story

> As **the InnovatEPAM system**,
> I want to validate and store category-specific extra fields alongside each idea submission
> so that extra-field data is trustworthy, backward-compatible with Phase 1 ideas, and always available in read responses.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a `POST /ideas` request with category "Technology & Innovation" and `extra_fields` missing the required `technology_stack` key, when the request is processed, then the server returns 422 with an error identifying the missing field.

- [ ] **AC-2:** Given a `POST /ideas` request with category "Cost Reduction" and `extra_fields.payback_period_months` set to 150 (out of the 1–120 range), when the request is processed, then the server returns 422 with a range-constraint error.

- [ ] **AC-3:** Given a `POST /ideas` request where `extra_fields` contains keys not defined for the chosen category, when the request is processed, then unknown keys are silently stripped and the idea is saved with only the recognised fields.

- [ ] **AC-4:** Given a `GET /ideas/{id}` request for any idea regardless of when it was submitted (Phase 1 or Phase 2), when the response is returned, then the `extra_fields` key is always present and is a JSON object (never `null`; empty object `{}` for Phase 1 ideas).

- [ ] **AC-5:** Given a `GET /ideas/mine` request, when the response is returned, then each idea in the paginated list includes its `extra_fields` object.

### Out of Scope for This Story

- Editing or patching `extra_fields` after submission — deferred to Phase 4.
- Per-category rendered display in the frontend — covered by US-021.
- Admin-configurable category definitions — future phase.

---

## 4. Technical Notes

### Relevant Endpoints / Files

- `POST /ideas` — `extra_fields` optional field added to request body; per-category Pydantic validation applied; 422 on constraint violation
- `GET /ideas/{id}`, `GET /ideas/mine`, `GET /ideas` — `extra_fields` always present in response
- `backend/app/schemas/extra_fields.py` — new file: six per-category Pydantic v2 models + `validate_extra_fields(category, raw)` dispatcher
- `backend/app/models/idea.py` — `extra_fields` JSON column (SQLAlchemy `JSON` type, nullable)
- `backend/alembic/versions/<rev>_add_extra_fields_to_ideas.py` — additive migration; no destructive change to existing rows
- `backend/app/schemas/idea.py` — `IdeaCreateRequest.extra_fields`, `IdeaDetailResponse.extra_fields`, `IdeaListItem.extra_fields`
- `backend/app/services/idea_service.py` — calls `validate_extra_fields`; coerces `None → {}` on read

### Data Constraints

See `specs/002-phase-2-smart-forms/data-model.md` for the complete per-category field table with types, required flags, and range constraints.

### Migration Safety

The Alembic migration is additive only (`ADD COLUMN extra_fields JSON NULL`). All existing Phase 1 rows default to `NULL`, which the API layer coerces to `{}` on every read response — no data loss, no backward-compatibility break.

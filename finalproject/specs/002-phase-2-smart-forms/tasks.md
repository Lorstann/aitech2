# Tasks: Phase 2 Smart Submission Forms — InnovatEPAM Portal

**Input**: Design documents from `specs/002-phase-2-smart-forms/`
**Prerequisites**: plan.md ✅ · spec.md ✅ · research.md ✅ · data-model.md ✅ · contracts/rest-api.md ✅ · quickstart.md ✅

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[US1]**: User Story 1 — Category-Adaptive Idea Submission Form (P1)
- **[US2]**: User Story 2 — Backend Validation and Storage of Category-Specific Data (P2)
- Foundation tasks carry no story label

---

## Phase 1: Setup

**Purpose**: Alembic migration — required before any model or service work begins

- [X] T001 Create Alembic migration `add_extra_fields_to_ideas` in `backend/alembic/versions/` — add nullable `JSON` column `extra_fields` to the `ideas` table; apply with `alembic upgrade head`

**Checkpoint**: `alembic upgrade head` completes without error; `PRAGMA table_info(ideas)` shows `extra_fields` column

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database model update and per-category validation schema — MUST complete before either user story implementation can begin

⚠️ **CRITICAL**: US1 and US2 both depend on T002 and T003. No user story work starts until this phase is done.

- [X] T002 [P] Add `extra_fields: Mapped[dict | None]` column (SQLAlchemy `JSON` type, `nullable=True`) to `Idea` model in `backend/app/models/idea.py`
- [X] T003 [P] Create `backend/app/schemas/extra_fields.py` — six Pydantic v2 models (`CostReductionExtra`, `ProcessImprovementExtra`, `CustomerExperienceExtra`, `TechnologyInnovationExtra`, `PeopleCultureExtra`, `OtherExtra`) each with `model_config = {"extra": "ignore"}`, plus dispatcher `validate_extra_fields(category: str, raw: dict) -> dict` that calls `model_validate(raw)` and returns `model_dump(exclude_none=True)`; see constraints in `data-model.md`

**Checkpoint**: `python -c "from app.schemas.extra_fields import validate_extra_fields; print(validate_extra_fields('Other', {}))"` prints `{}`

---

## Phase 3: User Story 2 — Backend Validation and Storage (Priority: P2)

**Goal**: `POST /ideas` accepts, validates, and stores `extra_fields`; all idea-read endpoints return `extra_fields: {}` for every idea including Phase 1 rows

**Independent Test**: `POST /ideas` (T&I category, missing `technology_stack`) → 422; `POST /ideas` (all required fields) → 201 with `extra_fields` in body; `GET /ideas/{id}` for a Phase 1 idea → `"extra_fields": {}`

### Implementation for User Story 2

- [X] T004 [P] [US2] Add `extra_fields: dict[str, Any] | None = None` to `IdeaCreateRequest` in `backend/app/schemas/idea.py` (import `Any` from `typing`)
- [X] T005 [P] [US2] Add `extra_fields: dict = Field(default_factory=dict)` to `IdeaDetailResponse` and `IdeaListItem` in `backend/app/schemas/idea.py`
- [X] T006 [US2] Update `create_idea` in `backend/app/services/idea_service.py`: call `validate_extra_fields(data.category, data.extra_fields or {})` after category check, catch `pydantic.ValidationError` and re-raise as `HTTPException(422)` with field-level detail, store the returned clean dict in `idea.extra_fields`
- [X] T007 [US2] Update read paths in `backend/app/services/idea_service.py`: in `get_idea_detail` and `list_mine`, coerce `idea.extra_fields = None` to `{}` before constructing response objects so all Phase 1 rows return `"extra_fields": {}`
- [X] T008 [US2] Extend `backend/tests/integration/test_idea_routes.py` with integration tests covering all five US2 acceptance criteria: (1) T&I missing `technology_stack` → 422; (2) Cost Reduction `payback_period_months=150` → 422; (3) unknown key stripped, idea saved; (4) `GET /ideas/{id}` always includes `extra_fields` key; (5) `GET /ideas/mine` each item includes `extra_fields`

**Checkpoint**: `pytest tests/integration/test_idea_routes.py -v` — all existing + new tests pass; `ruff check .` — 0 errors

---

## Phase 4: User Story 1 — Category-Adaptive Idea Submission Form (Priority: P1)

**Goal**: The idea form renders category-specific fields and guidance text instantly on category select, enforces required fields client-side, clears values on category change, and all detail views display stored extra fields

**Independent Test**: Open form → select "Technology & Innovation" → confirm guidance + 3 fields appear instantly → submit without `technology_stack` → inline error → fill all → submit → Submitter detail shows extra fields → Evaluator detail shows generic k/v list

### Implementation for User Story 1

- [X] T009 [P] [US1] Add `extra_fields: Record<string, unknown>` field to the idea response type in `frontend/src/api/ideas.ts` (both list item and detail response shapes)
- [X] T010 [P] [US1] Create `frontend/src/config/extraFieldLabels.ts` — export `EXTRA_FIELD_LABELS: Record<string, string>` mapping each snake_case key to a human-readable label (e.g., `"technology_stack" → "Technology Stack"`) and export `CATEGORY_GUIDANCE: Record<string, string>` with one ≤ 2-sentence guidance string per category
- [X] T011 [P] [US1] Create `frontend/src/components/ExtraFieldsDisplay.tsx` — accepts `extraFields: Record<string, unknown>` prop; renders a `<dl>` description list using `EXTRA_FIELD_LABELS` for key display (title-case fallback for unknown keys); renders nothing when `extraFields` is empty
- [X] T012 [US1] Extend the Zod schema in `frontend/src/pages/submitter/IdeaForm.tsx`: add optional per-category extra-field definitions at the top level (`estimated_savings_usd`, `payback_period_months`, `implementation_cost_usd`, `affected_team`, `time_saved_hours_per_week`, `involves_automation`, `customer_segment`, `satisfaction_metric`, `urgency`, `technology_stack`, `complexity`, `requires_external_expertise`, `affected_employee_group`, `hr_sub_category`, `scope`, `additional_context`) and add `z.superRefine` that reads the `category` value and enforces required-field rules and numeric ranges per category per `data-model.md`
- [X] T013 [US1] Implement dynamic field rendering in `frontend/src/pages/submitter/IdeaForm.tsx`: **first** replace the existing `CATEGORIES` constant with the six canonical values (`'Cost Reduction'`, `'Process Improvement'`, `'Customer Experience'`, `'Technology & Innovation'`, `'People & Culture'`, `'Other'`) to match backend `VALID_CATEGORIES`; then use `watch("category")` to conditionally render the matching extra-field JSX group below the category selector; render the `CATEGORY_GUIDANCE` string above each group; use shadcn/ui `Input`, `Select`, and `Checkbox` components for number, enum, and boolean fields respectively
- [X] T014 [US1] Add `useEffect` watching `category` to `frontend/src/pages/submitter/IdeaForm.tsx`: on change call `resetField` for every extra-field key (`{ defaultValue: undefined }`); update `mutationFn` to collect all rendered extra-field values into an `extra_fields` object and include it in the `POST /ideas` request body
- [X] T015 [US1] Update `frontend/src/pages/submitter/IdeaDetail.tsx` to render `<ExtraFieldsDisplay extraFields={idea.extra_fields ?? {}} />` below the core fields section; section header "Additional Details" hidden when empty
- [X] T016 [US1] Update `frontend/src/pages/evaluator/IdeaDetail.tsx` to render `<ExtraFieldsDisplay extraFields={idea.extra_fields ?? {}} />` in the idea detail panel (FR-P2-012); section header "Submitted Details" hidden when empty

### Tests for User Story 1 (Constitution Principle IV — required)

> Write tests after T011–T016 are implemented; ensure they pass before marking Phase 4 done.

- [X] T021 [P] [US1] Write Vitest component tests for `ExtraFieldsDisplay` in `frontend/src/test/ExtraFieldsDisplay.test.tsx`: empty `extra_fields` renders nothing; known key uses `EXTRA_FIELD_LABELS`; unknown key falls back to title-case; boolean `false` displays as "No"
- [X] T022 [P] [US1] Write Vitest component tests for `IdeaForm.tsx` dynamic rendering in `frontend/src/test/IdeaForm.test.tsx` covering US-021 AC-1 through AC-5: (1) no category → no extra fields visible; (2) selecting "Cost Reduction" renders 3 numeric fields + guidance blurb; (3) T&I missing `technology_stack` blocks submit and shows inline error; (4) switching category clears prior values; (5) "Other" shows 1 optional field and form is submittable without filling it
- [X] T023 [P] [US1] Write Vitest unit tests for `z.superRefine` extra-field validation logic in `frontend/src/test/extraFieldValidation.test.ts`: required-field missing per category returns field-level errors; `payback_period_months > 120` fails; `estimated_savings_usd > 999999999` fails; optional fields pass when empty

**Checkpoint**: All 7 US1 acceptance scenarios verified manually via `quickstart.md` steps 5–8; `npm run test` passes; no TypeScript errors (`npm run build` clean)

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Lint, coverage, and build verification across both stories

- [X] T017 [P] Run `ruff check .` in `backend/` and fix all reported errors
- [X] T018 [P] Run `npm run lint` in `frontend/` and fix all reported errors
- [X] T019 Verify backend test coverage remains ≥ 80%: `cd backend && pytest --cov=app --cov-report=term-missing`; resolve any coverage regressions
- [X] T020 Verify frontend TypeScript build is clean: `cd frontend && npm run build`; resolve any type errors introduced by extra-field additions

**Checkpoint**: All 23 tasks complete; `pytest` green; `npm run test` green; `npm run build` clean; `ruff` 0 errors; `npm run lint` 0 errors

---

## Dependencies

```
T001
├── T002 [P]
└── T003 [P]
    ├── T004 [P] (US2)
    ├── T005 [P] (US2)
    │   └── T006 (US2)
    │       └── T007 (US2)
    │           └── T008 (US2)
    ├── T009 [P] (US1)
    ├── T010 [P] (US1)
    └── T011 [P] (US1)
        └── T012 (US1)
            └── T013 (US1)
                └── T014 (US1)
                    ├── T015 (US1)
                    └── T016 (US1)
T008 + T016
    ├── T021 [P]
    ├── T022 [P]
    ├── T023 [P]
    ├── T017 [P]
    ├── T018 [P]
    ├── T019
    └── T020
```

## Parallel Execution Examples

**After T001 completes**, run T002 and T003 simultaneously.

**After T002 + T003 complete**, the following groups can run in parallel:
- **Group A (US2)**: T004, T005 (parallel) → T006 → T007 → T008
- **Group B (US1 config)**: T009, T010, T011 (all parallel) → T012 → T013 → T014 → T015, T016

**After all implementation** (T008 + T016): T021, T022, T023, T017, T018 (all parallel) → T019 → T020

## Implementation Strategy

**MVP scope (US2 backend only — T001–T008)**: Delivers a fully validated, backward-compatible
backend. Any existing client that ignores `extra_fields` continues to work unchanged.

**Full delivery (T001–T020)**: Adds the dynamic form UI on top of the working backend, then
verifies lint and coverage across both layers.

## Summary

| Story | Tasks | Key Files |
|---|---|---|
| Setup | T001 | `backend/alembic/versions/` |
| Foundation | T002–T003 | `backend/app/models/idea.py`, `backend/app/schemas/extra_fields.py` |
| US2 Backend (P2) | T004–T008 | `backend/app/schemas/idea.py`, `backend/app/services/idea_service.py`, `backend/tests/integration/test_idea_routes.py` |
| US1 Frontend (P1) | T009–T016 | `frontend/src/api/ideas.ts`, `frontend/src/config/extraFieldLabels.ts`, `frontend/src/components/ExtraFieldsDisplay.tsx`, `frontend/src/pages/submitter/IdeaForm.tsx`, `frontend/src/pages/submitter/IdeaDetail.tsx`, `frontend/src/pages/evaluator/IdeaDetail.tsx` |
| US1 Frontend Tests | T021–T023 | `frontend/src/test/ExtraFieldsDisplay.test.tsx`, `frontend/src/test/IdeaForm.test.tsx`, `frontend/src/test/extraFieldValidation.test.ts` |
| Polish | T017–T020 | lint + coverage + build |

**Total tasks**: 23
**Parallelisable tasks**: T002, T003, T004, T005, T009, T010, T011, T017, T018, T021, T022, T023 (12 of 23)
**MVP cutoff**: T001–T008 (backend complete and independently testable)

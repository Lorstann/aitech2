# Tasks: Multi-Stage Review Pipeline (Phase 5)

**Input**: `specs/005-multistage-review/` — plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md  
**Date**: 2026-05-15 | **Branch**: `005-multistage-review`

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Parallelizable — works on different files, no incomplete dependencies
- **[US1–US4]**: Traces to parent user story; foundational tasks carry no story label
- All paths are relative to repository root

---

## Phase 1: Setup

**Purpose**: Satisfy the Spec-Driven Constitution gate — every implementation task must trace to a `specs/stories/` entry.

- [x] T001 Create story files US-021 through US-024 in `specs/stories/`

---

## Phase 2: Foundational — Backend Pipeline Infrastructure

**Purpose**: Core DB schema, ORM models, state machine service, and router that ALL four user stories depend on. No user story work begins until this phase is complete.

**⚠️ CRITICAL**: Tasks T002–T008 must complete before Phase 3 begins.

- [x] T002 [P] Create `PipelineStage` ORM model
- [x] T003 [P] Create `StageReview` ORM model
- [x] T004 Create Pydantic v2 schemas `PipelineStageResponse`, `AdvanceRequest` (stage_id, outcome, comment?), `StageReviewResponse` in `backend/app/schemas/stage.py`
- [x] T005 Write Alembic migration
- [x] T006 Implement `backend/app/services/stage_service.py`
- [x] T007 Create `backend/app/routers/stages.py`
- [x] T008 Register the stages router in `backend/app/main.py`

**Checkpoint**: `GET /stages` returns 4 seeded stages; `python -m alembic upgrade head` completes without error.

---

## Phase 3: User Story 1 — Evaluator Advances Idea Through Pipeline (Priority: P1) 🎯 MVP

**Goal**: An evaluator can open a submitted idea and advance it stage by stage through all 4 pipeline steps until it is approved.

**Independent Test**: Via `httpx` AsyncClient, advance a submitted idea through all 4 stages; assert `idea.status == "approved"` and `db.query(StageReview).count() == 4`.

- [x] T009 [P] [US1] Write integration tests for US-021 happy path and unhappy paths in `backend/tests/integration/test_pipeline.py`
- [x] T010 [P] [US1] Add TypeScript interfaces to `frontend/src/types/index.ts`
- [x] T011 [P] [US1] Create `frontend/src/api/stages.ts`
- [x] T012 [US1] Create `frontend/src/components/shared/StageProgress.tsx`
- [x] T013 [US1] Implement stage-aware review panel in `frontend/src/pages/evaluator/IdeaDetail.tsx`
- [x] T014 [US1] Write Vitest tests for `StageProgress` in `frontend/src/test/StageProgress.test.tsx`

**Checkpoint**: Log in as evaluator, open submitted idea, advance through all 4 stages; confirm `approved` status with 4 history rows.

---

## Phase 4: User Story 2 — Evaluator Rejects or Returns Idea at Any Stage (Priority: P2)

**Goal**: An evaluator can terminate the pipeline early at any stage via a rejection outcome, or request revision at stage 2.

**Independent Test**: Submit stage-2 review with outcome `reject`; assert `idea.status == "rejected"`; assert subsequent `POST /ideas/{id}/advance` returns 422.

- [x] T015 [P] [US2] Extend `backend/tests/integration/test_pipeline.py` with US-022 tests
- [x] T016 [US2] In `frontend/src/pages/evaluator/IdeaDetail.tsx`, conditionally render the advance panel as disabled for `needs_revision`
- [x] T017 [US2] Show "Needs Revision" amber badge on ideas with status `needs_revision` in `frontend/src/pages/evaluator/Dashboard.tsx`

**Checkpoint**: Submit `needs_revision` at stage 2; reload evaluator detail; confirm panel is disabled; reload evaluator dashboard; confirm amber badge.

---

## Phase 5: User Story 3 — Submitter Tracks Pipeline Progress (Priority: P2)

**Goal**: A submitter sees a read-only 4-step progress indicator on their idea detail page, and a clear informational message if the idea is in `needs_revision`.

**Independent Test**: Advance idea to stage 2 via API; sign in as submitter; confirm `StageProgress` shows stage 1 filled, stage 2 active, stages 3–4 hollow.

- [x] T018 [P] [US3] Add `useQuery(['idea-reviews', id])` and render `<StageProgress>` in `frontend/src/pages/submitter/IdeaDetail.tsx`
- [x] T019 [US3] In `frontend/src/pages/submitter/IdeaDetail.tsx`, when `idea.status === "needs_revision"`, render read-only info panel
- [x] T020 [US3] Write Vitest tests in `frontend/src/test/evaluator-pipeline.test.tsx`

**Checkpoint**: Sign in as submitter; open a stage-2 idea; confirm dots visible, no advance controls present.

---

## Phase 6: User Story 4 — Evaluator Filters Dashboard by Pipeline Stage (Priority: P3)

**Goal**: The evaluator dashboard has a stage filter chip and a 4-dot progress column per row.

**Independent Test**: Seed 3 ideas at 3 different stages; apply `stage=business_review` filter; confirm only 1 idea returned by the API.

- [x] T021 [P] [US4] Add optional `stage: str | None = Query(None)` parameter to `GET /ideas` in `backend/app/routers/ideas.py`
- [x] T022 [P] [US4] Extend `backend/tests/integration/test_pipeline.py` with US-024 filter tests
- [x] T023 [US4] Extend status labels with pipeline statuses in `frontend/src/pages/evaluator/Dashboard.tsx`
- [x] T024 [US4] Add stage filter `<select>` in `frontend/src/pages/evaluator/Dashboard.tsx`

**Checkpoint**: Select "Business Review" from the filter; only `business_review` ideas appear; selecting "All" restores the full list.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T025 Apply migration (`python -m alembic upgrade head`) and verify via Python shell that `pipeline_stages` has 4 rows and `stage_reviews` table exists (per `quickstart.md` Step 1)
- [x] T026 [P] Run `python -m ruff check app/` in `backend/`; fix all errors and warnings to achieve 0 issues
- [x] T027 [P] Run `npm run lint` in `frontend/`; fix all ESLint errors and Prettier formatting issues to achieve 0 issues
- [x] T028 Run `python -m pytest tests/ --cov=app --cov-report=term-missing` and confirm line coverage ≥ 80% (SC-006); add targeted tests if coverage drops below threshold
- [x] T029 Execute the full end-to-end smoke test in `quickstart.md` (Steps 1–8) against a local running server; confirm all 5 unhappy-path checks in the verification table pass with no unintended state changes (SC-005, SC-007)
- [x] T030 [P] Run `npm run test -- --coverage` in `frontend/`; confirm line coverage ≥ 70% (Constitution IV gate); add targeted tests to `StageProgress.test.tsx` or `evaluator-pipeline.test.tsx` if threshold is not met

---

## Dependency Graph

```
T001 (stories)
  └─▶ T002, T003 [parallel]
        └─▶ T004 (schemas)
              └─▶ T005 (migration)
                    └─▶ T006 (service)
                          └─▶ T007 (router)
                                └─▶ T008 (register)
                                      └─▶ Phase 3 (US1) ─▶ Phase 4 (US2) ─▶ Phase 5 (US3) ─▶ Phase 6 (US4)

Within Phase 3:
  T009, T010, T011 [all parallel, depend only on T008]
    └─▶ T012 (StageProgress — depends on T010)
          └─▶ T013 (evaluator detail — depends on T011, T012)
                └─▶ T014 (tests — depends on T012)

Within Phase 4:
  T015 [parallel with T016, T017 — all depend on Phase 3 complete]

Within Phase 5:
  T018 [parallel with T019 — both depend on T012]
    └─▶ T020 (tests — depends on T018, T019)

Within Phase 6:
  T021, T022 [parallel]
  T023, T024 [parallel, depend on T012]
    └─▶ T024 also depends on frontend/src/api/ideas.ts update within T024 itself

Phase 7: after all implementation phases complete
```

## Parallel Execution Highlights

| Phase | Parallel group | Files touched |
|-------|---------------|---------------|
| 2     | T002 + T003   | `models/pipeline_stage.py`, `models/stage_review.py` |
| 3     | T009 + T010 + T011 | `tests/`, `types/index.ts`, `api/stages.ts` |
| 4     | T015 + T016 + T017 | `tests/`, two separate frontend files |
| 5     | T018 + T019   | Two sections of same `submitter/IdeaDetail.tsx` — coordinate to avoid conflicts |
| 6     | T021 + T022 / T023 + T024 | Backend and frontend are fully independent |
| 7     | T026 + T027   | Backend lint, frontend lint |

## Implementation Strategy

**MVP = Phase 1 + Phase 2 + Phase 3** (T001–T014)

Delivers: full backend pipeline + evaluator can advance ideas + `StageProgress` component. This is a self-contained, demonstrable increment — all 7 US-021 acceptance scenarios pass.

Phase 4 (US2) and Phase 5 (US3) extend the MVP with rejection flows and submitter visibility. Phase 6 (US4) adds the dashboard filter. All phases are independently deployable.

## Summary

| Phase | Tasks | Story | Priority |
|-------|-------|-------|----------|
| 1 Setup | T001 | — | Pre-req |
| 2 Foundational | T002–T008 | — | Blocking |
| 3 Advance pipeline | T009–T014 | US-021 | **P1 MVP** |
| 4 Reject/revision | T015–T017 | US-022 | P2 |
| 5 Submitter tracking | T018–T020 | US-023 | P2 |
| 6 Dashboard filter | T021–T024 | US-024 | P3 |
| 7 Polish | T025–T030 | — | Cross-cutting |
| **Total** | **30 tasks** | 4 stories | |

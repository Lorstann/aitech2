# Implementation Plan: Multi-Stage Review Pipeline (Phase 5)

**Branch**: `005-multistage-review` | **Date**: 2026-05-15 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `specs/005-multistage-review/spec.md`

## Summary

Replace the single-step evaluation (one evaluator decision → approved/rejected) with a
configurable 4-stage review pipeline: Initial Screening → Technical Review →
Business Impact Assessment → Final Selection. Each stage is owned by a designated
evaluator role; stages must be completed in strict sequential order; outcomes are stored
per-stage in a new `stage_reviews` table. Ideas carry a new extended status vocabulary
(`technical_review`, `business_review`, `final_review`, `needs_revision`, `approved`,
`rejected`) derived from pipeline position. The existing single-decision evaluation flow
is preserved but superseded by the pipeline for all newly submitted ideas.

## Technical Context

**Language/Version**: Python 3.11 (backend) · TypeScript strict / React 18 (frontend)  
**Primary Dependencies**: FastAPI 0.111 · SQLAlchemy 2.x · Pydantic v2 · Alembic 1.13 · TanStack Query v5 · React Hook Form + Zod  
**Storage**: SQLite (`backend/app.db`) — Alembic migration required; 2 new tables + `ideas.status` column widening  
**Testing**: pytest + httpx AsyncClient (backend) · Vitest + @testing-library/react (frontend)  
**Target Platform**: Linux server / browser SPA  
**Project Type**: Web service (FastAPI) + SPA (React/Vite)  
**Performance Goals**: ≤ 500 ms p95 for `POST /ideas/{id}/advance`; ≤ 200 ms p95 for `GET /stages`  
**Constraints**: DB-authoritative RBAC (role never in JWT); status is single source of truth in `ideas.status`; backward compat — legacy ideas with existing `evaluations` rows must stay accessible; one review per evaluator per stage per idea enforced by DB unique constraint  
**Scale/Scope**: ≤ 500 concurrent users · ≤ 10 000 ideas · 4 pipeline stages (seeded, not user-configurable)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Spec-Driven:** Stories US-021 through US-024 (to be created) cover the 4 pipeline user stories in the spec; branch and commits MUST reference those IDs.
- [x] **II. Modular Monolith:** All new code is added within the existing FastAPI process (`backend/app/routers/stages.py`, `backend/app/services/stage_service.py`) and React SPA (`frontend/src/api/stages.ts`, new components). No new processes or external services.
- [x] **III. DB-Authoritative Security:** All new endpoints use `require_role("evaluator")` or `require_role("admin")` via `Depends`. `role` stays out of JWT. No file uploads in this feature — MIME validation not applicable. Stage-4 admin enforcement is checked programmatically in `stage_service.py` after loading the stage record.
- [x] **IV. Test & Lint Gates:** Plan allocates test tasks for every AC: happy paths (advance through all 4 stages), unhappy paths (duplicate review → 409, wrong-stage skip → 409, terminal state advance → 422, `needs_revision` advance attempt → 422). Frontend tests cover `StageProgress` component states.
- [x] **V. Phase-Bounded Scope:** Re-submission flow for `needs_revision` ideas is explicitly deferred per Q4 clarification. No future-phase work included. All SQLAlchemy column types generate valid PostgreSQL DDL (String, Text, Integer, DateTime, Boolean — no SQLite-specific types).

## Project Structure

### Documentation (this feature)

```text
specs/005-multistage-review/
├── plan.md              ← this file
├── research.md          ← Phase 0 output
├── data-model.md        ← Phase 1 output
├── quickstart.md        ← Phase 1 output
├── contracts/
│   └── api.md           ← Phase 1 output (new endpoint contracts)
└── tasks.md             ← Phase 2 output (/speckit.tasks — NOT created here)
```

### Source Code (repository root)

```text
backend/
├── app/
│   ├── models/
│   │   ├── pipeline_stage.py      NEW  — PipelineStage ORM model
│   │   └── stage_review.py        NEW  — StageReview ORM model
│   ├── schemas/
│   │   └── stage.py               NEW  — PipelineStageResponse, AdvanceRequest, StageReviewResponse
│   ├── routers/
│   │   └── stages.py              NEW  — GET /stages, POST /ideas/{id}/advance, GET /ideas/{id}/reviews
│   ├── services/
│   │   └── stage_service.py       NEW  — state machine, validation, advance logic
│   └── main.py                    MODIFIED  — register stages router
├── alembic/versions/
│   └── XXXX_add_pipeline_stages_and_reviews.py  NEW  — migration + seed
└── tests/integration/
    └── test_pipeline.py           NEW  — all AC scenarios

frontend/
├── src/
│   ├── api/
│   │   └── stages.ts              NEW  — getStages(), advanceIdea(), getIdeaReviews()
│   ├── types/
│   │   └── (index.ts or stage.ts) MODIFIED  — Stage, StageReview, AdvancePayload types
│   ├── components/
│   │   └── shared/
│   │       └── StageProgress.tsx  NEW  — 4-dot pipeline progress indicator
│   └── pages/
│       ├── evaluator/
│       │   ├── Dashboard.tsx      MODIFIED  — stage column + stage filter chip
│       │   └── IdeaDetail.tsx     MODIFIED  — stage-aware review panel + stage history
│       └── submitter/
│           └── IdeaDetail.tsx     MODIFIED  — read-only progress indicator + needs_revision message
└── src/test/
    ├── StageProgress.test.tsx     NEW
    └── evaluator-pipeline.test.tsx NEW
```

## Complexity Tracking

> No constitution violations — section omitted.

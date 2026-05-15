# Research: Multi-Stage Review Pipeline

**Phase**: 0 (Pre-Design) | **Feature**: 005-multistage-review | **Date**: 2026-05-15

---

## 1. Status Column Width

**Decision**: Widen `ideas.status` from `String(20)` to `String(30)` via Alembic migration.  
**Rationale**: The new status values `technical_review` (14 chars), `business_review` (15 chars), `needs_revision` (14 chars), and `final_review` (12 chars) all fit within 30. The existing values `submitted`, `under_review`, `approved`, `rejected`, `draft` are all ≤ 12 chars. SQLite silently ignores varchar length limits, but the migration ensures the constraint is correct for the Phase 4 PostgreSQL target.  
**Alternatives considered**: Using an enum type — rejected because SQLAlchemy `Enum` requires a new migration whenever outcomes are added, violating the "4 stages are data not code" design principle.

---

## 2. Stage Outcome Taxonomy — Data vs Code

**Decision**: Store valid outcomes per stage as a seeded JSON column (`valid_outcomes: JSON`) on `PipelineStage`. Flag rejection outcomes with a `boolean` field `is_rejection` on each outcome entry stored as `[{"outcome": "reject_early", "is_rejection": true}, ...]`.  
**Rationale**: Avoids hardcoding outcome sets in application logic. The `stage_service.py` state machine reads valid outcomes from the DB, making the pipeline extensible without code changes. The `is_rejection` flag decouples rejection semantics from outcome string matching.  
**Alternatives considered**: Python Enum in application code — rejected because it couples stage configuration to deploys, contradicting the "configurable pipeline" requirement. A separate `stage_outcomes` table — rejected as over-engineered for 4 fixed stages with ≤ 5 outcomes each.

---

## 3. One-Review-Per-Evaluator-Per-Stage Enforcement

**Decision**: Add a `UniqueConstraint("idea_id", "stage_id", "reviewer_id")` on the `stage_reviews` table. The router catches `IntegrityError` from SQLAlchemy and raises `HTTP 409 Conflict`.  
**Rationale**: DB-level unique constraint guarantees correctness even under concurrent requests. The application layer provides the friendly 409 response code. This directly implements FR-016.  
**Alternatives considered**: Application-level check only (SELECT before INSERT) — rejected because it has a TOCTOU race condition.

---

## 4. Sequential Stage Enforcement

**Decision**: In `stage_service.advance()`, look up the idea's current status, map it to the expected `stage_id` using a `STATUS_TO_STAGE` dict, and reject with `HTTP 422` if the requested `stage_id` does not match the expected next stage.  
**Rationale**: Simple dict lookup is O(1) and readable. The state is always the `idea.status` column — no derived state needed.  
**Mapping**:

| `idea.status`     | Expected `stage_id` for advance |
|-------------------|---------------------------------|
| `submitted`       | 1 (Initial Screening)           |
| `technical_review`| 2 (Technical Review)            |
| `business_review` | 3 (Business Impact Assessment)  |
| `final_review`    | 4 (Final Selection)             |
| any other         | None — 422 immediately          |

**Alternatives considered**: Storing `current_stage_id` on the `Idea` model — rejected because it duplicates state already encoded in `idea.status` and creates an inconsistency risk.

---

## 5. Stage-4 Admin-Only Enforcement

**Decision**: After loading the `PipelineStage` record for the given `stage_id`, check `stage.display_order == 4` in `stage_service.advance()` and raise `HTTP 403` if `current_user.role != "admin"`. Evaluators can advance stages 1–3 only.  
**Rationale**: Stage-4 permission is a business rule tied to stage data, not a router-level role gate. This keeps all authorization for `/advance` in one place: `require_role("evaluator", "admin")` at the router entry point, plus `stage_service` enforces stage-4 admin-only.  
**Alternatives considered**: Two separate router endpoints — rejected because it duplicates request parsing and validation logic.

---

## 6. `needs_revision` Re-Entry Flow

**Decision**: Re-submission / re-entry into the pipeline for `needs_revision` ideas is **out of scope for Phase 5**. The submitter sees a read-only informational message with the reviewer comment. The evaluator sees the idea in the dashboard with a "Needs Revision" badge and the advance panel disabled.  
**Rationale**: Confirmed in spec Q4 clarification. A re-submission flow requires a new user story (US-02x+) and is deferred.  
**Alternatives considered**: Allowing evaluators to manually re-enter pipeline from `needs_revision` — deferred as spec-uncontrolled behavior.

---

## 7. Backward Compatibility with `evaluations` Table

**Decision**: The existing `evaluations` table and `GET /ideas/{id}/status` endpoint remain unchanged. Legacy ideas that already have an `evaluations` row continue to work. The new pipeline only applies to ideas that are advanced via `POST /ideas/{id}/advance`. There is no migration of historical data.  
**Rationale**: The `evaluations` table stores single-decision outcomes (the old flow). The `stage_reviews` table stores pipeline outcomes. Both coexist. The frontend `IdeaDetail` page will render whichever is present.  
**Alternatives considered**: Migrating old evaluations into stage_reviews — rejected because it requires knowing which "stage" an old single-step evaluation maps to, which is ambiguous.

---

## 8. Frontend State Management for Pipeline

**Decision**: Pipeline data uses two TanStack Query keys:
- `['stages']` for `GET /stages` (rarely changes, staleTime: 5 min)
- `['idea-reviews', id]` for `GET /ideas/{id}/reviews`

After a successful advance mutation, invalidate both `['idea', id]` and `['idea-reviews', id]`.  
**Rationale**: Aligns with the project's `['resource', id?]` cache key convention. `['stages']` can be globally cached since the 4 stages are static seeded data.  
**Alternatives considered**: Embedding stage data in the idea detail response — adds unnecessary payload for idea list views and tightly couples the idea and stage domains.

---

## 9. `StageProgress` Component Design

**Decision**: `StageProgress` is a stateless presentational component accepting `currentStatus: string` and an optional `reviews?: StageReview[]` prop. It renders 4 dots connected by lines, where each dot is coloured by state: `complete` (filled indigo), `active` (pulsing accent), `pending` (grey), `rejected` (red). Stage labels appear below each dot.  
**Rationale**: Pure component is trivially testable and reusable across submitter and evaluator views. The colouring logic is a simple switch on the dot's position vs the `currentStatus` index.  
**Alternatives considered**: A progress bar — rejected because the 4-stage pipeline has clear named checkpoints that benefit from labelled dots rather than a continuous bar.

---

## 10. Alembic Migration Strategy

**Decision**: Single migration script with:
1. `ALTER TABLE ideas ALTER COLUMN status TYPE VARCHAR(30)` (SQLite-safe — SQLite ignores the type name, PostgreSQL applies it)
2. `CREATE TABLE pipeline_stages (...)` with seed `INSERT` statements for the 4 stages
3. `CREATE TABLE stage_reviews (...)` with foreign keys and unique constraint

**Rationale**: One atomic migration is simpler to roll back than two. Seed data in a migration is standard for reference/lookup tables that are not user-managed.  
**Alternatives considered**: A separate seed script — rejected because it requires a separate run step and could be skipped, leaving the pipeline inoperable.

# Data Model: Phase 2 Smart Submission Forms

**Generated**: 2026-05-15
**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

## Summary of Changes

Phase 2 makes one structural change to the database: adding an `extra_fields` column to the
`ideas` table. No new tables are introduced. All per-category field definitions live as
Pydantic validation artefacts only — they never materialise as separate database columns or
tables.

---

## Database Schema Changes

### Table: `ideas` (modified)

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `extra_fields` | JSON (TEXT in SQLite) | YES | NULL | New column. Always returned as `{}` by the API when NULL. Immutable after first write. |

All existing columns are unchanged.

**Alembic migration** (additive only, zero destructive changes):
```
alembic/versions/<rev>_add_extra_fields_to_ideas.py
op.add_column('ideas', sa.Column('extra_fields', sa.JSON(), nullable=True))
```

**Rollback**: `op.drop_column('ideas', 'extra_fields')` — safe; no dependent constraints.

---

## Validation Artefacts (not database entities)

These Pydantic models live in `backend/app/schemas/extra_fields.py`. They are applied at
write time only; stored data is never re-validated on read.

### `CostReductionExtra`

| Field | Python Type | Required | Constraint |
|---|---|---|---|
| `estimated_savings_usd` | `float \| None` | No | 0 ≤ x ≤ 999,999,999 |
| `payback_period_months` | `int \| None` | No | 1 ≤ x ≤ 120 |
| `implementation_cost_usd` | `float \| None` | No | 0 ≤ x ≤ 999,999,999 |

### `ProcessImprovementExtra`

| Field | Python Type | Required | Constraint |
|---|---|---|---|
| `affected_team` | `str` | **Yes** | 1 ≤ len ≤ 100 |
| `time_saved_hours_per_week` | `float \| None` | No | ≥ 0 |
| `involves_automation` | `bool \| None` | No | — |

### `CustomerExperienceExtra`

| Field | Python Type | Required | Constraint |
|---|---|---|---|
| `customer_segment` | `str` | **Yes** | 1 ≤ len ≤ 100 |
| `satisfaction_metric` | `str \| None` | No | max 100 chars |
| `urgency` | `Literal["low", "medium", "high"]` | **Yes** | default "medium" (pre-selected client-side) |

### `TechnologyInnovationExtra`

| Field | Python Type | Required | Constraint |
|---|---|---|---|
| `technology_stack` | `str` | **Yes** | 1 ≤ len ≤ 255 |
| `complexity` | `Literal["low", "medium", "high"]` | **Yes** | — |
| `requires_external_expertise` | `bool` | **Yes** | unchecked = `false` (not null) |

### `PeopleCultureExtra`

| Field | Python Type | Required | Constraint |
|---|---|---|---|
| `affected_employee_group` | `str` | **Yes** | 1 ≤ len ≤ 100 |
| `hr_sub_category` | `Literal["wellbeing", "learning", "diversity", "recognition", "other"]` | **Yes** | — |
| `scope` | `Literal["team", "department", "company-wide"]` | **Yes** | — |

### `OtherExtra`

| Field | Python Type | Required | Constraint |
|---|---|---|---|
| `additional_context` | `str \| None` | No | — |

---

## Dispatcher

```
validate_extra_fields(category: str, raw: dict[str, Any]) -> dict[str, Any]
```

- Looks up the category in a `_CATEGORY_MODEL_MAP` dict.
- Calls `Model.model_validate(raw)` — raises `ValidationError` on any constraint violation.
- Returns `model.model_dump(exclude_none=True)` — strips `None` optional fields and any
  unknown keys not defined on the model (Pydantic v2 `model_config = {"extra": "ignore"}`).
- Called from `idea_service.create_idea` before writing to the database.

---

## Frontend Type Definitions

```typescript
// Extra-field payloads (sent in POST /ideas body)
type CostReductionExtra = {
  estimated_savings_usd?: number;
  payback_period_months?: number;
  implementation_cost_usd?: number;
};

type ProcessImprovementExtra = {
  affected_team: string;
  time_saved_hours_per_week?: number;
  involves_automation?: boolean;
};

type CustomerExperienceExtra = {
  customer_segment: string;
  satisfaction_metric?: string;
  urgency: "low" | "medium" | "high";
};

type TechnologyInnovationExtra = {
  technology_stack: string;
  complexity: "low" | "medium" | "high";
  requires_external_expertise: boolean;
};

type PeopleCultureExtra = {
  affected_employee_group: string;
  hr_sub_category: "wellbeing" | "learning" | "diversity" | "recognition" | "other";
  scope: "team" | "department" | "company-wide";
};

type OtherExtra = {
  additional_context?: string;
};

// Union used in IdeaDetail display and API response typing
type ExtraFields =
  | CostReductionExtra
  | ProcessImprovementExtra
  | CustomerExperienceExtra
  | TechnologyInnovationExtra
  | PeopleCultureExtra
  | OtherExtra
  | Record<string, unknown>; // fallback for Phase 1 rows or future categories
```

---

## Entity Lifecycle

```
Submitter submits form
  → IdeaCreateRequest validated (core fields + extra_fields dict)
  → validate_extra_fields(category, extra_fields) called
  → ValidationError → 422 returned to client
  → Clean dict returned → stored in ideas.extra_fields (JSON)
  → Immutable from this point (no PATCH endpoint for extra_fields in Phase 2)

GET /ideas/{id} / GET /ideas/mine / GET /ideas
  → extra_fields column read
  → None coerced to {} in IdeaDetailResponse / IdeaListItem
  → Returned as-is (no re-validation)
```

---

## Backward Compatibility

All Phase 1 idea rows have `extra_fields = NULL` in the database after migration. The API
coerces `NULL → {}` in every read response (FR-P2-009), so no Phase 1 client behaviour
changes. The Alembic migration is additive and cannot fail on existing data.

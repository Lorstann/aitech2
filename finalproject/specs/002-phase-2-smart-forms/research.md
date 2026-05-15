# Phase 0 Research: Phase 2 Smart Submission Forms

**Generated**: 2026-05-15
**Feature**: [spec.md](./spec.md)

## Research Question 1 — JSON Column Storage Strategy

**Question**: How should `extra_fields` be stored in SQLAlchemy / SQLite, staying portable
to PostgreSQL?

**Decision**: Use SQLAlchemy's built-in `JSON` mapped column type.

**Rationale**: `sqlalchemy.JSON` automatically serialises Python dicts to TEXT in SQLite
and maps to native JSON (or JSONB with a small config change) in PostgreSQL. No manual
`json.dumps` / `json.loads` needed in the service layer. The column is declared
`nullable=True` with a server default of `NULL`; the API layer always coerces `None → {}`.

**Alternatives considered**:
- Plain `Text` column + manual `json.dumps/loads` in service — rejected: more code, easier
  to forget deserialisation in a new read path.
- `JSONB` column type — rejected: SQLite does not support JSONB; using `JSON` achieves the
  same result with one-line migration to PostgreSQL.

---

## Research Question 2 — Per-Category Validation Dispatch

**Question**: How should the backend dispatch to the correct Pydantic validation model
given the category string from the request body?

**Decision**: A `validate_extra_fields(category: str, raw: dict) -> dict` dispatcher
function in `backend/app/schemas/extra_fields.py`. It maps category → Pydantic model,
instantiates the model with `model_validate(raw)` (raises `ValidationError` on failure),
then returns `model.model_dump(exclude_none=True)`.

**Rationale**: The category is already in the top-level request body, not inside
`extra_fields`. A discriminated union would require duplicating the category key inside
the nested dict, which is redundant. A simple dict lookup + `model_validate` is testable
in isolation and adds one model per future category with zero structural change.

**Alternatives considered**:
- Pydantic discriminated union (`Literal[category]` field inside each sub-model) — rejected:
  requires the client to repeat the category key inside `extra_fields`, creating a contract
  inconsistency.
- Inline validation in the router — rejected: violates the modular-monolith rule (business
  logic not permitted in router functions).

**FastAPI integration**: The `IdeaCreateRequest` schema adds `extra_fields: dict[str, Any]
| None = None`. After Pydantic validates the top-level fields, `idea_service.create_idea`
calls `validate_extra_fields(data.category, data.extra_fields or {})`. A `ValidationError`
is caught and re-raised as `HTTPException(422)` with field-level detail.

---

## Research Question 3 — Frontend Zod Schema Strategy

**Question**: How should Zod enforce per-category required fields while React Hook Form
watches the `category` value?

**Decision**: Two-layer approach:
1. **Base schema** covers the 4 core fields (title, description, category, expected_impact)
   and `extra_fields` as `z.record(z.unknown()).optional()`.
2. **`z.superRefine`** runs after the base schema; it inspects `category` and validates the
   relevant extra-field keys against their per-category rules (required presence, numeric
   ranges, enum membership).

**Rationale**: `z.discriminatedUnion` would require the discriminator key to live at the
top level of the form data. Since category already exists at the top level, `superRefine`
can cross-reference it without duplication. React Hook Form's `watch("category")` controls
which JSX field group renders; `resetField` on each extra-field key fires on category change
(FR-P2-003).

**Alternatives considered**:
- Separate Zod schemas per category, swapped via `useForm` `resolver` prop on category change
  — rejected: React Hook Form does not support hot-swapping the resolver; would require
  re-mounting the form.
- One large `z.union([...])` with all possible extra-field combinations — rejected: produces
  confusing error messages unrelated to the selected category.

---

## Research Question 4 — `resetField` on Category Change

**Question**: What is the correct React Hook Form pattern to clear extra-field values when
the category changes?

**Decision**: Use `useEffect` watching the `category` field value. On change, call
`resetField` for each possible extra-field key with `{ defaultValue: undefined }`. Because
keys from other categories are absent from the submitted payload, the server ignores them.
Extra-field components are conditionally rendered using `watch("category") === "Cost Reduction"`
etc., so unmounted fields do not cause validation errors.

**Rationale**: `resetField` is the recommended React Hook Form API for resetting individual
fields. `unregister` is an alternative but causes the field to disappear from `getValues()`,
which can cause type errors with strict Zod schemas.

---

## Research Question 5 — Evaluator/Admin Generic Key–Value Display

**Question**: How should the generic k/v display render snake_case field keys as human-readable
labels?

**Decision**: A static constant map `EXTRA_FIELD_LABELS: Record<string, string>` in a shared
frontend utility (e.g., `src/config/extraFieldLabels.ts`) maps each known key to a display
label (e.g., `"technology_stack" → "Technology Stack"`). Unknown keys fall back to a
title-cased version of the key name. The display component iterates `Object.entries(extra_fields)`,
skips empty objects, and renders a simple `<dl>` description list.

**Rationale**: A static map is the simplest approach that gives good UX without requiring
the backend to send display metadata. The fallback title-case ensures forward compatibility
when new categories are added before the frontend label map is updated.

---

## All Unknowns Resolved

No `NEEDS CLARIFICATION` markers remain. Plan is ready to proceed to Phase 1 design.

# Feature Specification: Phase 2 Smart Submission Forms — InnovatEPAM Portal

**Feature Branch**: `002-phase-2-smart-forms`
**Created**: 2026-05-15
**Status**: Draft
**Input**: User description: "Phase 2 Smart Submission Forms — InnovatEPAM Portal"

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Category-Adaptive Idea Submission Form (Priority: P1)

A logged-in Submitter filling in the idea form sees additional, category-specific fields appear
the moment they select a category. Each category surfaces a short guidance blurb and two to
three targeted fields (numeric, text, boolean, or dropdown) that capture context uniquely
relevant to that category. Switching category instantly clears the previous extra fields and
shows the new ones. All required extra fields must be completed before the form can be
submitted. Submitters cannot change the category of an idea once it has been submitted.

**Why this priority**: The dynamic form is the entire user-facing value of this phase. Without
it there is no Phase 2 feature. All other work (backend storage, validation) exists only to
support what the Submitter experiences here.

**Independent Test**: Log in as Submitter → open "Submit Idea" → select "Technology &
Innovation" → confirm guidance blurb and three extra fields appear instantly → clear the
required `technology_stack` field → attempt to submit → confirm inline error appears → fill
all required fields → submit → open the saved idea detail → confirm all extra-field values are
displayed correctly.

**Acceptance Scenarios**:

1. **Given** a Submitter on the idea form with no category selected, **When** the page loads,
   **Then** only the four core fields (title, description, category, expected impact) are
   visible and no guidance blurb is shown.

2. **Given** a Submitter selects "Cost Reduction", **When** the selection is made, **Then** a
   guidance blurb and three optional numeric fields (estimated savings, payback period,
   implementation cost) appear below the core fields without any page reload.

3. **Given** a Submitter selects "Technology & Innovation", **When** they attempt to submit
   with the required `technology_stack` or `complexity` fields empty, **Then** inline validation
   errors appear beside each empty required field and the form is not submitted.

4. **Given** a Submitter has entered values into "Process Improvement" extra fields, **When**
   they change the category to "Customer Experience", **Then** all Process Improvement values
   are cleared and Customer Experience fields appear in their place.

5. **Given** a Submitter selects "Other", **When** the selection is made, **Then** a single
   optional free-text field appears and the form can be submitted without filling it.

6. **Given** a Submitter submits a valid idea with category "Cost Reduction" and an estimated
   saving of 50 000 USD, **When** they open the saved idea detail, **Then** the estimated
   saving value and all other submitted extra fields are displayed.

7. **Given** a Submitter views an idea they submitted in Phase 1 (no extra fields), **When**
   the idea detail loads, **Then** the page displays normally with no errors or missing-field
   warnings.

---

### User Story 2 — Backend Validation and Storage of Category-Specific Data (Priority: P2)

The API accepts and validates the category-specific extra-field data submitted by the form,
rejects invalid payloads with field-level error messages, and stores the sanitised data
alongside the idea record. Existing Phase 1 ideas without extra-field data continue to work
without modification. The API returns extra-field data in all idea-read responses.

**Why this priority**: Correct storage and validation is what makes the extra fields durable
and trustworthy. However it is useless without the form (P1), so it ranks second.

**Independent Test**: POST /ideas with category "Technology & Innovation" and `extra_fields`
body omitting the required `technology_stack` key → confirm 422 response with a field-level
message → repeat with all required fields present → confirm 201 → GET /ideas/{id} → confirm
`extra_fields` object is present with correct values → GET /ideas/{id} for a Phase 1 idea
with no extra-fields data → confirm `extra_fields: {}` in the response with no error.

**Acceptance Scenarios**:

1. **Given** a POST /ideas request with category "Technology & Innovation" and `extra_fields`
   missing `technology_stack`, **When** the request is processed, **Then** the server returns
   422 with an error identifying the missing field.

2. **Given** a POST /ideas request with category "Cost Reduction" and
   `extra_fields.payback_period_months` set to 150 (out of range 1–120), **When** the request
   is processed, **Then** the server returns 422 with a range-constraint error.

3. **Given** a POST /ideas request where `extra_fields` contains keys not defined for the
   chosen category, **When** the request is processed, **Then** unknown keys are silently
   stripped and the idea is saved with only the recognised fields.

4. **Given** a GET /ideas/{id} request for any idea regardless of phase, **When** the response
   is returned, **Then** the `extra_fields` key is always present (empty object `{}` when no
   data was stored).

5. **Given** a GET /ideas/mine request, **When** the response is returned, **Then** each idea
   in the list includes its `extra_fields` object.

---

### Edge Cases

- What happens when `extra_fields` is submitted as `null` instead of `{}`? The server treats
  it as an empty object and stores `{}` without error.
- What happens when a category is submitted that is not in the known list? The idea-creation
  endpoint already rejects unknown categories (Phase 1 behaviour); no extra-fields validation
  is attempted.
- What happens when the Submitter submits a valid form but the extra-fields schema changes
  between submission and retrieval (future category additions)? Stored values are returned
  as-is; the API never re-validates stored data on read.
- What happens if a Submitter navigates away from the form mid-completion? No draft is saved
  (draft management is Phase 4); data is lost.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-P2-001**: The submission form MUST render category-specific extra fields immediately
  when a category is selected, with no page reload or API call required for the transition.

- **FR-P2-002**: Each category MUST display a short guidance blurb (≤ 2 sentences) below the
  category selector when that category is selected.

- **FR-P2-003**: Changing the selected category MUST clear all previously entered extra-field
  values and render the new category's fields.

- **FR-P2-004**: Required extra fields MUST block form submission and show inline errors when
  left empty; optional extra fields MUST NOT block submission when empty.

- **FR-P2-005**: The submission form MUST enforce the following extra fields per category:

  | Category | Field | Type | Required | Constraint |
  |---|---|---|---|---|
  | Cost Reduction | `estimated_savings_usd` | number | no | 0–999,999,999 |
  | Cost Reduction | `payback_period_months` | integer | no | 1–120 |
  | Cost Reduction | `implementation_cost_usd` | number | no | 0–999,999,999 |
  | Process Improvement | `affected_team` | string | **yes** | max 100 chars |
  | Process Improvement | `time_saved_hours_per_week` | number | no | ≥ 0 |
  | Process Improvement | `involves_automation` | boolean | no | — |
  | Customer Experience | `customer_segment` | string | **yes** | max 100 chars |
  | Customer Experience | `satisfaction_metric` | string | no | max 100 chars |
  | Customer Experience | `urgency` | enum (low/medium/high) | **yes** | pre-selected to "medium"; submittable without change |
  | Technology & Innovation | `technology_stack` | string | **yes** | max 255 chars |
  | Technology & Innovation | `complexity` | enum (low/medium/high) | **yes** | — |
  | Technology & Innovation | `requires_external_expertise` | boolean | **yes** | — |
  | People & Culture | `affected_employee_group` | string | **yes** | max 100 chars |
  | People & Culture | `hr_sub_category` | enum (wellbeing/learning/diversity/recognition/other) | **yes** | — |
  | People & Culture | `scope` | enum (team/department/company-wide) | **yes** | — |
  | Other | `additional_context` | text | no | — |

- **FR-P2-006**: The `ideas` table MUST be extended with an `extra_fields` column that stores
  the validated extra-field data. Existing rows MUST default to an empty object with no
  migration failure.

- **FR-P2-007**: The idea-creation endpoint MUST validate `extra_fields` against a
  per-category schema and return 422 with field-level errors for any constraint violation.

- **FR-P2-008**: Unknown keys in `extra_fields` MUST be stripped silently (not rejected) to
  support forward compatibility with future category additions.

- **FR-P2-009**: All idea-read responses (`GET /ideas/{id}`, `GET /ideas/mine`,
  `GET /ideas`) MUST include an `extra_fields` key that is always a JSON object (never null).

- **FR-P2-010**: A Submitter MUST NOT be able to change the category of an idea after it has
  been submitted (category is immutable post-submission).

- **FR-P2-011**: Adding a new category in a future phase MUST require only: one new backend
  validation model, one new frontend field definition, and one new guidance string — with no
  structural database or API contract changes.

- **FR-P2-012**: The Evaluator idea-detail view MUST display the submitted
  `extra_fields` as a generic key–value list (human-readable label: value pairs). If
  `extra_fields` is empty the section MUST be hidden rather than shown as empty.
  Admin idea-detail rendering of `extra_fields` is deferred (no Admin idea-detail
  page exists in Phase 2).

### Key Entities

- **Idea** (extended): gains `extra_fields` column storing a JSON object keyed by
  category-specific field names. Nullable at the DB level; always returned as `{}` in the API.

- **ExtraFields schema** (per category): a typed validation contract (one model per category)
  that defines which keys are required, their types, and their constraints. Not a database
  entity — it is a validation artefact applied at write time.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A Submitter can complete a category-specific idea submission (all required extra
  fields filled) in under 3 minutes from opening the form to receiving confirmation.

- **SC-002**: The extra-fields section appears within 200 ms of a category selection (no
  network round-trip; purely client-side render).

- **SC-003**: 100% of required-field violations are caught before the request leaves the
  browser, so the server 422 response is a safety net rather than the primary feedback
  mechanism.

- **SC-004**: Zero Phase 1 ideas are broken or return errors after the `extra_fields` column
  migration is applied.

- **SC-005**: Adding one new category (new Pydantic sub-model + new Zod branch + new guidance
  string) takes a developer under 30 minutes with no structural DB changes required.

## Assumptions

- Phase 1 is fully deployed and its database schema is the baseline; the Alembic migration
  for this phase adds only the `extra_fields` column.
- The six Phase 1 category values are fixed for Phase 2; admin-configurable categories are
  deferred to a later phase.
- The Evaluator idea-detail view for Phase 2 displays `extra_fields` as a generic
  key–value list; styled per-category rendering is deferred to Phase 3. No Admin
  idea-detail page exists in Phase 2 (see FR-P2-010 and FR-P2-012).
- Both the category and `extra_fields` of a submitted idea are immutable from the moment of
  submission — no editing is possible at any status (submitted, under review, decided) prior
  to Phase 4. No PATCH endpoint for extra fields exists in Phase 2.
- `extra_fields` data is stored exactly once at submission time; it is never re-validated on
  read or on status transitions.
- Boolean fields are rendered as checkboxes; unchecked means `false`, not null.
- `payback_period_months` is an integer in the range 1–120 (inclusive); client and server
  both enforce this range.

## Out of Scope

- Admin-configurable or dynamically-loaded category definitions.
- Free-text category creation by submitters.
- Styled or per-category extra-field rendering in the Evaluator idea-detail view
  (Phase 2 ships a generic key–value list only; rich per-category presentation is Phase 3+).
- Admin idea-detail page creation (no Admin idea-detail view exists in Phase 2; deferred).
- Editing submitted extra fields or changing the category post-submission.
- Draft saving of partially completed extra fields (Phase 4).
- File attachments for individual extra-field entries.

## Clarifications

### Session 2026-05-15

- Q: Should `urgency` render pre-selected to "medium" or require an explicit Submitter choice? → A: **Pre-selected to "medium"** — the form renders with medium already set; the Submitter can change it but the field is submittable without interaction.
- Q: Should financial number fields (`estimated_savings_usd`, `implementation_cost_usd`) have an upper bound? → A: Yes — both fields are capped at **999,999,999** (enforced client and server side). `payback_period_months` retains its existing 1–120 range.
- Q: Can a Submitter update extra fields (without changing category) before an Evaluator claims the idea? → A: No — `extra_fields` are **immutable from the moment of submission**. No editing endpoint for extra fields is included in Phase 2; editing is deferred entirely to Phase 4.
- Q: What should Phase 2 ship for Evaluators and Admins viewing an idea's extra fields — generic key–value list, no rendering, or raw JSON? → A: Phase 2 ships a **generic key–value list** on the **Evaluator** idea-detail page only; Admin idea-detail page does not exist in Phase 2 (deferred); styled per-category rendering deferred to Phase 3.

# REST API Contract Delta: Phase 2 Smart Submission Forms

**Generated**: 2026-05-15
**Scope**: Changes to the Phase 1 REST API contract only. All Phase 1 endpoints not listed
here are unchanged. Full Phase 1 contract: `specs/001-phase-1-core-portal/contracts/rest-api.md`

---

## Modified Endpoints

### `POST /ideas` — Create Idea

**Change**: `extra_fields` optional field added to request body.

#### Request Body (changes only)

```json
{
  "title": "string",
  "description": "string",
  "category": "string",
  "expected_impact": "string",
  "extra_fields": {
    "...": "..."
  }
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `extra_fields` | object | No | Per-category extra data. Omitting is equivalent to `{}`. Unknown keys are silently stripped. Validated against category-specific rules (see below). |

#### Per-Category `extra_fields` Schemas

**Cost Reduction**
```json
{
  "estimated_savings_usd": 50000.00,
  "payback_period_months": 18,
  "implementation_cost_usd": 12000.00
}
```
All fields optional. Numeric range: `estimated_savings_usd` and `implementation_cost_usd`
in [0, 999999999]; `payback_period_months` in [1, 120].

**Process Improvement**
```json
{
  "affected_team": "Supply Chain",
  "time_saved_hours_per_week": 4.5,
  "involves_automation": true
}
```
`affected_team` required (max 100 chars). Others optional.

**Customer Experience**
```json
{
  "customer_segment": "Enterprise",
  "satisfaction_metric": "NPS",
  "urgency": "medium"
}
```
`customer_segment` required (max 100 chars). `urgency` required; enum: `low | medium | high`.

**Technology & Innovation**
```json
{
  "technology_stack": "React, Python, PostgreSQL",
  "complexity": "high",
  "requires_external_expertise": false
}
```
All three fields required. `complexity` enum: `low | medium | high`.
`technology_stack` max 255 chars.

**People & Culture**
```json
{
  "affected_employee_group": "Engineering",
  "hr_sub_category": "learning",
  "scope": "department"
}
```
All three fields required.
`hr_sub_category` enum: `wellbeing | learning | diversity | recognition | other`.
`scope` enum: `team | department | company-wide`.

**Other**
```json
{
  "additional_context": "Optional free text"
}
```
All fields optional.

#### Error Responses (new)

| Status | Condition |
|---|---|
| `422 Unprocessable Entity` | `extra_fields` contains a missing required field, a value outside allowed range, or an invalid enum value for the selected category. Response body contains Pydantic field-level error detail. |

#### Success Response — `201 Created`

`extra_fields` object is now included:

```json
{
  "id": 42,
  "submitter_id": 7,
  "title": "Reduce warehouse costs",
  "description": "...",
  "category": "Cost Reduction",
  "expected_impact": "...",
  "status": "submitted",
  "created_at": "2026-05-15T09:00:00Z",
  "status_changed_at": "2026-05-15T09:00:00Z",
  "is_overdue": false,
  "attachment": null,
  "evaluation": null,
  "extra_fields": {
    "estimated_savings_usd": 50000.0,
    "payback_period_months": 18
  }
}
```

---

### `GET /ideas/{idea_id}` — Get Idea Detail

**Change**: `extra_fields` field added to response body.

```json
{
  "id": 42,
  "...",
  "extra_fields": {
    "technology_stack": "React, Python",
    "complexity": "high",
    "requires_external_expertise": false
  }
}
```

- Always present. `{}` (empty object) for Phase 1 rows or ideas submitted without extra fields.
- Never `null`.

---

### `GET /ideas/mine` — List Submitter's Ideas

**Change**: `extra_fields` field added to each item in `items[]`.

```json
{
  "items": [
    {
      "id": 42,
      "title": "...",
      "category": "Cost Reduction",
      "status": "submitted",
      "created_at": "2026-05-15T09:00:00Z",
      "is_overdue": false,
      "extra_fields": {}
    }
  ],
  "total": 1,
  "page": 1,
  "page_size": 20
}
```

---

### `GET /ideas` — Admin: List All Ideas

**Change**: `extra_fields` field added to each item in `items[]` (same shape as above).

---

## Unchanged Endpoints

| Endpoint | Status |
|---|---|
| `POST /auth/register` | Unchanged |
| `POST /auth/login` | Unchanged |
| `POST /auth/refresh` | Unchanged |
| `POST /auth/logout` | Unchanged |
| `POST /ideas/{id}/attachment` | Unchanged |
| `GET /ideas/{id}/attachment` | Unchanged |
| `PATCH /ideas/{id}/status` | Unchanged |
| `GET /users` | Unchanged |
| `PATCH /users/{id}` | Unchanged |
| `GET /admin/metrics` | Unchanged |

---

## No New Endpoints

Phase 2 adds no new API endpoints. All changes are additive fields on existing endpoints.
`extra_fields` is immutable post-submission — no `PATCH /ideas/{id}/extra_fields` endpoint
exists in Phase 2 (deferred to Phase 4).

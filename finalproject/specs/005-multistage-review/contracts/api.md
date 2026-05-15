# API Contracts: Multi-Stage Review Pipeline

**Feature**: 005-multistage-review | **Date**: 2026-05-15  
**Base URL**: `http://localhost:8000`  
**Auth**: All endpoints require `Authorization: Bearer <access_token>`. Roles noted per endpoint.

---

## New Endpoints

### 1. `GET /stages`

List all pipeline stages with their valid outcomes.

**Auth**: Any authenticated user (submitter, evaluator, admin)  
**Router file**: `backend/app/routers/stages.py`

**Response `200 OK`**

```json
[
  {
    "id": 1,
    "name": "Initial Screening",
    "display_order": 1,
    "description": "First-pass triage by an evaluator to confirm the idea is coherent and on-topic.",
    "valid_outcomes": [
      { "outcome": "pass", "is_rejection": false },
      { "outcome": "reject_early", "is_rejection": true }
    ],
    "advances_to_status": "technical_review"
  },
  {
    "id": 2,
    "name": "Technical Review",
    "display_order": 2,
    "description": "Evaluator assesses technical feasibility.",
    "valid_outcomes": [
      { "outcome": "feasible", "is_rejection": false },
      { "outcome": "needs_revision", "is_rejection": false },
      { "outcome": "reject", "is_rejection": true }
    ],
    "advances_to_status": "business_review"
  },
  {
    "id": 3,
    "name": "Business Impact Assessment",
    "display_order": 3,
    "description": "Evaluator rates the potential business impact.",
    "valid_outcomes": [
      { "outcome": "high_impact", "is_rejection": false },
      { "outcome": "low_impact", "is_rejection": false },
      { "outcome": "reject", "is_rejection": true }
    ],
    "advances_to_status": "final_review"
  },
  {
    "id": 4,
    "name": "Final Selection",
    "display_order": 4,
    "description": "Admin makes the final approval or rejection decision.",
    "valid_outcomes": [
      { "outcome": "accepted", "is_rejection": false },
      { "outcome": "reject", "is_rejection": true }
    ],
    "advances_to_status": "approved"
  }
]
```

---

### 2. `POST /ideas/{idea_id}/advance`

Submit a stage review and advance (or terminate) the idea's pipeline position.

**Auth**: `evaluator` or `admin`. Stage 4 (`Final Selection`) requires `admin` role — evaluators receive `403` if they attempt to submit a stage-4 review.  
**Router file**: `backend/app/routers/stages.py`

**Path parameters**

| Param     | Type    | Description |
|-----------|---------|-------------|
| `idea_id` | integer | Target idea |

**Request body** (`application/json`)

```json
{
  "stage_id": 2,
  "outcome": "feasible",
  "comment": "Architecture is sound, implementation effort is moderate."
}
```

| Field      | Type          | Required | Validation                                           |
|------------|---------------|----------|------------------------------------------------------|
| `stage_id` | integer       | Yes      | Must be the next expected stage for the idea's current status |
| `outcome`  | string        | Yes      | Must be in the stage's `valid_outcomes` list         |
| `comment`  | string / null | No       | Required when outcome is `needs_revision` or a rejection outcome |

**Response `200 OK`** — Updated idea detail

```json
{
  "id": 42,
  "title": "AI-Powered Onboarding",
  "status": "business_review",
  ...
}
```

**Error responses**

| HTTP | Condition                                                         |
|------|-------------------------------------------------------------------|
| 401  | Missing or invalid JWT                                            |
| 403  | Role not `evaluator` or `admin`; or stage 4 attempted by evaluator|
| 404  | `idea_id` not found                                               |
| 409  | Same evaluator already submitted a review for this stage+idea     |
| 422  | `stage_id` does not match the idea's current pipeline position    |
| 422  | `outcome` not in stage's `valid_outcomes`                         |
| 422  | Comment required but missing (rejection or `needs_revision`)      |

---

### 3. `GET /ideas/{idea_id}/reviews`

List all stage reviews recorded for an idea, ordered by `reviewed_at` ascending.

**Auth**: `evaluator` or `admin`  
**Router file**: `backend/app/routers/stages.py`

**Path parameters**

| Param     | Type    | Description |
|-----------|---------|-------------|
| `idea_id` | integer | Target idea |

**Response `200 OK`**

```json
[
  {
    "id": 1,
    "idea_id": 42,
    "stage_id": 1,
    "reviewer_id": 7,
    "outcome": "pass",
    "comment": null,
    "reviewed_at": "2026-05-15T10:00:00Z",
    "stage_name": "Initial Screening"
  },
  {
    "id": 2,
    "idea_id": 42,
    "stage_id": 2,
    "reviewer_id": 9,
    "outcome": "feasible",
    "comment": "Architecture is sound.",
    "reviewed_at": "2026-05-16T09:30:00Z",
    "stage_name": "Technical Review"
  }
]
```

**Error responses**

| HTTP | Condition                         |
|------|-----------------------------------|
| 401  | Missing or invalid JWT            |
| 403  | Role not `evaluator` or `admin`   |
| 404  | `idea_id` not found               |

---

## Modified Endpoints

### `GET /ideas` (evaluator/admin queue)

**Change**: Add optional `stage` query parameter to filter by `idea.status`.

**New query parameter**

| Param   | Type   | Required | Description                                          |
|---------|--------|----------|------------------------------------------------------|
| `stage` | string | No       | Filter by idea status (e.g., `technical_review`, `business_review`) |

**Example**: `GET /ideas?stage=technical_review`

> Implementation: add `if stage: query = query.filter(Idea.status == stage)` in `idea_service.get_queue()`.

---

## Unchanged Endpoints (Reference)

These endpoints are unaffected by Phase 5 and are listed for completeness.

| Method | Path                         | Role(s)          | Notes                          |
|--------|------------------------------|------------------|--------------------------------|
| POST   | `/ideas`                     | submitter        | Create idea (draft or submit)  |
| GET    | `/ideas/mine`                | submitter        | My ideas list                  |
| PATCH  | `/ideas/{id}`                | submitter        | Edit draft or promote to submitted |
| DELETE | `/ideas/{id}`                | submitter        | Delete own draft               |
| GET    | `/ideas/{id}`                | any authenticated| Idea detail                    |
| PATCH  | `/ideas/{id}/status`         | admin            | Legacy single-step evaluation  |
| POST   | `/auth/login`                | public           | Obtain JWT                     |
| POST   | `/auth/refresh`              | authenticated    | Refresh JWT                    |
| POST   | `/auth/register`             | public           | Create account                 |

# API Contracts: Phase 4 — Draft Management

**Date**: 2026-05-15
**Spec**: [spec.md](../spec.md)
**Data Model**: [data-model.md](../data-model.md)

Base URL: `http://localhost:8000`
Authentication: `Authorization: Bearer <access_token>` (required on all endpoints)

---

## Modified Endpoints

### `POST /ideas` — Create Idea or Draft

**Change from Phase 3**: Add optional `intent` form field. Behaviour is identical to today when `intent` is omitted or `"submit"`.

**Request** `multipart/form-data`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `title` | string | Always | 1–255 chars |
| `category` | string | Always | Must be in `VALID_CATEGORIES` |
| `description` | string | When `intent="submit"` | Min 1 char |
| `expected_impact` | string | When `intent="submit"` | Min 1 char |
| `extra_fields_json` | string (JSON) | When `intent="submit"` and category has required extra fields | JSON object |
| `intent` | `"draft"` \| `"submit"` | No | Default: `"submit"` |
| `attachments` | File[] | No | Max 5, each ≤10 MB, PNG/JPG/PDF/DOCX |

**Responses**

| Status | Condition | Body |
|--------|-----------|------|
| `201 Created` | Success | `IdeaDetailResponse` |
| `400 Bad Request` | File validation failure | `{"detail": "..."}` |
| `422 Unprocessable Entity` | Missing required fields (on submit intent) | FastAPI validation errors |
| `403 Forbidden` | Authenticated user does not have `submitter` role | `{"detail": "Forbidden"}` |

---

### `GET /ideas` — Admin List (Draft Exclusion)

**Change from Phase 3**: Drafts are always excluded regardless of `status` filter parameter.

**No request changes.** Filter `Idea.status != "draft"` is applied before all other filters.

---

## New Endpoints

### `PATCH /ideas/{id}` — Update Draft

Re-saves or submits an existing draft. Only the owning submitter may call this.

**Auth required**: `submitter` role; must own the idea.

**Request** `multipart/form-data`

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `title` | string | Always | 1–255 chars |
| `category` | string | Always | Must be in `VALID_CATEGORIES` |
| `description` | string | When `intent="submit"` | Min 1 char |
| `expected_impact` | string | When `intent="submit"` | Min 1 char |
| `extra_fields_json` | string (JSON) | When `intent="submit"` and required | JSON object |
| `intent` | `"draft"` \| `"submit"` | No | Default: `"draft"` |
| `attachments_to_remove_json` | string (JSON) | No | JSON array of attachment IDs to delete, e.g. `[3, 7]` |
| `attachments` | File[] | No | New files to add (counted with existing) |

**Responses**

| Status | Condition | Body |
|--------|-----------|------|
| `200 OK` | Success | `IdeaDetailResponse` (with updated `status` and `updated_at`) |
| `400 Bad Request` | File count/size/type validation failure | `{"detail": "..."}` |
| `403 Forbidden` | Authenticated user does not own this idea | `{"detail": "Forbidden"}` |
| `404 Not Found` | Idea does not exist | `{"detail": "Not found"}` |
| `409 Conflict` | Idea is not a draft (already submitted) | `{"detail": "Only draft ideas can be edited"}` |
| `422 Unprocessable Entity` | Missing required fields when `intent="submit"` | FastAPI validation errors |

**Attachment rules on PATCH**:
- IDs in `attachments_to_remove_json` are deleted from disk and DB.
- New `attachments` files are validated and stored.
- Combined count (existing − removed + new) must not exceed 5.

---

### `DELETE /ideas/{id}` — Delete Draft

Permanently deletes a draft and all its associated attachments.

**Auth required**: `submitter` role; must own the idea.

**Request**: No body.

**Responses**

| Status | Condition | Body |
|--------|-----------|------|
| `204 No Content` | Success | (empty) |
| `403 Forbidden` | Authenticated user does not own this idea | `{"detail": "Forbidden"}` |
| `404 Not Found` | Idea does not exist | `{"detail": "Not found"}` |
| `409 Conflict` | Idea is not a draft (submitted ideas cannot be deleted) | `{"detail": "Only draft ideas can be deleted"}` |

---

## `IdeaDetailResponse` — Updated Schema

All existing fields remain. One new field added:

```json
{
  "id": 42,
  "submitter_id": 7,
  "title": "My Draft",
  "description": null,
  "category": "Cost Reduction",
  "expected_impact": null,
  "status": "draft",
  "created_at": "2026-05-15T10:00:00",
  "status_changed_at": null,
  "updated_at": "2026-05-15T10:05:30",
  "is_overdue": false,
  "extra_fields": {},
  "attachment": null,
  "evaluation": null
}
```

---

## Evaluator/Admin Visibility

Evaluator endpoints (`GET /evaluator/ideas`, idea detail) already filter by status. Drafts are excluded from all non-submitter-specific queries. No evaluator or admin endpoint changes are required beyond the admin `GET /ideas` exclusion.

Submitter `GET /ideas/mine` returns **all** statuses including `"draft"`. The frontend separates the list client-side.

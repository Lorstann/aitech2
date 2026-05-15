# REST API Contract: Phase 1 Core Portal — InnovatEPAM Portal

**Date**: 2026-05-15  
**Branch**: `001-phase-1-core-portal`  
**Base URL**: `http://localhost:8000/api/v1` (dev)  
**Auth**: Bearer JWT access token in `Authorization` header, except `/auth/*` endpoints.  
**Content-Type**: `application/json` unless noted as `multipart/form-data`.

---

## Auth (`/auth`)

### POST /auth/register
Register a new account.

**Auth required**: No  
**Request body**:
```json
{ "email": "string", "password": "string (min 8 chars)" }
```
**Responses**:
| Status | Description |
|--------|-------------|
| `201` | `{ "id": int, "email": string, "role": "submitter", "created_at": datetime }` |
| `409` | Email already registered |
| `422` | Validation error (short password, invalid email) |

---

### POST /auth/login
Obtain access + refresh token pair.

**Auth required**: No  
**Request body**:
```json
{ "email": "string", "password": "string" }
```
**Responses**:
| Status | Description |
|--------|-------------|
| `200` | `{ "access_token": string, "refresh_token": string, "token_type": "bearer" }` |
| `401` | Invalid credentials |
| `422` | Inactive account |
| `429` | Account locked — `{ "detail": "Account locked until {ISO datetime}" }` |

---

### POST /auth/refresh
Rotate refresh token and get a new access token.

**Auth required**: No (refresh token in body)  
**Request body**:
```json
{ "refresh_token": "string" }
```
**Responses**:
| Status | Description |
|--------|-------------|
| `200` | `{ "access_token": string, "refresh_token": string, "token_type": "bearer" }` |
| `401` | Invalid or expired refresh token |

---

### POST /auth/logout
Revoke the current refresh token.

**Auth required**: Yes  
**Request body**:
```json
{ "refresh_token": "string" }
```
**Responses**:
| Status | Description |
|--------|-------------|
| `204` | Token revoked |
| `401` | Unauthenticated |

---

## Ideas — Submitter (`/ideas`)

### POST /ideas
Submit a new idea (Submitter only).

**Auth required**: Yes — `submitter` or `admin`  
**Content-Type**: `application/json`  
**Request body**:
```json
{
  "title": "string (required)",
  "description": "string (required)",
  "category": "Process Improvement | Cost Reduction | Customer Experience | Technology & Innovation | People & Culture | Other",
  "expected_impact": "string (required)"
}
```
**Responses**:
| Status | Description |
|--------|-------------|
| `201` | `IdeaResponse` (see schema below) |
| `401` | Unauthenticated |
| `422` | Validation error |

---

### GET /ideas/mine
List the authenticated Submitter's own ideas (paginated).

**Auth required**: Yes — `submitter` or `admin`  
**Query params**: `?page=1&page_size=20` (max page_size 100)  
**Responses**:
| Status | Description |
|--------|-------------|
| `200` | `{ "items": [IdeaListItem], "total": int, "page": int, "page_size": int }` |
| `401` | Unauthenticated |

---

### GET /ideas/{idea_id}
Get detail of a specific idea.

**Auth required**: Yes  
**Rules**: Submitters may only access their own ideas (403 otherwise). Admins access any.  
**Responses**:
| Status | Description |
|--------|-------------|
| `200` | `IdeaDetailResponse` (see schema below) |
| `401` | Unauthenticated |
| `403` | Forbidden (Submitter accessing another user's idea) |
| `404` | Not found |

---

## Ideas — Evaluator (`/ideas` + `/ideas/{id}/status`)

### GET /ideas
List all ideas (Admin only). Supports filtering and pagination.

**Auth required**: Yes — `admin`  
**Query params**:
```
?status=submitted|under_review|accepted|rejected
&category=<category_value>
&page=1
&page_size=20
```
Multiple filters are AND-combined.  
**Responses**:
| Status | Description |
|--------|-------------|
| `200` | `{ "items": [IdeaListItem], "total": int, "page": int, "page_size": int }` |
| `401` | Unauthenticated |
| `403` | Forbidden (non-admin) |

---

### PATCH /ideas/{idea_id}/status
Transition idea status. Used by Evaluator to claim (`under_review`) and decide.

**Auth required**: Yes — `admin`  
**Request body**:
```json
{ "status": "under_review" }
```
or (for terminal decision):
```json
{ "status": "accepted | rejected", "comment": "string (required, 1–2000 chars)" }
```
**Responses**:
| Status | Description |
|--------|-------------|
| `200` | Updated `IdeaDetailResponse` |
| `401` | Unauthenticated |
| `403` | Forbidden |
| `404` | Not found |
| `409` | Concurrent claim conflict — `{ "detail": "Idea is already under review" }` |
| `422` | Invalid transition / missing comment / terminal idea |

---

## Files (`/ideas/{idea_id}/attachment`)

### POST /ideas/{idea_id}/attachment
Upload the single attachment for an idea.

**Auth required**: Yes — must be the idea's Submitter  
**Content-Type**: `multipart/form-data`  
**Form field**: `file` (binary)  
**Constraints**: ≤ 10 MB; PDF/DOCX/PNG/JPG/XLSX; MIME validated via magic bytes  
**Responses**:
| Status | Description |
|--------|-------------|
| `201` | `AttachmentResponse` (see schema below) |
| `400` | Idea already has an attachment |
| `401` | Unauthenticated |
| `403` | Forbidden (not the idea's submitter) |
| `404` | Idea not found |
| `422` | File too large / disallowed MIME type |

---

### GET /ideas/{idea_id}/attachment
Download the attachment for an idea.

**Auth required**: Yes  
**Rules**: Submitter (own idea only) or Admin.  
**Responses**:
| Status | Description |
|--------|-------------|
| `200` | File binary stream, `Content-Disposition: attachment; filename=...` |
| `401` | Unauthenticated |
| `403` | Forbidden |
| `404` | Idea or attachment not found |

---

## Users — Admin (`/users`)

### GET /users
Search and list all registered users (Admin only).

**Auth required**: Yes — `admin`  
**Query params**: `?q=<email_or_name>&page=1&page_size=20`  
**Responses**:
| Status | Description |
|--------|-------------|
| `200` | `{ "items": [UserListItem], "total": int, "page": int, "page_size": int }` |
| `401` | Unauthenticated |
| `403` | Forbidden |

---

### PATCH /users/{user_id}
Update a user's role or active status (Admin only).

**Auth required**: Yes — `admin`  
**Request body** (one or both fields):
```json
{ "role": "submitter | admin", "is_active": true | false }
```
**Responses**:
| Status | Description |
|--------|-------------|
| `200` | `UserResponse` |
| `401` | Unauthenticated |
| `403` | Forbidden |
| `404` | User not found |
| `422` | Validation error |

---

## Admin Metrics (`/admin/metrics`)

### GET /admin/metrics
Get portal-wide metrics (Admin only).

**Auth required**: Yes — `admin`  
**Responses**:
| Status | Description |
|--------|-------------|
| `200` | `{ "total_submissions": int, "avg_turnaround_business_days": float \| null }` |
| `401` | Unauthenticated |
| `403` | Forbidden |

`avg_turnaround_business_days` is `null` when no evaluated ideas exist yet.

---

## Shared Response Schemas

### IdeaListItem
```json
{
  "id": int,
  "title": "string",
  "category": "string",
  "status": "submitted | under_review | accepted | rejected",
  "is_overdue": bool,
  "created_at": "ISO 8601 datetime",
  "submitter_id": int
}
```

### IdeaDetailResponse
```json
{
  "id": int,
  "title": "string",
  "description": "string",
  "category": "string",
  "expected_impact": "string",
  "status": "string",
  "is_overdue": bool,
  "created_at": "ISO 8601 datetime",
  "status_changed_at": "ISO 8601 datetime",
  "submitter_id": int,
  "attachment": "AttachmentResponse | null",
  "evaluation": "EvaluationResponse | null"
}
```

### AttachmentResponse
```json
{
  "id": int,
  "idea_id": int,
  "display_filename": "string",
  "mime_type": "string",
  "file_size_bytes": int,
  "uploaded_at": "ISO 8601 datetime"
}
```
Note: `storage_path` is never returned to clients.

### EvaluationResponse
```json
{
  "id": int,
  "decision": "accepted | rejected",
  "comment": "string",
  "evaluated_at": "ISO 8601 datetime",
  "evaluator_id": int
}
```

### UserResponse
```json
{
  "id": int,
  "email": "string",
  "role": "submitter | admin",
  "is_active": bool,
  "created_at": "ISO 8601 datetime"
}
```

### UserListItem
```json
{
  "id": int,
  "email": "string",
  "role": "submitter | admin",
  "is_active": bool
}
```

---

## Error Response Shape

All error responses use the FastAPI default:
```json
{ "detail": "string" }
```
Validation errors (422) use:
```json
{ "detail": [{ "loc": [...], "msg": "string", "type": "string" }] }
```

---

## Security Notes

- `hashed_password` and `storage_path` are NEVER returned in any API response.
- `role` is NEVER present in the JWT payload.
- All file downloads served via the backend (not direct filesystem URLs).
- `Content-Disposition: attachment` enforced on file download to prevent inline execution.
- Rate limiting for `/auth/login` is enforced at application level (FR-022), not reverse proxy.

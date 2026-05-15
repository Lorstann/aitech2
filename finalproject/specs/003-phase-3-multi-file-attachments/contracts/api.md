# API Contracts: Phase 3 — Multiple File Attachments with Preview

**Date**: 2026-05-15
**Base URL**: `http://localhost:8000`
**Auth**: Bearer JWT in `Authorization` header (all endpoints require authentication)

---

## Changed Endpoint: POST /ideas

Replaces the existing JSON endpoint. Now accepts `multipart/form-data`.

### Request

```
POST /ideas
Content-Type: multipart/form-data
Authorization: Bearer <token>
Role required: submitter
```

| Field | Form Type | Required | Validation |
|-------|-----------|----------|------------|
| `title` | `Form` (string) | ✅ | 1–255 chars |
| `description` | `Form` (string) | ✅ | min 1 char |
| `category` | `Form` (string) | ✅ | must be a valid category slug |
| `expected_impact` | `Form` (string) | ✅ | min 1 char |
| `extra_fields_json` | `Form` (string) | No | JSON-encoded object; default `"{}"` |
| `attachments` | `File` (UploadFile, repeated) | No | 0–5 files; each ≤10 MB; total ≤25 MB; PNG/JPG/PDF/DOCX only |

**Example (curl)**:
```bash
curl -X POST http://localhost:8000/ideas \
  -H "Authorization: Bearer $TOKEN" \
  -F "title=AI Automation Tool" \
  -F "description=Automate repetitive HR tasks" \
  -F "category=process_improvement" \
  -F "expected_impact=Save 2hrs/week per employee" \
  -F 'extra_fields_json={"affected_teams":["HR","Finance"]}' \
  -F "attachments=@proposal.pdf" \
  -F "attachments=@diagram.png"
```

### Response `201 Created`

Same shape as existing `IdeaDetailResponse`. No change to response schema.

### Error Responses

| Status | Condition |
|--------|-----------|
| `400 Bad Request` | More than 5 attachments provided |
| `413 Request Entity Too Large` | Single file >10 MB or total >25 MB |
| `422 Unprocessable Entity` | Field validation failure; unsupported MIME type |
| `403 Forbidden` | Caller does not have `submitter` role |

---

## New Endpoint: GET /ideas/{idea_id}/attachments

Returns the ordered list of all attachments for an idea.

### Request

```
GET /ideas/{idea_id}/attachments
Authorization: Bearer <token>
Role required: any authenticated user
```

Access rules (per FR-014):
- Submitters may only request attachments for their own ideas (returns `403` otherwise).
- Evaluators and admins may request attachments for any idea.

### Response `200 OK`

```json
[
  {
    "id": 7,
    "idea_id": 42,
    "display_filename": "proposal.pdf",
    "mime_type": "application/pdf",
    "file_size_bytes": 204800,
    "uploaded_at": "2026-05-15T10:23:00Z",
    "download_url": "/attachments/7/download"
  },
  {
    "id": 8,
    "idea_id": 42,
    "display_filename": "diagram.png",
    "mime_type": "image/png",
    "file_size_bytes": 51200,
    "uploaded_at": "2026-05-15T10:23:01Z",
    "download_url": "/attachments/8/download"
  }
]
```

Ordered by `uploaded_at` ascending (oldest first, per FR-017).

**Schema: `AttachmentListItem`**

| Field | Type | Notes |
|-------|------|-------|
| `id` | integer | Attachment PK |
| `idea_id` | integer | Parent idea ID |
| `display_filename` | string | Original filename |
| `mime_type` | string | Detected MIME type |
| `file_size_bytes` | integer | File size in bytes |
| `uploaded_at` | datetime (ISO 8601 UTC) | Upload timestamp |
| `download_url` | string | Relative URL to download endpoint |

### Error Responses

| Status | Condition |
|--------|-----------|
| `403 Forbidden` | Submitter requesting another user's idea's attachments |
| `404 Not Found` | Idea does not exist |

---

## New Endpoint: GET /attachments/{attachment_id}/download

Streams the file to the client.

### Request

```
GET /attachments/{attachment_id}/download
Authorization: Bearer <token>
Role required: any authenticated user
```

Access rules (same as above — submitter must own the parent idea).

### Response `200 OK`

Binary file stream.

```
Content-Type: <mime_type>
Content-Disposition: attachment; filename="proposal.pdf"
```

### Error Responses

| Status | Condition |
|--------|-----------|
| `403 Forbidden` | Submitter requesting another user's attachment |
| `404 Not Found` | Attachment record not found, or file missing from disk (per FR-016) |

---

## Deprecated Endpoint: POST /ideas/{idea_id}/attachment

The single-file upload endpoint is removed and replaced by the updated `POST /ideas` endpoint (FR-008: all files in one request).

**Transition**: existing frontend `SubmitIdea` page switches from the two-step flow to the single multipart submission.

---

## Deprecated Endpoint: GET /ideas/{idea_id}/attachment

Replaced by `GET /ideas/{idea_id}/attachments` (plural) and `GET /attachments/{id}/download`.

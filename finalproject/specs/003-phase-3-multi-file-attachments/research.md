# Research: Phase 3 — Multiple File Attachments with Preview

**Date**: 2026-05-15
**Branch**: `feature/003-phase-3-multi-file-attachments`

---

## Existing Codebase Inventory

Before any implementation, a read-only audit of the existing code was performed. Findings:

| File | Relevant State |
|------|---------------|
| `backend/app/models/attachment.py` | `Attachment` model exists; `idea_id` has `unique=True` (one-to-one constraint). Must be dropped. |
| `backend/app/models/idea.py` | **No `attachment_path` column.** The spec's "legacy migration" assumption does not apply — there is no legacy column; only the `Attachment` table with a unique constraint. |
| `backend/app/routers/files.py` | `POST /ideas/{id}/attachment` (single upload) + `GET /ideas/{id}/attachment` (single download). Both must be extended or replaced. |
| `backend/app/services/file_service.py` | `validate_and_store()` for single file. Explicitly rejects a second attachment via `if existing`. Allowed MIME types are broader than the spec requires. Must be rewritten. |
| `backend/app/schemas/attachment.py` | `AttachmentResponse` has `id`, `display_filename`, `mime_type`, `file_size_bytes`, `uploaded_at`. Missing `idea_id` and `url` fields needed for Phase 3 list endpoint. |
| `frontend/src/api/ideas.ts` | `createIdea` sends JSON. Must switch to `FormData` + `multipart/form-data`. |
| `frontend/src/api/` | No `files.ts` module. Need to create for attachment list + download URL helpers. |

---

## Q1: Alembic Migration — Dropping UNIQUE Constraint on SQLite

**Decision**: Use `op.batch_alter_table` (SQLAlchemy batch mode).

**Rationale**: SQLite does not support `ALTER TABLE DROP CONSTRAINT`. Alembic's `batch_alter_table` context manager transparently rewrites the table (CREATE new → copy → DROP old → rename), which is the only portable way to change constraints on SQLite. PostgreSQL supports `ALTER TABLE DROP CONSTRAINT` natively, so the same migration using `batch_alter_table` generates correct DDL on both.

**Alternatives considered**:
- Raw `op.execute("DROP TABLE ...")` — fragile, loses data if schema drift exists, not portable.
- Dialect-branching (`if dialect == 'sqlite'`) — works but doubles migration complexity and is unnecessary since `batch_alter_table` handles both dialects.

**Migration pattern**:
```python
def upgrade() -> None:
    with op.batch_alter_table("attachments", schema=None) as batch_op:
        batch_op.drop_constraint("idea_id", type_="unique")

def downgrade() -> None:
    with op.batch_alter_table("attachments", schema=None) as batch_op:
        batch_op.create_unique_constraint("idea_id", ["idea_id"])
```

---

## Q2: FastAPI — Multi-file Upload Combined with Form Fields

**Decision**: Change `POST /ideas` to `multipart/form-data` using `Form()` for text fields and `File(default=[])` for `List[UploadFile]`.

**Rationale**: FastAPI cannot mix a JSON body with file uploads in one request. `multipart/form-data` is the standard for combined text + file payloads. `extra_fields` (dynamic category-specific fields) is sent as a JSON-encoded string in a Form field and parsed in the handler.

**Alternatives considered**:
- Two-step flow (create idea as JSON first, then upload files) — violates FR-008 ("single request") and creates partial-save risk (idea exists but files never uploaded).
- Separate `/ideas/{id}/attachments` upload endpoint triggered by the frontend right after idea creation — also violates FR-008; falls back to Phase 1 pattern.

**Endpoint signature pattern**:
```python
@router.post("", ...)
async def create_idea(
    title: str = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    expected_impact: str = Form(...),
    extra_fields_json: str = Form(default="{}"),
    attachments: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("submitter")),
) -> IdeaDetailResponse:
    extra_fields = json.loads(extra_fields_json)
    ...
```

When no files are uploaded, `attachments` defaults to `[]` — no special handling required.

**Frontend (`FormData`)**:
```typescript
const fd = new FormData();
fd.append("title", data.title);
fd.append("extra_fields_json", JSON.stringify(data.extra_fields ?? {}));
files.forEach(f => fd.append("attachments", f));
await axios.post("/ideas", fd);  // axios sets Content-Type automatically
```

---

## Q3: Total Payload Size Validation

**Decision**: Raise Uvicorn `limit_max_size` to 30 MB; validate sizes by streaming each file in 512 KB chunks.

**Rationale**:
- Uvicorn's default body size limit is **16 MB** — a 25 MB upload would be rejected by the server before the handler runs. The limit must be raised explicitly.
- Reading all files at once is wasteful. Chunk-based streaming validates individual (10 MB) and total (25 MB) sizes without reading the entire body twice.
- Raising to 30 MB (not exactly 25 MB) leaves headroom for multipart envelope overhead.

**Alternatives considered**:
- Middleware-based size check — runs before file parsing, so cannot distinguish which file exceeded the limit; worse UX.
- Trusting the `Content-Length` header — client-supplied and untrustworthy; must still read and validate.

**Uvicorn start command** (updated in `README`):
```bash
uvicorn app.main:app --reload --port 8000 --limit-max-size 30000000
```

**Service pattern** (chunk streaming):
```python
total_size = 0
for upload in uploads:
    file_bytes = b""
    async for chunk in upload:           # streams in ~64 KB chunks
        file_bytes += chunk
        total_size += len(chunk)
        if len(file_bytes) > MAX_FILE_SIZE:   # 10 MB
            raise HTTPException(413, ...)
        if total_size > MAX_TOTAL_SIZE:        # 25 MB
            raise HTTPException(413, ...)
```

---

## Codebase Gap Summary

| Gap | Impact | Resolved By |
|-----|--------|-------------|
| `unique=True` on `attachments.idea_id` | Blocks multi-attachment insert | Alembic batch migration |
| `idea.attachment_path` column assumed — does not exist | No legacy data migration needed | Update spec assumption (already done in clarification) |
| `file_service.validate_and_store` is single-file only | Cannot process multi-file | Rewrite service |
| MIME types too broad (includes ZIP, CSV, TXT) | Violates FR-003 | Narrow in service |
| Uvicorn 16 MB default limit | 25 MB payloads rejected before handler | `--limit-max-size 30000000` |
| `POST /ideas` sends JSON | Cannot include files | Switch to `multipart/form-data` |
| No `GET /ideas/{id}/attachments` endpoint | FR-009 / FR-010 not met | Add to files router |
| No `GET /attachments/{id}/download` endpoint | FR-011 not met | Add to files router |
| No frontend attachment components | All of P3 UI | Create `FileDropZone`, `AttachmentCard` |

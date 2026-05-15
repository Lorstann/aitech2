# Data Model: Phase 3 — Multiple File Attachments with Preview

**Date**: 2026-05-15
**Branch**: `feature/003-phase-3-multi-file-attachments`

---

## Entity: Attachment (existing — modified)

Represents a single uploaded file linked to one idea.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | INTEGER | PK, autoincrement | Surrogate key |
| `idea_id` | INTEGER | FK → `ideas.id`, NOT NULL, **index** | ~~UNIQUE~~ constraint dropped — now one-to-many |
| `display_filename` | VARCHAR(100) | NOT NULL | Original filename as submitted by the user (sanitised, max 100 chars) |
| `mime_type` | VARCHAR(127) | NOT NULL | Detected MIME type (magic-byte validated), e.g. `image/png` |
| `file_size_bytes` | INTEGER | NOT NULL | File size in bytes at upload time |
| `storage_path` | VARCHAR(512) | NOT NULL | Relative path from `FILE_STORAGE_PATH` root, e.g. `42/550e8400-report.pdf` |
| `uploaded_at` | DATETIME | NOT NULL, default=now(UTC) | Creation timestamp; used for ordering (ascending = oldest first) |

### Constraints Changed

| Constraint | Before | After | Migration |
|-----------|--------|-------|-----------|
| `UNIQUE(idea_id)` | Present | **Removed** | `op.batch_alter_table` — see migration plan |

### Allowed MIME Types (narrowed from Phase 1)

| User-visible type | MIME type |
|---|---|
| PNG | `image/png` |
| JPG / JPEG | `image/jpeg` |
| PDF | `application/pdf` |
| DOCX | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` |

All other MIME types rejected with HTTP 422.

### File Storage Layout

```
FILE_STORAGE_PATH/           (e.g. ./uploads/)
└── {idea_id}/               (one directory per idea)
    ├── {uuid}-{filename}    (first attachment)
    └── {uuid}-{filename}    (subsequent attachments)
```

Filename disambiguation: if `report.pdf` is already stored for `idea_id=42`, the new file is stored as `{new-uuid}-report.pdf` (UUID prefix guarantees uniqueness at the filesystem level; `display_filename` always retains the original name).

---

## Entity: Idea (existing — unchanged schema, interface updated)

| Column | Change |
|--------|--------|
| All existing columns | **Unchanged** |
| `attachment_path` | **Does not exist** (confirmed by codebase audit — no migration needed) |

The `Idea` model gains a SQLAlchemy `relationship("Attachment", ...)` for ORM convenience but no new database column is added.

---

## Relationships

```
Idea (1) ──── (0..5) Attachment
```

- One Idea has zero to five Attachments.
- Deleting an Idea does not automatically cascade-delete Attachment rows or disk files in Phase 3 (deferred to a future cleanup task; out of scope per spec).

---

## Validation Rules

| Rule | Enforced At | Spec Ref |
|------|-------------|---------|
| Max 5 attachments per idea | Backend service (count check before insert) | FR-002 |
| Max 10 MB per file | Backend service (chunked stream read) | FR-004 |
| Max 25 MB total across all files | Backend service (running total during stream read) | FR-005 |
| MIME type must be in allowed set | Backend service (magic-byte detection via `filetype`) | FR-003 |
| Filename sanitised to `[A-Za-z0-9._-]`, max 100 chars | Backend service (regex replace) | — |
| Download restricted to owner + evaluators/admins | Backend router (`get_current_user` + ownership check) | FR-014 |
| Missing disk file returns 404 | Backend router (`Path.exists()` check before `FileResponse`) | FR-016 |
| Attachments ordered by `uploaded_at` ASC | Backend query (`order_by(Attachment.uploaded_at)`) | FR-017 |

---

## State Transitions

Attachments have no lifecycle state — they are immutable once created. The only transition is creation (at idea submit time). Deletion and replacement are out of scope for Phase 3.

---

## Alembic Migration Plan

Two migrations are required:

### Migration 1 — Drop UNIQUE constraint on `attachments.idea_id`

```
Revises: <latest Phase 2 revision>
Name: drop_unique_attachments_idea_id
```

Action: `op.batch_alter_table("attachments")` → `batch_op.drop_constraint("idea_id", type_="unique")`.

Downgrade: recreate the constraint.

### Migration 2 — (None needed)

The `Idea` model has no `attachment_path` column; the spec's original assumption about a legacy column was invalidated by the codebase audit. No data migration is required.

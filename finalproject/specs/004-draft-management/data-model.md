# Data Model: Phase 4 — Draft Management

**Date**: 2026-05-15
**Spec**: [spec.md](spec.md)
**Research**: [research.md](research.md)

---

## 1. Backend Model Changes

### 1.1 `Idea` Model — New Column

**File**: `backend/app/models/idea.py`

Add one column:

```python
updated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
```

- Set to `datetime.utcnow()` by the service layer on every draft save, re-save, and submission.
- Nullable to avoid breaking existing rows before the migration backfill.
- Distinct from `status_changed_at` (set only on status transitions).

**No other model changes.** The `status` column is `String(20)` — adding `"draft"` as a valid value is a service-layer and schema change only (no DDL change needed).

---

### 1.2 Alembic Migration

**File**: `backend/alembic/versions/<rev>_add_updated_at_to_ideas.py`

```python
def upgrade() -> None:
    op.add_column('ideas', sa.Column('updated_at', sa.DateTime(), nullable=True))

def downgrade() -> None:
    op.drop_column('ideas', 'updated_at')
```

Uses only PostgreSQL-portable DDL (no SQLite-specific types or pragmas).

---

## 2. Backend Schema Changes

### 2.1 `IdeaDetailResponse` — Add `updated_at`

**File**: `backend/app/schemas/idea.py`

```python
updated_at: datetime | None = None
```

### 2.2 New `IdeaSaveRequest` (draft-lenient validation)

Used by `PATCH /ideas/{id}` to accept partial data for draft re-saves:

```python
class IdeaSaveRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    category: str
    description: str | None = None
    expected_impact: str | None = None
    extra_fields: dict[str, Any] | None = None
    intent: Literal["draft", "submit"] = "draft"
    attachments_to_remove: list[int] = []  # attachment IDs to delete
```

---

## 3. Status Value Additions

The `status` column is `String(20)`. Valid values after Phase 4:

| Value | Set by | Visible to |
|-------|--------|-----------|
| `"draft"` | `create_idea()` or `update_idea()` with `intent="draft"` | Submitter only |
| `"submitted"` | `create_idea()` with `intent="submit"` or `update_idea()` transitioning draft | Submitter, Evaluator, Admin |
| `"under_review"` | Evaluator claim | Submitter, Evaluator, Admin |
| `"accepted"` / `"rejected"` | Evaluator decision | Submitter, Evaluator, Admin |

---

## 4. Service Layer Changes

### 4.1 `idea_service.py`

**`create_idea()` signature change:**
```python
def create_idea(
    db: Session,
    submitter_id: int,
    payload: IdeaCreateRequest,   # existing
    intent: Literal["draft", "submit"] = "submit",
) -> Idea:
    ...
    # when intent == "draft": skip extra_fields validation, set status="draft"
    # when intent == "submit": existing full validation, status="submitted"
    idea.updated_at = datetime.utcnow()
```

**New `update_idea()` function:**
```python
def update_idea(
    db: Session,
    idea: Idea,
    payload: IdeaSaveRequest,
    intent: Literal["draft", "submit"],
) -> Idea:
    # updates all provided fields; re-validates on intent=="submit"
    # sets updated_at = datetime.utcnow()
    # transitions status accordingly
```

**New `delete_idea()` function:**
```python
def delete_idea(db: Session, idea: Idea) -> None:
    # delegates attachment cleanup to file_service.delete_attachments()
    # then deletes the idea row
```

### 4.2 `file_service.py`

**New `delete_attachments()` function:**
```python
def delete_attachments(attachment_ids: list[int], db: Session) -> None:
    # fetches each Attachment row
    # deletes disk file (ignores FileNotFoundError — stale file)
    # deletes DB row
    # commits caller is responsible for transaction
```

---

## 5. Frontend Type Changes

### 5.1 `IdeaDetail` interface — Add `updated_at`

**File**: `frontend/src/api/ideas.ts`

```typescript
interface IdeaDetail {
  // ... existing fields
  updated_at: string | null;   // ISO-8601 datetime or null
}
```

### 5.2 New API functions

```typescript
ideasApi.saveDraft(id: number, data: DraftSavePayload): Promise<IdeaDetail>
// PATCH /ideas/{id}   multipart/form-data

ideasApi.deleteDraft(id: number): Promise<void>
// DELETE /ideas/{id}
```

Where `DraftSavePayload` mirrors `IdeaSaveRequest`:
```typescript
interface DraftSavePayload {
  title: string;
  category: string;
  description?: string;
  expected_impact?: string;
  extra_fields?: Record<string, unknown>;
  intent: "draft" | "submit";
  attachments_to_remove?: number[];  // IDs of existing attachments to remove
  attachments?: File[];              // new files to add
}
```

---

## 6. State Transitions

```
[Form] → intent="draft"  → status: "draft"
[Form] → intent="submit" → status: "submitted"
[Draft Edit] → intent="draft"  → status: "draft"  (re-save)
[Draft Edit] → intent="submit" → status: "submitted"
"submitted" → (never back to "draft")
"draft" + DELETE /ideas/{id} → row deleted
```

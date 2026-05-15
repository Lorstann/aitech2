# Data Model: Phase 1 Core Portal — InnovatEPAM Portal

**Date**: 2026-05-15  
**Branch**: `001-phase-1-core-portal`  
**Source**: [spec.md](./spec.md) §Key Entities + FRs; [research.md](./research.md)

> All column types use PostgreSQL-portable SQLAlchemy 2.x types per Constitution Principle V.
> No SQLite-specific pragmas, types, or functions may appear in models or migrations.

---

## Entity Overview

```
User ──< Idea ──< Attachment        (0..1 attachment per idea in Phase 1)
              └──< Evaluation       (0..1 evaluation per idea)
              └──< Notification ──> User (recipient)
User ──< RefreshToken
User → LoginAttempt (keyed by email, not FK)
```

---

## 1. User

**FR**: FR-001, FR-004, FR-005, FR-016, FR-017, FR-018  
**Purpose**: Registered portal account. Roles: `submitter` (default) | `admin`.

| Column | SQLAlchemy Type | Constraints | Notes |
|--------|----------------|-------------|-------|
| `id` | `Integer` | PK, autoincrement | Surrogate key |
| `email` | `String(254)` | unique, not null, indexed | RFC 5321 max length |
| `hashed_password` | `String(72)` | not null | bcrypt output, cost ≥ 12 |
| `role` | `String(16)` | not null, default `'submitter'` | `'submitter'` \| `'admin'` |
| `is_active` | `Boolean` | not null, default `True` | False = deactivated |
| `created_at` | `DateTime` | not null, default `utcnow` | Registration timestamp |

**Validation rules**:
- `email` must be unique at DB level (unique constraint + application-level 409 on conflict).
- `hashed_password` stored as bcrypt hash; never returned in any API response.
- `role` change takes effect on next API call (no re-login); enforced by reading DB on every
  `get_current_user` call.

**State transitions**: `is_active` True → False (deactivation); no re-activation in Phase 1.

---

## 2. Idea

**FR**: FR-006, FR-008, FR-009, FR-010, FR-011, FR-014, FR-020, FR-021  
**Purpose**: An employee innovation submission.

| Column | SQLAlchemy Type | Constraints | Notes |
|--------|----------------|-------------|-------|
| `id` | `Integer` | PK, autoincrement | |
| `submitter_id` | `Integer` | FK → `users.id`, not null, indexed | |
| `title` | `String(255)` | not null | |
| `description` | `Text` | not null | |
| `category` | `String(64)` | not null | Enum-validated at service layer |
| `expected_impact` | `Text` | not null | |
| `status` | `String(20)` | not null, default `'submitted'` | See state machine below |
| `created_at` | `DateTime` | not null, default `utcnow` | Indexed for sort + overdue calc |
| `status_changed_at` | `DateTime` | not null, default `utcnow` | Updated on every transition |

**Valid category values** (fixed for Phase 1, enforced at service layer):
- `Process Improvement`, `Cost Reduction`, `Customer Experience`,
  `Technology & Innovation`, `People & Culture`, `Other`

**Status state machine** (enforced exclusively in `evaluation_service.py`):
```
submitted ──► under_review ──► accepted   (terminal)
                            └─► rejected  (terminal)
```
All other transitions → HTTP 422. Terminal ideas cannot be transitioned further.

**Computed field `is_overdue`** (not persisted; calculated at query time per FR-020):
```
is_overdue = (
    status in ('submitted', 'under_review')
    AND business_days_elapsed(reference_date, today) > 5
)
reference_date:
  - status == 'submitted'     → created_at
  - status == 'under_review'  → status_changed_at
```

**Indexes**: `(submitter_id)`, `(status)`, `(created_at DESC)`, `(status, created_at)`.

---

## 3. Attachment

**FR**: FR-007, FR-009, FR-011  
**Purpose**: A single file linked to an idea (0 or 1 per idea in Phase 1).

| Column | SQLAlchemy Type | Constraints | Notes |
|--------|----------------|-------------|-------|
| `id` | `Integer` | PK, autoincrement | |
| `idea_id` | `Integer` | FK → `ideas.id`, not null, unique, indexed | Unique = 1 per idea |
| `display_filename` | `String(255)` | not null | Sanitised; safe for display |
| `mime_type` | `String(127)` | not null | Verified via magic bytes |
| `file_size_bytes` | `Integer` | not null | ≤ 10 485 760 (10 MB) |
| `storage_path` | `String(512)` | not null | Relative path; no absolute paths |
| `uploaded_at` | `DateTime` | not null, default `utcnow` | |

**Validation rules**:
- `idea_id` has a `UNIQUE` constraint → enforces the Phase 1 single-attachment limit at DB level.
- `mime_type` must be one of the 5 allowed types (validated in `file_service.py` via magic bytes
  before the row is inserted).
- `storage_path` format: `{idea_id}/{uuid4}-{sanitised_filename}` (relative to `FILE_STORAGE_PATH`).
- `display_filename` sanitised: `re.sub(r'[^A-Za-z0-9._-]', '_', name)[:100]`.

---

## 4. Evaluation

**FR**: FR-012, FR-013, FR-014, FR-015  
**Purpose**: A final decision record for an idea (one per idea, written at terminal status).

| Column | SQLAlchemy Type | Constraints | Notes |
|--------|----------------|-------------|-------|
| `id` | `Integer` | PK, autoincrement | |
| `idea_id` | `Integer` | FK → `ideas.id`, not null, unique, indexed | One evaluation per idea |
| `evaluator_id` | `Integer` | FK → `users.id`, not null | Admin who recorded decision |
| `decision` | `String(16)` | not null | `'accepted'` \| `'rejected'` |
| `comment` | `String(2000)` | not null | Mandatory non-empty (server-validated) |
| `evaluated_at` | `DateTime` | not null, default `utcnow` | |

**Validation rules**:
- `comment` must be non-empty and ≤ 2 000 characters; HTTP 422 if absent or empty.
- `decision` must be `'accepted'` or `'rejected'`; any other value → 422.
- `idea_id` UNIQUE constraint → prevents duplicate evaluations at DB level.
- May only be created when `idea.status == 'under_review'`; service enforces this before insert.

---

## 5. Notification

**FR**: FR-015  
**Purpose**: Record of a status-change notification sent (or queued) to a Submitter.

| Column | SQLAlchemy Type | Constraints | Notes |
|--------|----------------|-------------|-------|
| `id` | `Integer` | PK, autoincrement | |
| `recipient_id` | `Integer` | FK → `users.id`, not null, indexed | Submitter |
| `idea_id` | `Integer` | FK → `ideas.id`, not null, indexed | |
| `notification_type` | `String(32)` | not null | `'status_changed'` (Phase 1) |
| `payload` | `Text` | not null | JSON: `{title, new_status, comment?}` |
| `is_read` | `Boolean` | not null, default `False` | Reserved for Phase 2 in-app display |
| `created_at` | `DateTime` | not null, default `utcnow` | |

**Payload structure** (stored as JSON string):
```json
{
  "idea_title": "string",
  "new_status": "under_review | accepted | rejected",
  "evaluation_comment": "string | null"
}
```
`evaluation_comment` is non-null only when `new_status` is `accepted` or `rejected`.

---

## 6. RefreshToken

**FR**: FR-002, FR-003  
**Purpose**: Hashed refresh tokens; supports rotation and revocation.

| Column | SQLAlchemy Type | Constraints | Notes |
|--------|----------------|-------------|-------|
| `id` | `Integer` | PK, autoincrement | |
| `user_id` | `Integer` | FK → `users.id`, not null, indexed | |
| `token_hash` | `String(64)` | not null, unique | SHA-256 hex of raw token |
| `expires_at` | `DateTime` | not null | 7 days from issuance |
| `created_at` | `DateTime` | not null, default `utcnow` | |

**Token lifecycle**:
1. On login: generate 32-byte random opaque token → hash → insert row.
2. On refresh: validate hash → delete old row → insert new row (rotation).
3. On logout: delete row by hash.
4. Expired rows cleaned up lazily (checked before use) or by a periodic job.

---

## 7. LoginAttempt

**FR**: FR-022  
**Purpose**: Tracks failed login attempts per email for brute-force lockout.

| Column | SQLAlchemy Type | Constraints | Notes |
|--------|----------------|-------------|-------|
| `id` | `Integer` | PK, autoincrement | |
| `email` | `String(254)` | not null, indexed | Not a FK (email may not be registered) |
| `attempted_at` | `DateTime` | not null, default `utcnow`, indexed | Used in window query |

**Lockout logic**:
1. Before bcrypt check: `SELECT COUNT(*) WHERE email = ? AND attempted_at >= (now - 15 min)`.
2. If count ≥ 5 → return HTTP 429 immediately (no bcrypt; prevents timing attack).
3. On failed password: insert row.
4. On successful login: `DELETE WHERE email = ?` (reset counter).

**Composite index**: `(email, attempted_at)` for efficient window queries.

---

## Entity-Relationship Summary

```
users
  id PK
  email UNIQUE
  hashed_password
  role
  is_active
  created_at

ideas
  id PK
  submitter_id FK→users.id
  title, description, category, expected_impact
  status
  created_at, status_changed_at

attachments
  id PK
  idea_id FK→ideas.id UNIQUE      ← 1 per idea in Phase 1
  display_filename, mime_type
  file_size_bytes, storage_path
  uploaded_at

evaluations
  id PK
  idea_id FK→ideas.id UNIQUE      ← 1 per idea
  evaluator_id FK→users.id
  decision, comment, evaluated_at

notifications
  id PK
  recipient_id FK→users.id
  idea_id FK→ideas.id
  notification_type, payload
  is_read, created_at

refresh_tokens
  id PK
  user_id FK→users.id
  token_hash UNIQUE
  expires_at, created_at

login_attempts
  id PK
  email (indexed, not FK)
  attempted_at (indexed)
```

---

## Alembic Migration Notes

- First migration: create all 7 tables in dependency order (users → ideas → attachments,
  evaluations, notifications → refresh_tokens; login_attempts independent).
- No SQLite-specific DDL. All constraints generate valid PostgreSQL DDL.
- No `Base.metadata.create_all()` in production startup — `alembic upgrade head` only.
- Test database: `sqlite:///:memory:` with `create_all()` in `conftest.py` only (never
  reaches production).

# Research: Phase 1 Core Portal — InnovatEPAM Portal

**Date**: 2026-05-15  
**Branch**: `001-phase-1-core-portal`  
**Status**: Complete — all NEEDS CLARIFICATION items resolved

---

## 1. SQLAlchemy 2.x Session Strategy

**Decision**: Synchronous sessions (`sessionmaker` + dependency injection via `Depends`)  
**Rationale**: FastAPI supports both sync and async SQLAlchemy. For Phase 1 with ≤ 500 users
and SQLite, synchronous sessions are simpler, avoid the `asyncio` + SQLite driver compatibility
surface, and are easier to test. The switch to async sessions (required for high-throughput
PostgreSQL in Phase 4) is a one-file change in `database.py`.  
**Alternatives considered**: `AsyncSession` with `aiosqlite` — rejected because `aiosqlite`
is a third-party wrapper with known concurrency edge cases on Windows; adds complexity without
benefit at Phase 1 load.

---

## 2. JWT Library

**Decision**: `python-jose[cryptography]`  
**Rationale**: Well-maintained, supports HS256 out of the box, integrates cleanly with FastAPI
security utilities. Token payload: `{"sub": str(user_id), "exp": unix_ts}` — `role` is
deliberately excluded per Principle III.  
**Alternatives considered**: `PyJWT` — functionally equivalent; python-jose chosen because it
is already the FastAPI documentation default and saves decision overhead.  
**Key implementation note**: `JWT_SECRET_KEY` must be ≥ 32 bytes, loaded from env vars only.
Minimum key generation: `python -c "import secrets; print(secrets.token_hex(32))"`.

---

## 3. Refresh Token Storage Pattern

**Decision**: Store SHA-256 hash of the opaque refresh token in a `refresh_tokens` DB table;
never store the raw token.  
**Rationale**: If the `refresh_tokens` table is compromised, raw tokens cannot be extracted.
The rotation protocol:
1. On `/auth/refresh`, validate hash match → issue new access + refresh token pair →
   delete old record → insert new hashed record.
2. On `/auth/logout`, delete the record for the presented token hash.

**Table columns**: `id`, `user_id` (FK), `token_hash` (SHA-256 hex, unique), `expires_at`,
`created_at`.  
**Alternatives considered**: Storing tokens in Redis — rejected (adds infrastructure dependency
not justified at Phase 1 scale; SQLite lookup on a hashed unique column is sub-millisecond).

---

## 4. Brute-Force / Lockout Storage

**Decision**: Dedicated `login_attempts` DB table with composite index on `(email, attempted_at)`.  
**Rationale**: Persists across server restarts; no additional infrastructure. Query pattern:
`SELECT COUNT(*) FROM login_attempts WHERE email = ? AND attempted_at >= (NOW - 15min)`.
Clean-up job (or inline TTL check) removes stale rows.  
**Lockout logic**: On each failed login, insert a row. Before attempting password verification,
count recent failures; if ≥ 5 return HTTP 429 immediately (skip bcrypt to prevent timing
leakage).  
**Table columns**: `id`, `email`, `attempted_at` (indexed).  
**Alternatives considered**: In-memory dict — rejected (lost on restart; race conditions under
concurrent requests); Redis — rejected (extra infrastructure).

---

## 5. MIME / Magic-Byte Validation Library

**Decision**: `filetype` library (`pip install filetype`)  
**Rationale**: Pure-Python, no `libmagic` system dependency (avoids Windows installation
complexity). Supports all required MIME types:
- `application/pdf` → `filetype.is_image()` / `filetype.guess()`
- `image/png`, `image/jpeg`
- Office formats: sniffed via OOXML magic bytes

**Implementation pattern**:
```python
import filetype
ALLOWED_MIMES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "image/png",
    "image/jpeg",
}
kind = filetype.guess(file_bytes[:512])
if kind is None or kind.mime not in ALLOWED_MIMES:
    raise HTTPException(status_code=422, detail="Unsupported file type")
```
**Alternatives considered**: `python-magic` — requires `libmagic` C library (Windows install
friction); `mimetypes` stdlib — extension-based only (explicitly disallowed by FR-007).

---

## 6. Business-Day Calculation

**Decision**: Pure-Python implementation using `datetime` stdlib; no third-party calendar lib.  
**Rationale**: The only requirement is Mon–Fri counting (no public holidays, per spec). A
simple loop or `numpy.busday_count`-equivalent is ~10 lines and adds no dependency.

```python
from datetime import date, timedelta

def business_days_elapsed(start: date, end: date) -> int:
    """Returns number of Mon-Fri days between start (exclusive) and end (inclusive)."""
    count = 0
    current = start + timedelta(days=1)
    while current <= end:
        if current.weekday() < 5:  # Mon=0 … Fri=4
            count += 1
        current += timedelta(days=1)
    return count
```

**Overdue flag**: `business_days_elapsed(reference_date, today) > 5`  
**Reference date**: `created_at` for `submitted` ideas; `status_changed_at` for `under_review`.  
**Alternatives considered**: `numpy.busday_count` — adds NumPy dependency for a 10-line
function; `holidays` library — adds public-holiday data not required by spec.

---

## 7. Email / SMTP Integration

**Decision**: `smtplib` (stdlib) wrapped in a `notification_service.py`; configuration via
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` env vars. Fire-and-forget
in a `BackgroundTasks` task (FastAPI built-in).  
**Rationale**: No third-party mail library needed for Phase 1. `smtplib` is reliable,
well-documented, and avoids adding `fastapi-mail` or `aiosmtplib` as dependencies. Background
tasks prevent SMTP latency from blocking the HTTP response.  
**Email content per FR-015**: subject `[InnovatEPAM] Idea "{title}" — status updated to
{status}`; body includes idea title, new status, and (for terminal decisions) the Evaluation
Comment.  
**Alternatives considered**: `fastapi-mail` — wraps `aiosmtplib`; adds complexity without
benefit when fire-and-forget sync SMTP satisfies the requirement.

---

## 8. Frontend State Management

**Decision**: TanStack Query v5 (React Query) for server state; Zustand for auth/session
client state.  
**Rationale**: React Query handles API caching, loading states, and pagination cleanly for the
idea list views. Zustand is a minimal store for JWT access token, user profile, and role — the
only true client-side global state. React Hook Form + Zod for form validation (pairs naturally
with shadcn/ui form components).  
**Alternatives considered**: Redux Toolkit — too heavyweight for 5 screens; Context API alone
— no caching layer for server data; SWR — functionally similar to React Query but React Query
has broader ecosystem and pagination utilities.

---

## 9. Concurrent Claim Protection (FR-012 / AC 3a)

**Decision**: Optimistic locking via `SELECT ... FOR UPDATE` equivalent — SQLAlchemy
`with_for_update()` on the Idea row inside a single transaction.  
**Rationale**: When two Evaluators attempt to claim the same `submitted` idea simultaneously,
the first transaction acquires a row lock, transitions to `under_review`, and commits. The
second transaction then reads `status = under_review` and returns 409 Conflict.  
**SQLite note**: SQLite supports row-level locking through its serialised write model; the
pattern works correctly in SQLite and PostgreSQL without code changes.  
**Implementation**:
```python
idea = db.query(Idea).filter(Idea.id == idea_id).with_for_update().first()
if idea.status != IdeaStatus.submitted:
    raise HTTPException(status_code=409, detail="Idea is already under review")
idea.status = IdeaStatus.under_review
idea.status_changed_at = datetime.utcnow()
db.commit()
```

---

## 10. File Storage Path Strategy

**Decision**: `{FILE_STORAGE_PATH}/{idea_id}/{uuid4}-{sanitised_filename}` stored as a
relative path in the `storage_path` column. `FILE_STORAGE_PATH` is an env var (never in DB).  
**Rationale**: Relative path in DB = no absolute-path dependency = seamless Phase 3 S3
migration (change `file_service.py` storage backend; column values remain valid as S3 keys).  
**Filename sanitisation**: `re.sub(r'[^A-Za-z0-9._-]', '_', original_filename)[:100]`.  
**Alternatives considered**: Storing full absolute path — rejected (breaks portability and
violates constitution §III storage guidance).

---

## Summary Table

| # | Topic | Decision | Rationale |
|---|-------|----------|-----------|
| 1 | SQLAlchemy session | Synchronous | Simpler, sufficient for Phase 1 |
| 2 | JWT library | python-jose | FastAPI default, HS256, clean |
| 3 | Refresh token store | SHA-256 hash in DB | No raw token at rest |
| 4 | Brute-force store | `login_attempts` DB table | Persists across restarts |
| 5 | MIME validation | `filetype` library | Pure-Python, no libmagic |
| 6 | Business-day calc | stdlib `datetime` | No dependency, 10 lines |
| 7 | Email | `smtplib` + BackgroundTasks | No extra dep needed |
| 8 | Frontend state | React Query + Zustand | Server + client state separation |
| 9 | Concurrent claim | `with_for_update()` | Works on SQLite + PostgreSQL |
| 10 | File storage path | Relative path in DB | Phase 3 S3 migration ready |

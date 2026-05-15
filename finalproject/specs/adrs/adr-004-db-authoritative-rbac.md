# ADR-004: DB-Authoritative Role Enforcement (Role Read from Database on Every Request)

> **Status:** Accepted  
> **Author:** InnovatEPAM Product Team  
> **Date:** 2026-05-15  
> **Last Updated:** 2026-05-15  
> **Superseded by:** N/A  
> **Supersedes:** N/A

---

## 1. Context

The InnovatEPAM Portal implements role-based access control (RBAC) for two roles: Submitter and Admin/Evaluator (FR-03). Role determines which FastAPI endpoints a user can access (NFR-S5: RBAC enforced server-side on every endpoint). An Admin can change any user's role at runtime via `PATCH /api/users/{id}/role` (FR-11, US-017).

The authentication mechanism (ADR-003) issues JWT access tokens with an 8-hour expiry. JWTs are stateless: once issued, their payload cannot be changed without issuing a new token. This creates a window problem: if a JWT encodes the user's role at issue time and an Admin changes that role, the user's existing token still carries the old role claim for up to 8 hours.

Two approaches are possible:
1. **Trust the JWT claim** — read the role from the JWT payload on every request; no database read for role enforcement; role changes take effect only after the user's current token expires (up to 8 hours).
2. **Re-read from the database** — on every authenticated request, after verifying the JWT, fetch the user's current `role` (and `is_active` status) from `users.role` using the `sub` (user ID) from the token; role changes take effect immediately on the next request.

The PRD requires that "the selected user's role is updated and they gain or lose access to role-specific features on their next action" (UC-04, Step 4). This unambiguously requires approach 2.

### Forces

- **Immediate role enforcement required (UC-04):** When Lena changes Marcus's role from Submitter to Admin/Evaluator, Marcus must gain access to the evaluator dashboard on his next API call — not up to 8 hours later.
- **Deactivation must take immediate effect (US-018, NFR-S4):** A deactivated user's existing JWT must be rejected on their next request. This is only possible if the server re-checks `is_active` from the database on every request.
- **Stateless access token (ADR-003):** The JWT payload cannot be updated after issuance. Role changes cannot be "pushed" to existing tokens.
- **Phase 1 database performance:** The database read required on every request is a primary key lookup on `users.id` (indexed). At Phase 1 load (≤ 100 concurrent users), this adds ≤ 1 ms of latency per request — well within the 500 ms p95 budget (NFR-P1).
- **Security principle — authoritative source:** The database is the single source of truth for user state. Trusting a JWT claim for authorisation means accepting a potentially stale view of that state for up to 8 hours.

---

## 2. Decision

We will enforce **DB-authoritative RBAC**: on every authenticated request, after verifying the JWT signature and expiry, the `get_current_user` FastAPI dependency reads the user's `role` and `is_active` status directly from the `users` table using the `sub` claim (user UUID) from the token. The role from the JWT payload is never used for access control decisions.

### Implementation Approach

1. The JWT access token payload contains **only** `sub` (UUID string) and `exp`. The `role` field must never be added to the JWT payload. Any PR that adds `role` to the JWT payload must be rejected in code review.
2. The `get_current_user` dependency in `app/dependencies.py` performs the following steps on every protected request:
   a. Decode the JWT; verify signature with `JWT_SECRET_KEY`; verify `exp` is in the future.
   b. Extract `sub` (user UUID).
   c. Execute: `db.get(User, sub)` — primary key lookup.
   d. If user not found: raise `HTTPException(401, "User not found")`.
   e. If `user.is_active == False`: raise `HTTPException(401, "Account deactivated. Please contact an administrator.")`.
   f. Return the `User` ORM object (including `user.role`).
3. The `require_role(required_role: str)` dependency in `app/dependencies.py` calls `get_current_user` and then checks `current_user.role == required_role`. It raises `HTTPException(403, "Insufficient permissions")` if the check fails. **All** protected endpoints must use either `get_current_user` or `require_role` as a FastAPI dependency — never implement role checks inline in a route function.
4. A role change via `PATCH /api/users/{id}/role` updates `users.role` in the database. The affected user's next request will pick up the new role via step 2c above — no cache invalidation, no token revocation, no additional signalling required.
5. The `require_role` dependency must be applied at the **router level** (as a dependency on the `APIRouter` or on each route decorator), not inside the route function body, to ensure it cannot be accidentally skipped.

### Scope

- **Applies to:** All authenticated FastAPI endpoints; the `get_current_user` and `require_role` dependencies.
- **Does NOT apply to:** The React frontend role-based routing (e.g., `ProtectedRoute` in US-004) — frontend role checks are a UX convenience only and are not the authoritative enforcement point.

---

## 3. Consequences

### Positive

- ✅ **Role changes take immediate effect:** When Lena changes a user's role, the change is effective on the user's very next API call. UC-04 postcondition is fully satisfied.
- ✅ **Deactivation is immediately enforced:** A deactivated user's JWT is rejected on the next request (step 2e), without waiting for the token to expire or maintaining a revocation list. US-018 AC-2 is satisfied without additional infrastructure.
- ✅ **No JWT payload complexity:** The JWT payload is minimal (`sub` + `exp`). There is no need to sign, verify, or reason about a `role` claim. Future role additions (e.g., a "Moderator" role in Phase 5) require zero JWT changes.
- ✅ **Single source of truth for user state:** The `users` table is authoritative for both role and active status. There is no possibility of the JWT claim and the database row being out of sync from a security perspective.

### Negative

- ⚠️ **One database read per authenticated request:** Every protected endpoint adds a primary key lookup on `users.id`. At Phase 1 load (≤ 100 concurrent users, p95 ≤ 500 ms), this is negligible (~1 ms). At higher load, this becomes a scaling consideration.
- ⚠️ **Not a "pure" stateless system:** The access token validation requires a database read, creating a soft dependency on the database for every request. If the database is unavailable, all authenticated endpoints return an error. This is acceptable: the database is already required for all meaningful operations (read/write ideas, evaluations, etc.); there is no scenario where authenticated endpoints work without the database.

### Risks

- 🔴 **Developer accidentally adds `role` to the JWT payload:** If a future developer adds the role claim to the JWT and another developer trusts it for an access check (bypassing `get_current_user`), role changes would silently stop taking immediate effect. **Mitigation:** Code review rule (documented in `memory-banks/conventions/coding-standards.md`): "JWT payload must contain only `sub` and `exp`; role is never encoded in the JWT." Add a unit test that decodes a freshly issued token and asserts the payload contains exactly `sub` and `exp` — no `role` key.
- 🔴 **Database performance degradation under high load:** At 10× Phase 1 load (1,000+ concurrent users), the per-request DB read could contribute to p95 latency approaching the 500 ms NFR-P1 threshold. **Mitigation:** The `users` table primary key is indexed; the lookup is a single-row read. If Phase 1 load projections are significantly exceeded before PostgreSQL migration, introduce an in-memory cache for `(user_id → {role, is_active})` with a TTL of 60 seconds as a targeted optimisation — document as a new ADR at that point.

### Follow-up Actions

- [ ] Add a unit test to `tests/test_auth.py` that decodes a freshly issued access token and asserts the payload contains exactly `sub` and `exp` — no `role`, `email`, or other fields.
- [ ] Add to the code review checklist in `memory-banks/conventions/coding-standards.md`: "JWT payload must contain only `sub` and `exp`. Any PR adding role or other fields to the JWT payload must be rejected."
- [ ] Verify `require_role` is applied at the `APIRouter` level (not inside route function bodies) before the first protected endpoint ships.

---

## 4. Alternatives Considered

### Option A: Trust the role claim from the JWT payload ❌ Rejected

**Description:** Include the `role` field in the JWT payload at token issuance. The `require_role` dependency reads the role from `current_token.role` — no database read for role enforcement. Role changes take effect only when the user's current token expires (up to 8 hours).

**Why considered:** This is the most common JWT RBAC pattern described in tutorials and framework documentation. It eliminates the per-request database read for role enforcement, reducing latency.

**Why rejected:** UC-04 explicitly requires role changes to take effect "on the user's next action." With an 8-hour token, a user promoted to Admin at 09:00 would not see the evaluator dashboard until their token expires — up to 17:00 the same day. More critically, a user demoted or deactivated (US-018) would retain their old permissions for up to 8 hours after the change. This creates an 8-hour RBAC enforcement gap that is inconsistent with NFR-S5 ("RBAC must be enforced server-side on every endpoint").

---

### Option B: Short-lived access tokens (5-minute expiry) to limit the RBAC gap ❌ Rejected

**Description:** Issue access tokens with a 5-minute expiry instead of 8 hours. Role changes take effect within 5 minutes. The refresh token mechanism handles transparent re-authentication.

**Why considered:** Shorter tokens reduce the role-claim staleness window from 8 hours to 5 minutes, largely addressing the UC-04 immediacy requirement while keeping the JWT payload simple.

**Why rejected:** A 5-minute access token expiry would generate a refresh token exchange every 5 minutes per active user. At 100 concurrent users, this is 20 refresh requests per second — unnecessary load for a system that does not require this frequency. More importantly, "within 5 minutes" still does not satisfy UC-04 ("on their next action") and does not solve the deactivation immediacy requirement (US-018 AC-2). The DB-authoritative approach satisfies both requirements with one database read.

---

### Option C: Token revocation list (server-side blocklist) ❌ Rejected

**Description:** Maintain a server-side blocklist of revoked JWT IDs (`jti` claim). When a role changes, add the user's current token `jti` to the blocklist. Validation checks the blocklist on each request.

**Why considered:** Enables immediate revocation of specific tokens while keeping the JWT payload simple. Used in systems that need per-token revocation without per-request DB user lookup.

**Why rejected:** A revocation list is a shared state store — it violates NFR-SC2 (stateless backend) in the same way as server-side sessions if it is stored in memory. If stored in the database, it adds a row lookup on every request — identical overhead to the DB-authoritative approach but with additional complexity (managing JTI entries, expiry cleanup). The DB-authoritative approach achieves the same outcome with less complexity by reading the user's current state directly.

---

## 5. Compliance

### Related PRD Requirements

| Requirement ID | Requirement Summary | How This ADR Satisfies It |
|----------------|--------------------|-----------------------------|
| FR-03 | RBAC enforced on all routes; role changeable by Admin | DB-authoritative role read ensures the current database role is always enforced, regardless of token issue time |
| FR-11 | Admin can change user roles; change takes immediate effect | Role update writes to `users.role`; next request by the affected user reads the new role from the DB |
| NFR-S5 | RBAC enforced server-side on every FastAPI endpoint | `require_role` dependency applied at router level; no endpoint can be accessed without passing the DB-read role check |
| UC-04 | Role change takes effect on next user action | Satisfied exactly: `users.role` is the authoritative value; next API call reads it |

### Related ADRs

| ADR | Relationship |
|-----|-------------|
| ADR-003: Stateless JWT Authentication | Upstream — ADR-003 establishes that the JWT payload contains only `sub` and `exp`; this ADR explains why (role must not be trusted from the token). The two decisions are interdependent and must be read together. |
| ADR-001: Modular Monolith Architecture | Context — all modules share the same `users` table via SQLAlchemy; the single database makes the per-request DB lookup cheap and architecturally consistent. |

### Coding Standards Impact

- [ ] **Rule to add to `memory-banks/conventions/coding-standards.md`:** "JWT payload must contain only `sub` (UUID) and `exp`. The `role` field must never be included in the JWT payload. Role is always read from `users.role` via `get_current_user`. Any PR adding role to the JWT is a code review blocker."
- [ ] **Rule to add:** "The `require_role` dependency must be applied at the `APIRouter` or route-decorator level — never checked inside a route function body."

---

## 6. Open Questions

None — decision is final.

---

## Notes & References

- US-017 Technical Notes: "The server must re-read `users.role` from the DB on each request rather than trusting the JWT claim. The JWT is used only for identity (user ID); the authoritative role is always fetched from DB. Document this clearly in `app/dependencies.py`."
- US-018 Technical Notes: "Auth middleware: after resolving the user from the JWT `sub` claim, check `users.is_active`; if false, raise `HTTPException(401)`."
- OWASP RBAC Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html

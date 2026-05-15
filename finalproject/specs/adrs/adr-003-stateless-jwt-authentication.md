# ADR-003: Stateless JWT-Based Authentication with Refresh Token Rotation

> **Status:** Accepted  
> **Author:** InnovatEPAM Product Team  
> **Date:** 2026-05-15  
> **Last Updated:** 2026-05-15  
> **Superseded by:** N/A  
> **Supersedes:** N/A

---

## 1. Context

The InnovatEPAM Portal requires authenticated access for all user-facing features beyond the registration page. Three distinct user roles — Submitter, Evaluator, and Admin — must receive role-appropriate access after login (FR-03). The backend must be stateless (NFR-SC2): no in-memory session state may be held between requests, so that multiple backend replicas can handle any request without synchronisation.

The authentication token must expire to limit the damage of credential theft (NFR-S4). The system uses bcrypt (cost factor ≥ 12) for password storage (NFR-S2). All data in transit is encrypted with TLS 1.2+ (NFR-S1), which eliminates the highest-risk attack vector for token interception.

The core tension is between **security** (short-lived tokens to limit exposure) and **usability** (users should not be logged out in the middle of a working day). The chosen solution must also not require a server-side session store, which would violate NFR-SC2.

### Forces

- **Stateless backend required (NFR-SC2):** No server-side session store (Redis, DB session table) may be introduced, as it would create a shared state dependency between backend replicas.
- **Token expiry required (NFR-S4):** Tokens must expire after 8 hours of inactivity to limit the window of exposure in case of token leakage.
- **Working-day usability:** EPAM employees work 8–9 hour shifts. A token that expires after 8 hours must not log out an active user mid-session. A refresh mechanism is needed.
- **CSRF risk:** Cookie-based session tokens require CSRF protection (SameSite, CSRF tokens). A Bearer-header JWT strategy eliminates cookie-based CSRF entirely (NFR-S3).
- **Role propagation:** When an Admin changes a user's role (FR-11, US-017), the new role must take effect on the user's next API call without requiring re-login. This has implications for how role information is encoded in the token (see ADR-004).
- **SSO/OAuth is out of scope for Phase 1:** The PRD explicitly defers SSO/OAuth (e.g., Google, Microsoft) to post-Phase 1 (Section 7.2).

---

## 2. Decision

We will use **stateless JWT (JSON Web Tokens)** for authentication, implemented as two-token pairs:

- **Access token:** Short-lived (8-hour expiry, configurable via `JWT_EXPIRY_SECONDS` environment variable). Signed with HS256 using a secret from `JWT_SECRET_KEY` environment variable. Sent in the `Authorization: Bearer <token>` header on every authenticated request.
- **Refresh token:** Long-lived (7-day expiry). Stored server-side in the `refresh_tokens` table (hashed with SHA-256). Rotated on every use — each refresh call invalidates the old refresh token and issues a new pair. Sent in the response body of `POST /api/auth/refresh`; client stores it in `localStorage` alongside the access token.

Password hashing uses **bcrypt with cost factor ≥ 12** via the `passlib[bcrypt]` library.

### Implementation Approach

1. JWT signing and verification is implemented in `app/utils/security.py`. No JWT logic may appear in router or service files — all encode/decode calls go through `security.py`.
2. Access token payload contains: `sub` (user ID, UUID string), `exp` (expiry timestamp). The payload does NOT include `role` — role is always read from the database on every request (see ADR-004).
3. The `get_current_user` dependency in `app/dependencies.py` validates the access token on every protected request: verify signature → check `exp` → look up user by `sub` → check `is_active` → return user object. Roles are not trusted from the token.
4. Refresh tokens are stored in a `refresh_tokens` table: `id`, `user_id` (FK), `token_hash` (SHA-256 of the raw token), `expires_at`, `revoked` (boolean). On refresh: verify the raw token matches the stored hash → check expiry and `revoked` → issue new access + refresh token pair → mark old refresh token as `revoked = true`.
5. Logout (`POST /api/auth/logout`) marks the current refresh token as `revoked = true`. The access token is short-lived (≤ 8 hours) and cannot be revoked server-side — this is an accepted trade-off for a stateless system.
6. The `JWT_SECRET_KEY` is a minimum 32-byte random string, loaded from an environment variable. It must never appear in source code, log files, or error messages.
7. Frontend stores the access token and refresh token in `localStorage`. The API client (`src/api/auth.ts`) intercepts 401 responses, attempts a token refresh, and retries the original request once before redirecting to the login page.

### Scope

- **Applies to:** All authenticated API endpoints in the FastAPI application; the frontend API client refresh logic.
- **Does NOT apply to:** The role-enforcement logic (covered by ADR-004), password hashing details (bcrypt is specified in NFR-S2 and is not a decision), or future SSO/OAuth integration (deferred to post-Phase 1).

---

## 3. Consequences

### Positive

- ✅ **Fully stateless access token validation:** The FastAPI server validates the access token by verifying the JWT signature and expiry — no database read required for the access token itself. This supports NFR-SC2 (stateless backend) and NFR-P1 (< 500 ms p95) by keeping per-request overhead minimal.
- ✅ **CSRF eliminated by design:** JWTs sent via `Authorization: Bearer` header are not automatically attached by browsers (unlike cookies), so cross-site request forgery is not possible without explicit JavaScript cooperation. NFR-S3 CSRF protection is satisfied without CSRF tokens or `SameSite` cookie configuration.
- ✅ **Usable for 8-hour work sessions:** The 8-hour access token expiry covers a full work shift. The refresh token rotation means active users are transparently re-authenticated without re-entering credentials.
- ✅ **Refresh token rotation limits long-term exposure:** Each refresh call invalidates the previous refresh token. A stolen refresh token is usable only until the legitimate user next refreshes (at most 8 hours), after which the stolen token is revoked.

### Negative

- ⚠️ **Access tokens cannot be revoked before expiry:** If an access token is stolen, it remains valid for up to 8 hours. There is no server-side revocation mechanism for access tokens without a shared state store (which would violate NFR-SC2). Mitigation: TLS 1.2+ (NFR-S1) makes in-transit token theft impractical; the 8-hour window is the accepted residual risk.
- ⚠️ **Refresh token database table adds one write per refresh cycle:** The `refresh_tokens` table is a small departure from a "purely" stateless system — it is required for rotation and revocation. At Phase 1 scale (≤ 500 users, refresh at most once per 8 hours), this table will have ≤ 500 active rows and adds negligible load.
- ⚠️ **`localStorage` token storage is vulnerable to XSS:** If an attacker injects JavaScript into the React SPA (XSS), they can read tokens from `localStorage`. Mitigation: React escapes output by default; evaluation comments are sanitised server-side (NFR-S3); Content Security Policy should be configured on the reverse proxy before go-live.

### Risks

- 🔴 **JWT secret key rotation:** If `JWT_SECRET_KEY` is compromised or must be rotated, all issued access tokens become invalid simultaneously, logging out all users. **Mitigation:** Document a key rotation runbook that increments `JWT_SECRET_KEY`, deploys the new value, and informs users of a forced re-login. Add key rotation procedure to `memory-banks/workflows/`.
- 🔴 **Refresh token table growth:** Revoked but un-purged refresh tokens accumulate in the `refresh_tokens` table over time. **Mitigation:** Add a background cleanup job (or Alembic-triggered procedure) to delete refresh token rows where `expires_at < NOW() - 7 days`. Schedule before Phase 2.

### Follow-up Actions

- [ ] Add `JWT_SECRET_KEY` and `JWT_EXPIRY_SECONDS` to the `.env.example` file with generation instructions (`openssl rand -hex 32`).
- [ ] Configure Content Security Policy headers on the reverse proxy before Phase 1 production go-live to mitigate XSS token theft from `localStorage`.
- [ ] Write a JWT secret key rotation runbook in `memory-banks/workflows/` before Phase 1 production launch.
- [ ] Add a scheduled cleanup for expired `refresh_tokens` rows before Phase 2 begins.

---

## 4. Alternatives Considered

### Option A: Server-side session cookies (database-backed sessions) ❌ Rejected

**Description:** Issue a session cookie (`HttpOnly`, `SameSite=Strict`) on login; store session data (user ID, role, expiry) in a `sessions` table in the database. Validate on each request by looking up the session ID in the table.

**Why considered:** HttpOnly cookies are not accessible to JavaScript, eliminating the XSS token-theft risk present with `localStorage`. Server-side sessions support instant revocation (delete the row to log out immediately).

**Why rejected:** Violates NFR-SC2 (stateless backend). Every authenticated request requires a database read to validate the session, creating a shared state dependency. Horizontal scaling would require a shared session store (Redis or a replicated database), adding infrastructure complexity inconsistent with the Phase 1 zero-ops requirement. Additionally, cookie-based sessions require CSRF protection (NFR-S3), adding CSRF token management overhead.

---

### Option B: OAuth2 / SSO (e.g., Microsoft Entra ID, Google OAuth) ❌ Rejected (Phase 1 scope)

**Description:** Delegate authentication entirely to an external identity provider (EPAM's Microsoft Entra ID or a third-party OAuth2 provider). The portal issues short-lived access tokens based on the IdP's assertion.

**Why considered:** EPAM employees already have Microsoft accounts. SSO eliminates password management, reduces phishing surface, and is the enterprise-standard authentication pattern.

**Why rejected:** Explicitly deferred to post-Phase 1 in the PRD (Section 7.2: "Single Sign-On (SSO) / OAuth integration (e.g., Google, Microsoft) — out of scope"). Requires EPAM IT cooperation to register the portal as an OAuth2 client, which is outside the Q3 2026 scope. The email/password flow is explicitly required by FR-01 and FR-02 for Phase 1.

---

### Option C: Short-lived access tokens without refresh (30-minute expiry, re-login required) ❌ Rejected

**Description:** Issue JWT access tokens with a 30-minute expiry and no refresh mechanism. Users must log in again after 30 minutes of inactivity.

**Why considered:** Shorter token lifetime reduces the exposure window for stolen tokens from 8 hours to 30 minutes, improving security.

**Why rejected:** 30-minute re-login would interrupt evaluators (Marcus) who spend 20–40 minutes reviewing a single idea, and submitters (Asel) who spend time drafting long idea descriptions. NFR-S4 specifies "8 hours of inactivity" — not 30 minutes. Forcing re-login multiple times per work shift would directly damage the usability satisfaction score target (≥ 4.0/5.0 within 60 days — PRD Success Metrics).

---

### Option D: Long-lived static tokens (API key style, no expiry) ❌ Rejected

**Description:** Issue a permanent API key per user on registration; the key is sent as a Bearer token on every request and never expires.

**Why considered:** Zero complexity — no refresh logic, no expiry handling, no token rotation.

**Why rejected:** Violates NFR-S4 (tokens must expire after 8 hours). A stolen permanent token gives an attacker indefinite access to the victim's account with no remediation path short of issuing a new token (which requires user cooperation). This is not an acceptable risk for a system containing business-sensitive innovation data.

---

## 5. Compliance

### Related PRD Requirements

| Requirement ID | Requirement Summary | How This ADR Satisfies It |
|----------------|--------------------|-----------------------------|
| FR-02 | Authenticate users via email/password; issue session token | JWT access + refresh token pair issued on successful password verification |
| NFR-S1 | TLS 1.2+ for all data in transit | JWT tokens in Authorization headers are protected by TLS; token interception requires TLS bypass |
| NFR-S2 | bcrypt cost factor ≥ 12 for password storage | `passlib[bcrypt]` with `rounds=12` used in `app/utils/security.py` |
| NFR-S3 | OWASP Top 10 protections including CSRF | Bearer header JWT eliminates cookie-based CSRF; XSS mitigation via React output escaping and CSP |
| NFR-S4 | JWT tokens expire after 8 hours; refresh tokens rotated on each use | 8-hour access token + rotating 7-day refresh token; both configurable |
| NFR-SC2 | Stateless backend — no in-memory session state | Access token validated by signature verification only; no server-side session lookup required |

### Related ADRs

| ADR | Relationship |
|-----|-------------|
| ADR-001: Modular Monolith Architecture | Upstream — the stateless requirement (NFR-SC2) reinforced by ADR-001 is the primary driver for choosing JWT over server-side sessions. |
| ADR-004: DB-Authoritative RBAC | Downstream — this ADR establishes that the JWT payload contains only `sub` (user ID); ADR-004 specifies that the role is always re-read from the database on each request. The two decisions are interdependent. |

### Coding Standards Impact

- [x] AGENTS.md already lists "JWT tokens (8h expiry, refresh token rotation)" and "bcrypt (cost factor ≥ 12)" under the Backend tech stack. No AGENTS.md update required.
- [ ] **Rule to add to `memory-banks/conventions/coding-standards.md`:** "JWT payload must contain only `sub` (UUID string) and `exp`. Role is never included in the JWT payload — always read from `users.role` via `get_current_user` dependency."

---

## 6. Open Questions

None — decision is final.

---

## Notes & References

- PRD Section 5.2 (Security): NFR-S1 through NFR-S6
- PRD Section 7.2 (Out of Scope): "SSO / OAuth integration (e.g., Google, Microsoft)"
- OWASP JWT Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html
- OWASP CSRF Prevention: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html

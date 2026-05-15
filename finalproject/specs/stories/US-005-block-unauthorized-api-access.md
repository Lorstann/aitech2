# User Story: Block Unauthorized API Access by Role

**Story ID:** US-005  
**Epic:** EPIC-001 — User Authentication & Identity Management  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 1

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Can ship alongside or after US-002 (JWT issuance); does not require US-003 or US-004.
     - [x] Negotiable   — Describes what (server-side role enforcement on all API routes), not how (FastAPI dependency vs. middleware is a team choice).
     - [x] Valuable     — Lena and the organisation gain the security guarantee that no user can access data beyond their role, even if the React UI is bypassed.
     - [x] Estimable    — FastAPI dependency-based RBAC is a well-understood pattern with clear scope.
     - [x] Small        — RBAC dependency + application to all existing routes fits in 1–2 days.
     - [x] Testable     — Each AC is verifiable by direct API call with a mismatched role token.
-->

---

## 1. Story ID and Title

**US-005 — Block Unauthorized API Access by Role**

---

## 2. User Story

> As **Lena — The Portal Administrator**,  
> I want the server to reject API requests made with a token that lacks the required role  
> so that data and administrative functions are protected even if someone bypasses the React interface entirely.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a request is made to any Evaluator/Admin-only endpoint (e.g., `GET /api/ideas` — all ideas list) with a valid Submitter-role JWT, when the request is processed, then the server returns 403 Forbidden and the response body contains a clear `"detail": "Insufficient permissions"` message.
- [ ] **AC-2:** Given a request is made to any protected endpoint with no Authorization header, when the request is processed, then the server returns 401 Unauthorized.
- [ ] **AC-3:** Given a request is made to any protected endpoint with a JWT whose signature has been tampered with, when the request is processed, then the server returns 401 Unauthorized.
- [ ] **AC-4:** Given a request is made to any protected endpoint with an expired JWT (past `exp` claim), when the request is processed, then the server returns 401 Unauthorized with `"detail": "Token has expired"`.
- [ ] **AC-5:** Given a request is made to a Submitter-accessible endpoint (e.g., `POST /api/ideas`) with a valid Admin-role JWT, when the request is processed, then the request succeeds normally (admin role is a superset of submitter permissions).

### Out of Scope for This Story
- IP allowlisting or rate limiting — deferred to a security hardening story.
- Endpoint-level permission granularity beyond the two-role model — deferred to Phase 5 (Multi-Stage Review) which may introduce additional roles.
- Audit logging of rejected requests — deferred to a post-Phase 1 observability story.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- FastAPI dependency: `get_current_user(token)` — decodes and validates JWT, returns user or raises 401
- FastAPI dependency: `require_role(allowed_roles)` — composes with `get_current_user`, raises 403 if role not in allowed list
- All existing and future FastAPI routers must declare one of these dependencies on every protected endpoint
- No public endpoints except: `POST /api/auth/register`, `POST /api/auth/login`, and static asset serving

### Data / Schema Considerations
- No new DB changes — role is read from the JWT `role` claim; DB lookup on every request is optional (acceptable to trust JWT claim in Phase 1 given short expiry)

### Edge Cases to Handle
- Deactivated user (`is_active = false`) with a still-valid JWT — server must check `is_active` from DB on each request OR rely on the 8-hour expiry window; document the chosen approach
- Role claim missing from JWT (malformed token) — treat as 401, not 403
- Clock skew on `exp` validation — allow a maximum of 30-second leeway

### Non-Functional Constraints
- NFR-S5: RBAC must be enforced server-side on every FastAPI endpoint; client-side checks (React routing in US-004) are supplementary only
- NFR-S3: RBAC implementation must not expose internal system details in error messages (no stack traces in 401/403 responses)
- NFR-P1: RBAC dependency must add < 10 ms overhead to any endpoint response time

### External Dependencies
- None.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** FastAPI dependency-based RBAC is a well-established pattern; the effort is the initial wiring plus applying the dependency consistently to all routes and writing thorough negative-path tests.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: Submitter token → 403 on Evaluator endpoints; no token → 401; tampered token → 401; expired token → 401; Admin token → 200 on Submitter endpoints
- [ ] Every FastAPI router explicitly declares the appropriate RBAC dependency — verified by code review checklist item
- [ ] No new Ruff errors introduced
- [ ] Feature deployed to staging environment
- [ ] Decision on deactivated-user JWT handling documented in `memory-banks/architecture/overview.md`

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

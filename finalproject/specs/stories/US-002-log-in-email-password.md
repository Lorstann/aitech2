# User Story: Log In with Email and Password

**Story ID:** US-002  
**Epic:** EPIC-001 — User Authentication & Identity Management  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 1

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires US-001 (register) to have shipped first so a valid user exists; sequenced accordingly.
     - [x] Negotiable   — Describes what (authenticated session via credentials), not how (JWT implementation detail is negotiable).
     - [x] Valuable     — Asel gains access to her personal submission dashboard; without login no protected feature is reachable.
     - [x] Estimable    — Scope is well-understood: login form + auth endpoint + JWT issuance + auth context update.
     - [x] Small        — Login form + POST endpoint + JWT creation fits comfortably in 2 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome verifiable by automated test.
-->

---

## 1. Story ID and Title

**US-002 — Log In with Email and Password**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to log in to the portal with my registered email and password  
> so that I can securely access my personal dashboard and submit or track ideas.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a registered user submits their correct email and password on the login page, when the form is submitted, then the system issues a JWT access token, stores it in the SPA auth context, and redirects the user to their role-appropriate dashboard.
- [ ] **AC-2:** Given a user submits an incorrect password, when the form is submitted, then the API returns a 401 and the form displays "Invalid email or password" — the same message is shown regardless of whether the email or password is wrong (no field-level information leak).
- [ ] **AC-3:** Given a user submits an email address that is not registered, when the form is submitted, then the API returns a 401 with the same generic "Invalid email or password" message.
- [ ] **AC-4:** Given a user's account has been deactivated by an Admin, when they attempt to log in with valid credentials, then the API returns a 401 and the form displays "Your account has been deactivated. Contact your administrator."
- [ ] **AC-5:** Given a user leaves the email or password field blank, when they attempt to submit, then the form prevents submission and displays a "This field is required" error on each empty field without making an API call.

### Out of Scope for This Story
- JWT refresh token rotation — the refresh token lifecycle is a security hardening concern tracked separately; access token expiry (8 h) is implemented here, but automatic silent refresh is deferred.
- "Remember me" / persistent session — deferred to a post-Phase 1 story.
- Login rate limiting / brute-force lockout — deferred to a security hardening story post-Phase 1.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `POST /api/auth/login` — accepts `{ email, password }`, returns `{ access_token, token_type, role }` on success or 401 on failure
- React page: `LoginPage` component with controlled form, inline error display, and redirect-after-login logic
- React `AuthContext` / `AuthProvider` — must store the JWT and expose `currentUser` (id, role) to all child components

### Data / Schema Considerations
- No new DB fields — reads from `users` table created in US-001
- JWT payload claims: `sub` (user id), `role`, `exp` (now + 8 h), `iat`

### Edge Cases to Handle
- Deactivated user (`is_active = false`) — verified server-side; must return 401, not 403
- Timing-safe password comparison — use `bcrypt.checkpw`; do not short-circuit on hash mismatch
- JWT secret must be read from environment variable, never hardcoded

### Non-Functional Constraints
- NFR-S2: Password comparison must use bcrypt; plaintext must never be logged
- NFR-S4: JWT access token must expire after 8 hours (`exp` claim enforced on every protected endpoint)
- NFR-S1: Endpoint served over TLS only

### External Dependencies
- None.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~2 days  
**Confidence:** High  
**Sizing Notes:** Login is a well-understood pattern; the additional complexity vs. registration is the JWT issuance, auth context wiring, and role-based redirect — all well-scoped and testable.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Unit tests: valid login, wrong password, unknown email, deactivated account
- [ ] Integration test: POST /api/auth/login with all AC scenarios
- [ ] JWT payload verified to contain correct claims and expiry
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

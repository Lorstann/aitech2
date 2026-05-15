# User Story: Log Out and End Authenticated Session

**Story ID:** US-003  
**Epic:** EPIC-001 — User Authentication & Identity Management  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 1

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Can ship independently; requires only that the auth context from US-002 exists in the SPA (already wired).
     - [x] Negotiable   — Describes what (session termination), not how (token blacklist vs. client-side clear is a team decision).
     - [x] Valuable     — Asel (and shared-device users) can safely close their session, preventing unauthorized access.
     - [x] Estimable    — Simple: a logout button, clearing the auth context, and optionally a server-side token invalidation call.
     - [x] Small        — UI + API call + auth context clear is well under 1 day; merging with US-002 would create a 3+ day story.
     - [x] Testable     — Each AC has a concrete pass/fail outcome.
-->

---

## 1. Story ID and Title

**US-003 — Log Out and End Authenticated Session**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to log out of the portal  
> so that my session is closed and my account cannot be accessed by anyone using the same device after me.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given an authenticated user clicks the "Log Out" button in the navigation, when the action is confirmed, then the JWT is removed from the SPA auth context and the user is redirected to the login page.
- [ ] **AC-2:** Given a user has logged out, when they attempt to navigate directly to a protected route (e.g., `/dashboard`), then they are redirected to the login page without seeing any protected content.
- [ ] **AC-3:** Given a user has logged out, when the previously issued JWT is used in an API request header, then the server returns a 401 Unauthorized response.
- [ ] **AC-4:** Given an unauthenticated visitor lands on the login page, when they observe the page, then no "Log Out" button or authenticated navigation elements are visible.

### Out of Scope for This Story
- Refresh token revocation — deferred to a security hardening story; in Phase 1, access token expiry (8 h) is the primary protection.
- "Log out from all devices" / session management — deferred to a post-Phase 1 story.
- Idle timeout auto-logout — deferred to a post-Phase 1 story.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `POST /api/auth/logout` — optional server-side endpoint; at minimum, client-side token removal must be implemented; server-side token blacklisting is a nice-to-have for Phase 1
- React: "Log Out" button in `NavBar` component; clears JWT from `AuthContext` and redirects to `/login`
- React `ProtectedRoute` wrapper — must re-check auth state after logout and redirect unauthenticated users

### Data / Schema Considerations
- No new DB fields required if client-side logout only
- If server-side blacklist is implemented: `token_blacklist` table with `jti` (JWT ID claim) and `expires_at`

### Edge Cases to Handle
- Browser back button after logout — page must not show cached protected content (use `no-store` cache headers on protected API responses)
- Logout on token-expired state — should succeed silently (no error shown to user)

### Non-Functional Constraints
- NFR-S4: After logout, the cleared token must not be reusable; if server-side blacklist is not implemented in Phase 1, the 8-hour expiry window is the accepted risk — document this explicitly
- NFR-S1: Logout endpoint served over TLS only

### External Dependencies
- None.

---

## 5. Estimation

**Story Points:** 1  
**Estimated Effort:** ~1 day  
**Confidence:** High  
**Sizing Notes:** Primarily a client-side concern (clear auth context + redirect); the optional server-side blacklist adds half a day at most and can be deferred without blocking the story.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Test: authenticated user logs out → redirected to login; prior JWT rejected on API call
- [ ] Test: direct URL navigation to protected route after logout → redirect to login
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

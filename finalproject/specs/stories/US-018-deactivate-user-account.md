# User Story: Deactivate a User Account

**Story ID:** US-018  
**Epic:** EPIC-004 — Admin Panel & Metrics Dashboard  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 4

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires US-016 (user list as entry point); independent of US-017 (role change) and metrics stories.
     - [x] Negotiable   — Describes what (account deactivated, subsequent requests rejected), not how (confirmation dialog wording, reactivation UI is negotiable).
     - [x] Valuable     — Lena can immediately revoke portal access for a departing employee without waiting for IT to delete the account or the JWT to expire.
     - [x] Estimable    — PATCH endpoint + is_active check in auth middleware + React deactivate button is well-scoped.
     - [x] Small        — Deactivation endpoint + middleware guard + React button with confirmation fits in 1–2 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome including the self-deactivation guard.
-->

---

## 1. Story ID and Title

**US-018 — Deactivate a User Account**

---

## 2. User Story

> As **Lena — The Portal Administrator**,  
> I want to deactivate a user's account  
> so that former employees or misconfigured accounts can no longer access the portal immediately, without waiting for their session token to expire.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given Lena clicks "Deactivate Account" on a user's record and confirms the action, when the request is processed, then the user's `is_active` flag is set to `false` and their row in the user list shows a "Deactivated" status badge.
- [ ] **AC-2:** Given a user's account has been deactivated, when they make any authenticated API request using a previously valid JWT token, then the server returns 401 Unauthorized with `"detail": "Account deactivated. Please contact an administrator."` — even if the token has not yet expired.
- [ ] **AC-3:** Given a deactivated user attempts to log in with correct credentials, when the login request is processed, then the server returns 401 with the same deactivation message — they cannot obtain a new token.
- [ ] **AC-4:** Given Lena attempts to deactivate her own Admin account, when she confirms the action, then the API returns 422 with `"detail": "Admins cannot deactivate their own account"` — preventing self-lockout.
- [ ] **AC-5:** Given a deactivated user has previously submitted ideas, when Lena or Marcus views the idea list or idea detail, then those ideas are still visible — deactivation does not delete or hide a user's submitted ideas.

### Out of Scope for This Story
- Reactivating a deactivated account — Lena may set `is_active` back to `true` using the same PATCH endpoint; a dedicated "Reactivate" button in the UI is a post-Phase 1 UX improvement.
- Deleting a user account and all associated data — deferred indefinitely (data retention requirement); deactivation is the supported offboarding action.
- Admin notification or audit log entry when an account is deactivated — deferred to a future admin audit story.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `PATCH /api/users/{id}/deactivate` — sets `users.is_active = false`; returns updated user object; Admin role required
- Auth middleware (`app/dependencies.py` → `get_current_user`): after resolving the user from the JWT `sub` claim, check `users.is_active`; if `false`, raise `HTTPException(401, "Account deactivated")` — this enforcement covers AC-2 and AC-3
- React: "Deactivate" button on user row/detail in `UserManagementPage`; triggers a confirmation modal before calling PATCH; on success, updates the `is_active` badge without full page reload

### Data / Schema Considerations
- `users.is_active` column (boolean, default `true`) — must exist; if not created in EPIC-001, add in this story's migration
- No cascade delete — idea records retain `submitter_id` FK; ideas are never hidden or deleted when a user is deactivated (AC-5)
- Deactivated user's ideas: `submitter_name` still resolves via JOIN; evaluators see ideas from deactivated users normally

### Edge Cases to Handle
- Deactivating the only Admin account — the self-deactivation guard (AC-4) prevents Lena from deactivating herself; but what if there are two admins and one deactivates the other? Phase 1 allows this — add a note to documentation but do not enforce a minimum-admin count in code
- Reactivation path: `PATCH /api/users/{id}` with `{ is_active: true }` works in Phase 1 without a dedicated UI button

### Non-Functional Constraints
- NFR-S4: Deactivated user's in-flight JWT tokens must be rejected immediately — the auth middleware DB check on every request achieves this without a token revocation list
- NFR-P1: The `is_active` check in `get_current_user` adds one DB read per request — ensure `users` table has an index on `id` (primary key, already indexed) to keep this overhead negligible

### External Dependencies
- US-016 (user list) must ship first to provide the deactivation entry point in the UI.
- EPIC-001 `get_current_user` dependency must be extended with the `is_active` check; coordinate to avoid merge conflicts.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** The endpoint itself is trivial; the critical work is the `is_active` check in the auth middleware and confirming that idea data is preserved — both are well-scoped and tested with existing fixtures.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: deactivate sets `is_active = false`; deactivated user's existing JWT returns 401; deactivated user cannot log in; self-deactivation returns 422; ideas from deactivated user still visible to evaluator
- [ ] `is_active` column migration committed (if not already present from EPIC-001)
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

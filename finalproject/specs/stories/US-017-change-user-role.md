# User Story: Change a User's Role

**Story ID:** US-017  
**Epic:** EPIC-004 — Admin Panel & Metrics Dashboard  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 4

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires US-016 (user list as entry point); the PATCH endpoint and role-change logic are independently buildable.
     - [x] Negotiable   — Describes what (role change takes immediate effect), not how (inline dropdown vs. modal, confirmation step is negotiable).
     - [x] Valuable     — Lena can promote Marcus to Evaluator or revoke a departing employee's elevated permissions without raising an IT ticket.
     - [x] Estimable    — PATCH endpoint + role validation + React role selector is well-scoped and well-understood.
     - [x] Small        — Single PATCH endpoint + React dropdown + role update fits in 1–2 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome including the self-demotion guard.
-->

---

## 1. Story ID and Title

**US-017 — Change a User's Role**

---

## 2. User Story

> As **Lena — The Portal Administrator**,  
> I want to change any user's role between Submitter and Admin/Evaluator  
> so that new evaluators gain access to the review dashboard and departing ones lose it immediately without a system restart.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given Lena is viewing a user's record on the User Management page, when she selects a new role from the role dropdown and saves, then the user's role is updated in the database immediately and the role badge on the user list refreshes to show the new role.
- [ ] **AC-2:** Given the role change is saved successfully, when the affected user makes their next API call using their existing JWT token, then the server enforces the new role — they gain or lose access to role-restricted endpoints without needing to log out and back in.
- [ ] **AC-3:** Given Lena attempts to change a user's role to the same role they already hold (e.g., Submitter → Submitter), when she saves, then the API returns 200 with the unchanged user record — no error, no side effects.
- [ ] **AC-4:** Given Lena attempts to demote her own Admin account to Submitter, when she saves, then the API returns 422 with `"detail": "Admins cannot demote their own account"` — preventing self-lockout.
- [ ] **AC-5:** Given an Evaluator-role token is used to call the role-change endpoint, when the request is processed, then the server returns 403 — only Admin-role tokens may change user roles.

### Out of Scope for This Story
- Deactivating a user account — handled by US-018.
- Password reset on behalf of a user — deferred to a post-Phase 1 admin story.
- Assigning a role at the time of user invitation — deferred with new-user invitation to post-Phase 1.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `PATCH /api/users/{id}/role` — accepts `{ role: "submitter" | "admin" }` (Phase 1 has two roles only); validates that the requester is Admin and is not demoting themselves; returns updated user object
- React: role selector dropdown on the user row or user detail panel within `UserManagementPage`; save triggers PATCH and optimistically updates the role badge

### Data / Schema Considerations
- `users.role` column updated in place — no role history table in Phase 1
- JWT tokens encode the role at issue time; after a role change, the user's existing token continues to carry the old role claim until it expires (max 8 hours per NFR-S4) — this is acceptable in Phase 1
- For immediate enforcement (AC-2): the server must re-read `users.role` from the DB on each request rather than trusting the JWT claim. The JWT is used only for identity (user ID); the authoritative role is always fetched from DB. Document this clearly in `app/dependencies.py`.

### Edge Cases to Handle
- Role change for a deactivated user — allow (Lena may want to pre-configure a role before reactivating); deactivation check happens at login, not role-read time
- Concurrent role change (two admins simultaneously changing the same user's role) — last-write-wins is acceptable in Phase 1; no optimistic locking required

### Non-Functional Constraints
- NFR-P1: PATCH endpoint must respond in ≤ 500 ms at p95
- NFR-S5: Admin RBAC enforced server-side; Evaluator/Submitter tokens return 403

### External Dependencies
- US-016 (user list page) must ship first to provide the role-change entry point in the UI.
- EPIC-001 (US-005): `require_role` dependency in FastAPI must support re-reading role from DB, not only from JWT claim.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** PATCH endpoint with two-role validation + self-demotion guard + React dropdown; the most important design decision is the DB-authoritative role enforcement pattern (documented above).

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: Submitter → Admin upgrade; Admin → Submitter downgrade; same-role is idempotent 200; self-demotion returns 422; Evaluator token returns 403; role is enforced on next API call without re-login
- [ ] DB-authoritative role enforcement pattern documented in `app/dependencies.py`
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

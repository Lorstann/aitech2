# User Story: Search and View Users in Admin Panel

**Story ID:** US-016  
**Epic:** EPIC-004 — Admin Panel & Metrics Dashboard  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 4

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Requires EPIC-001 (Admin role, users table); independent of US-017, US-018.
     - [x] Negotiable   — Describes what (search + paginated user list), not how (table vs. card, filter placement is negotiable).
     - [x] Valuable     — Lena can locate any user's account and see their current role without needing DB access — eliminating manual lookups.
     - [x] Estimable    — GET /api/users with search param + React list page is well-understood read-only work.
     - [x] Small        — Search endpoint + React user-management page fits in 1–2 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome including role-restriction and empty-result tests.
-->

---

## 1. Story ID and Title

**US-016 — Search and View Users in Admin Panel**

---

## 2. User Story

> As **Lena — The Portal Administrator**,  
> I want to search for users by name or email and see their current role and account status  
> so that I can quickly locate any user's account before making a role change or deactivation decision.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given Lena navigates to the User Management page in the Admin Panel, when the page loads, then she sees a paginated list of all registered users showing each user's display name, email address, current role (Submitter / Admin/Evaluator), and account status (Active / Deactivated).
- [ ] **AC-2:** Given Lena types a partial name or email into the search field, when she submits the search, then the list updates to show only users whose name or email contains the search string (case-insensitive), and the page resets to page 1.
- [ ] **AC-3:** Given the search query matches no users, when the results load, then the list displays "No users found matching '[query]'" and no user rows are rendered.
- [ ] **AC-4:** Given there are more than 20 users, when Lena views the user list without a search filter, then pagination controls are visible and navigating to page 2 loads the next set of up to 20 users.
- [ ] **AC-5:** Given an authenticated Evaluator-role user navigates directly to the User Management URL, when the page loads, then they receive a 403 response and the user list is not rendered — only Admin-role tokens may access this endpoint.

### Out of Scope for This Story
- Changing a user's role — handled by US-017.
- Deactivating a user account — handled by US-018.
- Inviting a new user by email — deferred to a post-Phase 1 story.
- Filtering users by role (beyond name/email search) — deferred to a future enhancement.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `GET /api/users` — query params: `search` (optional string, applied to `name` and `email`), `page` (default 1), `page_size` (default 20)
- Response shape: `{ total, page, page_size, items: [{ id, name, email, role, is_active }] }`
- React page: `UserManagementPage` — route `/admin/users`; protected by `ProtectedRoute` with `role: admin`
- Search input: debounced (300 ms) to avoid excessive API calls on keystroke

### Data / Schema Considerations
- No new DB tables — queries `users` table; `is_active` column introduced in EPIC-001 (US deactivation story) may need to be added here if not yet present
- Index on `users(email)` and `users(name)` recommended for search performance; SQLite `LIKE` on unindexed columns is acceptable at Phase 1 volumes

### Edge Cases to Handle
- Search string containing SQL wildcard characters (`%`, `_`) — sanitised via SQLAlchemy parameterised queries; never raw f-string SQL
- Deactivated users — still appear in the list with `is_active: false` badge so Lena can see their status; they are not hidden

### Non-Functional Constraints
- NFR-P1: `GET /api/users` must respond in ≤ 500 ms at p95
- NFR-S5: Admin RBAC enforced server-side; Evaluator and Submitter tokens return 403

### External Dependencies
- EPIC-001: `users` table and Admin role must exist before this story can ship.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** Read-only GET endpoint with search + pagination + React list page — a well-understood CRUD pattern; the main consideration is search sanitisation and the Admin RBAC guard.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: all users returned for empty search; name/email partial match returns correct subset; no-match returns empty list; pagination at boundary; Evaluator token returns 403
- [ ] Search input sanitised via parameterised query — no raw f-string SQL
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

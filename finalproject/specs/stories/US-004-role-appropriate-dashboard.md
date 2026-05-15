# User Story: Access Role-Appropriate Dashboard After Login

**Story ID:** US-004  
**Epic:** EPIC-001 — User Authentication & Identity Management  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 1

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Builds on the auth context and JWT role claim wired in US-002; does not require US-003.
     - [x] Negotiable   — Describes what (role-based routing to correct dashboard), not how (React Router implementation is a team choice).
     - [x] Valuable     — Marcus lands on the evaluator dashboard and Asel on the submitter view immediately after login — no confusion or manual navigation needed.
     - [x] Estimable    — Role claim is already in the JWT; this is React Router conditional routing + two placeholder dashboard shells.
     - [x] Small        — Role-based routing + two dashboard page shells fits in 1–2 days.
     - [x] Testable     — Each AC has a concrete, observable redirect or page-content outcome.
-->

---

## 1. Story ID and Title

**US-004 — Access Role-Appropriate Dashboard After Login**

---

## 2. User Story

> As **Marcus — The Innovation Evaluator**,  
> I want to be taken to the evaluator dashboard immediately after logging in  
> so that I can start reviewing ideas without having to navigate manually or see a submitter-only interface.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a user with the Submitter role logs in successfully, when redirected post-login, then they land on the Submitter dashboard (`/dashboard/submit`) showing their personal idea feed — not the evaluator or admin view.
- [ ] **AC-2:** Given a user with the Admin/Evaluator role logs in successfully, when redirected post-login, then they land on the Evaluator dashboard (`/dashboard/evaluate`) showing the idea review queue — not the submitter view.
- [ ] **AC-3:** Given an authenticated Submitter manually navigates to `/dashboard/evaluate` in the browser, when the page loads, then they are redirected to `/dashboard/submit` and see no evaluator content.
- [ ] **AC-4:** Given an authenticated Evaluator manually navigates to `/dashboard/submit`, when the page loads, then they are permitted to view it (evaluators can also submit ideas — they hold a superset of submitter permissions).
- [ ] **AC-5:** Given an unauthenticated visitor navigates to any `/dashboard/*` route, when the page loads, then they are redirected to `/login` without seeing any dashboard content.

### Out of Scope for This Story
- Actual idea list content in the dashboards — dashboard shells with correct routing are sufficient here; real content is populated by EPIC-002 (Submitter) and EPIC-003 (Evaluator).
- Admin-specific panel routing (`/admin/*`) — owned by EPIC-004.
- Navigation menu conditional rendering based on role — acceptable to implement here as a small addition or defer to a UI polish story.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- React `ProtectedRoute` component — wraps routes, checks `AuthContext` for authentication and optionally role
- React Router routes: `/dashboard/submit` (Submitter + Evaluator), `/dashboard/evaluate` (Evaluator + Admin only)
- `AuthContext` — must expose `currentUser.role` consumed from the JWT `role` claim

### Data / Schema Considerations
- No new DB changes — role is carried in the JWT payload (set at login in US-002)
- Role values: `submitter` | `admin` (admin covers evaluator capability in Phase 1)

### Edge Cases to Handle
- JWT role claim tampered client-side — React routing trusts the decoded JWT claim for UX only; server-side RBAC (US-005) is the authoritative enforcement layer
- Role changes while session is active — user sees old role-based routing until they log out and back in; acceptable in Phase 1

### Non-Functional Constraints
- NFR-U2: Role-based redirect must complete within the normal page load budget (LCP ≤ 2.5 s per NFR-P2); no extra round-trip should be introduced

### External Dependencies
- None.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~1–2 days  
**Confidence:** High  
**Sizing Notes:** React Router conditional routing with role from JWT context is a straightforward pattern; the main effort is creating the two dashboard page shells and wiring the ProtectedRoute wrapper correctly.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: Submitter login → `/dashboard/submit`; Evaluator login → `/dashboard/evaluate`; Submitter access to `/dashboard/evaluate` → redirect
- [ ] Unauthenticated access to any `/dashboard/*` → redirect to `/login`
- [ ] No new ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

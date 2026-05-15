# Epic: User Authentication & Identity Management

**Epic ID:** EPIC-001  
**PRD Reference:** specs/prds/prd-innovatepam-portal.md  
**Owner:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** Backlog  
**Target Release:** Phase 1 — Q3 2026

---

## 1. Epic Title

**User Authentication & Identity Management**

---

## 2. Description

This epic delivers secure user registration, login, logout, and role-based access control so that every person interacting with the InnovatEPAM Portal can be authenticated and granted only the capabilities appropriate to their role. Without this foundation, no other portal capability can be safely accessed or enforced, making it the highest-priority Epic to deliver first. It directly supports the PRD goal of launching a production-ready Core Portal by Q3 2026, as defined in `prd-innovatepam-portal.md`.

---

## 3. Primary Persona

**Persona:** Asel — The Idea Submitter  
**Why they benefit:** Asel currently has no established channel to share ideas; registration and a personal account give her a persistent identity in the system so her submissions are attributed, tracked, and visible only to her.

**Secondary Personas:**
- Marcus — The Innovation Evaluator — gains a secure login and the Evaluator role that unlocks the review dashboard.
- Lena — The Portal Administrator — gains Admin role access, enabling her to manage users and enforce access policies.

---

## 4. Success Criteria

- [ ] FR-01 implemented: A visitor can register with a valid email and password meeting complexity rules (8 chars, 1 uppercase, 1 number); duplicate email registration is rejected with a clear error.
- [ ] FR-02 implemented: A registered user can log in and receive a JWT session token; login with incorrect credentials returns a 401 with no information leak about which field was wrong.
- [ ] FR-03 implemented: All FastAPI routes enforce RBAC server-side; a Submitter-role token cannot access Evaluator or Admin endpoints (returns 403).
- [ ] NFR-S2 & NFR-S4 satisfied: Passwords are stored as bcrypt hashes (cost ≥ 12); JWT tokens expire after 8 hours and refresh tokens rotate on each use.
- [ ] Employee portal usability satisfaction score ≥ 4.0 / 5.0 (PRD metric): Registration and login flows are completable by a first-time user within 2 minutes without guidance (verified by usability test or survey).

---

## 5. Scope / Complexity

**Estimate:** M  
**Justification:** Spans three FRs across the full stack (React registration/login forms, FastAPI auth endpoints, JWT middleware, SQLite user table, RBAC decorators) with security-critical requirements that demand thorough testing.

### In Scope
- FR-01: User registration with email + password, server-side complexity validation
- FR-02: Email/password login, JWT issuance, logout (token invalidation)
- FR-03: Role model (Submitter / Admin/Evaluator), RBAC middleware on all API routes
- NFR-S1 (TLS), NFR-S2 (bcrypt), NFR-S4 (JWT expiry/rotation), NFR-S5 (server-side RBAC)
- React pages: Register, Login, and auth context/provider for the SPA

### Out of Scope
- SSO / OAuth integration — explicitly excluded from Phase 1 (PRD §7.2); deferred to a future release
- Multi-factor authentication — not in Phase 1 scope; may be addressed in a security hardening release
- Password reset / forgot-password flow — deferred to EPIC-004 (Admin & Metrics) or a follow-on story if capacity allows
- User self-service profile editing — deferred to EPIC-004

---

## 6. Dependencies

| # | Dependency                              | Type     | Status  | Owner                    |
|---|-----------------------------------------|----------|---------|--------------------------|
| 1 | SQLite schema design and DB initialisation | Decision | Pending | Backend Lead             |
| 2 | JWT secret and token configuration decision (expiry, algorithm) | Decision | Pending | Tech Lead / Security     |
| 3 | Deployment environment provides TLS termination (NFR-S1) | Service | Pending | DevOps / Infra           |

---

## 7. User Stories

| Story ID | Title                                          | Status | Story File |
|----------|------------------------------------------------|--------|------------|
| US-001   | Register New Portal Account                    | To Do  | specs/stories/US-001-register-new-portal-account.md |
| US-002   | Log In with Email and Password                 | To Do  | specs/stories/US-002-log-in-email-password.md |
| US-003   | Log Out and End Authenticated Session          | To Do  | specs/stories/US-003-log-out-end-session.md |
| US-004   | Access Role-Appropriate Dashboard After Login  | To Do  | specs/stories/US-004-role-appropriate-dashboard.md |
| US-005   | Block Unauthorized API Access by Role          | To Do  | specs/stories/US-005-block-unauthorized-api-access.md |

---

## Notes & Open Questions

- [ ] Should the initial Admin account be seeded via a migration script or created through a separate bootstrap CLI command?
- [ ] Confirm whether role assignment at registration defaults all new users to Submitter, requiring an Admin to promote them.

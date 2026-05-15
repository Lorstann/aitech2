# User Story: Register New Portal Account

**Story ID:** US-001  
**Epic:** EPIC-001 — User Authentication & Identity Management  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 1

---

<!-- INVEST CHECKLIST
     - [x] Independent  — No other story needs to ship first; creates the users table and register endpoint from scratch.
     - [x] Negotiable   — Describes what (account creation with validated credentials), not how (bcrypt implementation detail negotiable).
     - [x] Valuable     — Asel gains a persistent portal identity; without registration no other capability is accessible.
     - [x] Estimable    — Full-stack scope is well-understood: one React form, one POST endpoint, one DB table.
     - [x] Small        — Register form + API endpoint + DB write fits comfortably in 2 developer-days.
     - [x] Testable     — Every AC has a concrete pass/fail outcome verifiable by automated test or manual check.
-->

---

## 1. Story ID and Title

**US-001 — Register New Portal Account**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to register for a portal account using my email address and a password  
> so that I have a persistent, personal identity in the system through which my ideas are attributed and tracked.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a visitor is on the registration page, when they submit a valid email and a password meeting complexity rules (minimum 8 characters, at least 1 uppercase letter, at least 1 number), then a new user account is created with role "Submitter" and the visitor is redirected to the login page with a success message.
- [ ] **AC-2:** Given a visitor submits a password that fails complexity rules, when the form is submitted, then inline validation errors appear next to the password field identifying which rule was violated and the account is not created.
- [ ] **AC-3:** Given an email address is already registered, when a visitor attempts to register with the same email, then the API returns a 400 error and the form displays "An account with this email already exists" — no information about the existing account is disclosed.
- [ ] **AC-4:** Given a visitor leaves the email or password field empty, when they attempt to submit, then the form prevents submission and displays a "This field is required" error on each empty field.
- [ ] **AC-5:** Given a visitor submits a malformed email address (e.g., missing "@"), when the form is submitted, then a field-level validation error appears and the account is not created.

### Out of Scope for This Story
- Role selection during registration — all new accounts default to Submitter; role changes are handled by EPIC-004.
- Email verification / confirmation link — deferred to a post-Phase 1 security hardening story.
- Social / SSO registration — explicitly excluded from Phase 1 (PRD §7.2).

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `POST /api/auth/register` — accepts `{ email, password }`, returns 201 on success or 400 on validation failure
- React page: `RegisterPage` component with controlled form and inline error display
- Auth context / SPA provider — initial wiring needed here so downstream login story can consume it

### Data / Schema Considerations
- `users` table: `id` (UUID), `email` (unique, indexed), `hashed_password`, `role` (enum: submitter | admin), `is_active` (bool, default true), `created_at`
- Role defaults to `submitter` on creation; no role field accepted from client

### Edge Cases to Handle
- Concurrent duplicate registrations (race condition on unique email) — handle with DB unique constraint + catch IntegrityError
- Whitespace-padded emails — strip and lowercase before persisting

### Non-Functional Constraints
- NFR-S2: Password must be hashed with bcrypt, cost factor ≥ 12; plaintext password must never be logged or stored
- NFR-S1: Endpoint must only be served over TLS (enforced at infrastructure level)
- NFR-S3: Input must be validated server-side via Pydantic; do not trust client-side validation alone

### External Dependencies
- None — no external services required for registration.

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** ~2 days  
**Confidence:** High  
**Sizing Notes:** Standard registration pattern with well-understood full-stack scope (React form + FastAPI endpoint + SQLite write + bcrypt hashing); complexity comes from security requirements, not business logic.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Unit tests written and passing (coverage meets 80% backend threshold — NFR-M1)
- [ ] Integration test: POST /api/auth/register with valid, duplicate, and invalid payloads
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment
- [ ] `users` table migration script committed and documented

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

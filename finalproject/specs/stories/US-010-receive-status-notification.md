# User Story: Receive Notification When Idea Status Changes

**Story ID:** US-010  
**Epic:** EPIC-002 — Idea Submission & Submitter Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 2

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Can ship after US-006 (ideas exist) and after EPIC-003 (status changes originate there); does not block any EPIC-002 sibling.
     - [x] Negotiable   — Describes what (submitter is notified on status change via email and in-app), not how (polling vs. WebSocket for in-app is negotiable).
     - [x] Valuable     — Asel is informed of decisions without having to check manually — directly resolves her pain point of receiving no acknowledgement.
     - [x] Estimable    — SMTP email trigger + in-app notification record + polling UI is well-understood; SMTP config is the main risk.
     - [x] Small        — Notification hook + email send + in-app notification table + React polling indicator fits in 2–3 developer-days.
     - [x] Testable     — Each AC has a concrete pass/fail outcome, including the no-notification-for-other-users boundary test.
-->

---

## 1. Story ID and Title

**US-010 — Receive Notification When Idea Status Changes**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to receive a notification when the status of one of my ideas changes  
> so that I am informed of evaluation decisions immediately without having to log in and check manually.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given an Evaluator changes the status of Asel's idea (e.g., from "Submitted" to "Under Review"), when the status change is saved, then Asel receives an email to her registered address within 2 minutes containing the idea title, the new status, and a direct link to the idea's detail page.
- [ ] **AC-2:** Given the same status change occurs, when Asel next views the portal (or within the polling interval), then an in-app notification badge or banner appears indicating "Your idea '[title]' has been updated to [status]".
- [ ] **AC-3:** Given Asel has multiple ideas and only one has its status changed, when notifications are delivered, then only Asel receives a notification — no other submitter's inbox or in-app feed is affected.
- [ ] **AC-4:** Given the SMTP relay is unavailable when a status change occurs, when the email send fails, then the failure is logged server-side and the in-app notification is still created — the status change itself is not rolled back.
- [ ] **AC-5:** Given an in-app notification has been shown to Asel, when she clicks it or dismisses it, then it is marked as read and does not reappear on subsequent page visits.

### Out of Scope for This Story
- Real-time push notifications (WebSocket / SSE) — polling (every 30 s) is acceptable in Phase 1; push deferred to a post-Phase 1 enhancement.
- Notification preferences or opt-out settings — deferred to a post-Phase 1 story.
- Email templating / branded HTML email — plain-text email is acceptable in Phase 1; HTML templates deferred.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `POST /api/notifications` (internal) — called by the status-change handler in EPIC-003's `PATCH /api/ideas/{id}/status`; creates a `notifications` record and triggers email send
- `GET /api/notifications/mine` — returns unread notifications for the current user; polled by the React frontend every 30 seconds
- `PATCH /api/notifications/{id}/read` — marks a notification as read
- React: `NotificationBadge` component in `NavBar`; polling via `setInterval` or React Query `refetchInterval`
- Email: plain-text email sent via `smtplib` / `aiosmtplib`; SMTP config from environment variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`)

### Data / Schema Considerations
- `notifications` table: `id` (UUID), `user_id` (FK → users.id), `idea_id` (FK → ideas.id), `message` (text), `is_read` (bool, default false), `created_at`
- Email send is a side effect — must not be in the same DB transaction as the status update; use a post-commit hook or background task (FastAPI `BackgroundTasks`)

### Edge Cases to Handle
- SMTP failure must not roll back the idea status change — use `BackgroundTasks` so email send runs after response is returned
- Duplicate notifications (e.g., rapid double status change) — acceptable in Phase 1; deduplication deferred
- Polling interval during long inactivity — browser tab may stop polling; acceptable in Phase 1

### Non-Functional Constraints
- NFR-S1: Email must be sent over SMTP with TLS (`STARTTLS` or `SMTPS`)
- NFR-S5: `GET /api/notifications/mine` must filter by `user_id = current_user.id` server-side; users must not see each other's notifications

### External Dependencies
- SMTP relay must be configured in the deployment environment (EPIC-002 dependency #2).
- EPIC-003 (Evaluation Workflow) triggers the status change that causes notifications to be sent; this story can be developed with a test stub but requires EPIC-003 for end-to-end testing.

---

## 5. Estimation

**Story Points:** 3  
**Estimated Effort:** ~2–3 days  
**Confidence:** Medium  
**Sizing Notes:** Notification table + email send via SMTP + in-app polling + read/unread state spans several layers; confidence is Medium because SMTP relay availability in the dev/staging environment is an open dependency.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Tests: status change creates notification record; email send is triggered (mocked in unit tests); GET /api/notifications/mine returns only own notifications; mark-as-read toggles `is_read`
- [ ] SMTP failure does not roll back status change (verified by unit test with mocked SMTP failure)
- [ ] `notifications` table migration committed
- [ ] SMTP environment variables documented in deployment guide
- [ ] No new Ruff or ESLint errors introduced
- [ ] Feature deployed to staging environment

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

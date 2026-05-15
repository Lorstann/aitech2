# Epic: Idea Submission & Submitter Tracking

**Epic ID:** EPIC-002  
**PRD Reference:** specs/prds/prd-innovatepam-portal.md  
**Owner:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** Backlog  
**Target Release:** Phase 1 — Q3 2026

---

## 1. Epic Title

**Idea Submission & Submitter Tracking**

---

## 2. Description

This epic delivers the end-to-end experience for employees to submit innovation ideas — including filling in structured fields, attaching supporting files, and tracking the status and feedback on each of their submissions through a personal "My Ideas" view. It is the core value proposition of the InnovatEPAM Portal for individual contributors, directly addressing Asel's pain point of having no established, acknowledged channel for sharing ideas. It implements the submission and tracking capabilities detailed in `prd-innovatepam-portal.md` and is the primary driver of the "≥ 200 tracked submissions per quarter" success metric.

---

## 3. Primary Persona

**Persona:** Asel — The Idea Submitter  
**Why they benefit:** Asel currently gets no acknowledgement when sharing ideas informally and has no visibility into evaluation status; this epic gives her a structured submission form, a confirmation that her idea was received, and a personal dashboard to follow its progress.

**Secondary Personas:**
- Marcus — The Innovation Evaluator — indirectly benefits as submitted ideas (with all context and attachments) appear in his evaluation queue after this epic ships.

---

## 4. Success Criteria

- [ ] FR-04 implemented: An authenticated Submitter can create an idea with title, description, category, and expected impact; all required fields are validated before submission is accepted.
- [ ] FR-05 implemented: A Submitter can attach files (PDF, DOCX, PNG, JPG, XLSX) up to 10 MB each; oversized or disallowed file types are rejected with a specific error message.
- [ ] FR-06 implemented: Every submitted idea is persisted with a unique ID, `created_at` timestamp, submitter identity, and status defaulting to "Submitted".
- [ ] FR-09 implemented: The "My Ideas" view shows only the authenticated submitter's own ideas with current status and any evaluator comments; attempting to access another user's idea returns 403.
- [ ] FR-10 implemented (Should): The submitter receives an email notification and in-app notification when their idea status changes.
- [ ] PRD metric — Idea submission completion rate: ≥ 80% of users who reach the submission form complete and submit it (verified via analytics event tracking).
- [ ] PRD metric — Tracked idea submissions per quarter: architecture supports recording and counting ≥ 200 submissions without performance degradation.

---

## 5. Scope / Complexity

**Estimate:** M  
**Justification:** Five FRs spanning a multi-field React form with file upload, a FastAPI multipart endpoint, SQLite persistence, a notification side-effect (email + in-app), and a filtered "My Ideas" read view — moderate complexity with a well-understood domain.

### In Scope
- FR-04: Idea submission form (title, description, category, expected impact)
- FR-05: File attachment upload (allowlisted types, 10 MB limit, MIME-type validation per NFR-S6)
- FR-06: Idea persistence with unique ID, timestamp, submitter identity, and status lifecycle
- FR-09: Submitter "My Ideas" view — own ideas only, with status and evaluator comments
- FR-10: Status-change notifications — email via SMTP and in-app notification (polling acceptable in Phase 1)
- NFR-P3 (file upload ≤ 10 s on 10 Mbps), NFR-S6 (MIME-type allowlist), NFR-U2 (submission completable in < 5 min)

### Out of Scope
- Dynamic category-based form fields — deferred to Phase 2 (Smart Submission Forms)
- In-browser multi-file attachment preview — deferred to Phase 3 (Multi-Media Support)
- Draft save and resume — deferred to Phase 4 (Draft Management)
- Evaluator/Admin idea list and status management — owned by EPIC-003
- User account management — owned by EPIC-004

---

## 6. Dependencies

| # | Dependency                                    | Type  | Status  | Owner            |
|---|-----------------------------------------------|-------|---------|------------------|
| 1 | EPIC-001: User Authentication & Identity Management — authenticated user context required for idea ownership | Epic | Pending | EPIC-001 team    |
| 2 | SMTP relay configured in deployment environment for email notifications (FR-10) | Service | Pending | DevOps / Infra  |
| 3 | File storage strategy decision: local filesystem vs. object storage for attachments | Decision | Pending | Tech Lead        |

---

## 7. User Stories

| Story ID | Title                                            | Status | Story File |
|----------|--------------------------------------------------|--------|------------|
| US-006   | Submit Idea with Structured Fields               | To Do  | specs/stories/US-006-submit-idea-structured-fields.md |
| US-007   | Attach File to Idea Submission                   | To Do  | specs/stories/US-007-attach-file-idea-submission.md |
| US-008   | View List of My Submitted Ideas                  | To Do  | specs/stories/US-008-view-my-submitted-ideas.md |
| US-009   | View Idea Detail and Evaluator Feedback          | To Do  | specs/stories/US-009-view-idea-detail-feedback.md |
| US-010   | Receive Notification When Idea Status Changes    | To Do  | specs/stories/US-010-receive-status-notification.md |

---

## Notes & Open Questions

- [ ] Should file attachments be stored on the local filesystem (simpler for Phase 1) or in an object store (more scalable)? Decision needed before development starts.
- [ ] Confirm the set of idea categories for the submission form — should these be configurable by Admin or hardcoded in Phase 1?

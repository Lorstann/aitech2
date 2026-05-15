# Product Requirements Document (PRD)

**Project Name:** InnovatEPAM Portal  
**Version:** 1.0  
**Author:** InnovatEPAM Product Team  
**Date:** 2026-05-15  
**Status:** Draft

---

## 1. Overview

### 1.1 Purpose
This document defines the product requirements for the InnovatEPAM Portal — a web-based employee innovation management platform that enables EPAM employees to submit ideas, and evaluators and administrators to review, score, and action those ideas through a structured workflow.

### 1.2 Problem Statement
EPAM currently has no centralised channel for capturing employee innovation. Ideas are shared ad-hoc via email, Slack, or informal conversations, resulting in an estimated 70–80% of submitted ideas going untracked and unevaluated. [ASSUMED] Employees report low motivation to share ideas because there is no visibility into whether their submission was received or acted upon. Administrators have no audit trail, making it impossible to measure the organisation's innovation output or identify recurring themes. The absence of a structured workflow means high-value ideas are lost before they can be assessed for business impact.

### 1.3 Goals
- Launch a production-ready Core Portal (Phase 1) covering registration, submission, and admin evaluation by Q3 2026.
- Increase the number of trackable employee idea submissions from 0 (baseline) to 200+ per quarter within 90 days of launch.
- Reduce average idea evaluation turnaround time from untracked (baseline) to under 5 business days by end of Q4 2026.
- Achieve an employee satisfaction score of ≥ 4.0 / 5.0 on portal usability within 60 days of Phase 1 launch.
- Deliver all 7 phases of the platform roadmap by Q2 2027, enabling advanced workflows including multi-stage review, blind evaluation, and scoring.

---

## 2. User Personas

### Persona 1: Asel — The Idea Submitter
- **Role:** Software Engineer / Individual Contributor
- **Background:** Asel is a mid-level engineer at EPAM with 3 years of experience. She frequently spots process inefficiencies and product improvement opportunities during project work but has no established channel to share them.
- **Goals:** Quickly submit an idea with supporting context, track whether it has been reviewed, and receive feedback on its outcome.
- **Pain Points:** Does not know who to send ideas to; gets no acknowledgement when sharing informally; unsure whether her ideas are taken seriously; has no visibility into evaluation status.
- **Technical Proficiency:** High — comfortable with web applications, file uploads, and form-based workflows.

### Persona 2: Marcus — The Innovation Evaluator
- **Role:** Senior Manager / Chapter Lead
- **Background:** Marcus is responsible for evaluating innovation submissions from his department. He currently receives ideas sporadically via email and spends significant time chasing context and attachments before he can assess a submission.
- **Goals:** Review all pending ideas in one place, access full submission details and attachments, make an accept/reject decision with a written rationale, and track ideas across their lifecycle.
- **Pain Points:** Ideas arrive in different formats with inconsistent context; no single place to see all submissions; no audit trail for decisions; evaluation is time-consuming and undifferentiated.
- **Technical Proficiency:** Medium — comfortable with web dashboards but not a power user.

### Persona 3: Lena — The Portal Administrator
- **Role:** Innovation Programme Manager / Platform Admin
- **Background:** Lena owns the innovation programme end-to-end. She is responsible for ensuring the portal operates correctly, managing user roles, overseeing submission volumes, and reporting innovation metrics to senior leadership.
- **Goals:** Manage user accounts and roles, monitor submission pipeline health, export metrics for reporting, and configure evaluation workflows.
- **Pain Points:** No real-time visibility into submission volumes or evaluation backlog; manual effort to compile reports; no way to enforce consistent evaluation standards.
- **Technical Proficiency:** Medium — familiar with admin dashboards and data exports.

---

## 3. Use Cases

### UC-01: Submit an Innovation Idea
- **Actor:** Asel (Idea Submitter)
- **Precondition:** Asel is registered and logged in to the InnovatEPAM Portal.
- **Main Flow:**
  1. Asel navigates to "Submit Idea" from the main dashboard.
  2. She fills in the idea title, description, category, and expected business impact.
  3. She uploads one or more supporting attachments (documents, images).
  4. She reviews her submission on a confirmation screen and clicks "Submit".
  5. The system saves the idea with status "Submitted" and sends Asel an email confirmation.
- **Postcondition:** The idea is stored in the system with status "Submitted" and is visible to evaluators.
- **Alternative Flows:** If a required field is missing, the form displays inline validation errors and prevents submission. If the file size exceeds the limit, the system rejects the attachment and shows an error message.

### UC-02: Evaluate a Submitted Idea
- **Actor:** Marcus (Evaluator)
- **Precondition:** Marcus is logged in with Evaluator or Admin role. At least one idea has status "Submitted".
- **Main Flow:**
  1. Marcus opens the Evaluator Dashboard and sees a list of ideas awaiting review.
  2. He selects an idea to open its detail view, including description, attachments, and submitter information.
  3. He changes the idea status to "Under Review".
  4. He writes an evaluation comment and selects a decision: "Accepted" or "Rejected".
  5. He confirms the decision; the system updates the idea status and notifies the submitter.
- **Postcondition:** The idea status is updated to "Accepted" or "Rejected", the evaluator's comment is stored, and the submitter receives a status notification.
- **Alternative Flows:** If Marcus closes the detail view without saving, the status remains unchanged. If no evaluator is assigned, any admin may evaluate.

### UC-03: Track Idea Status
- **Actor:** Asel (Idea Submitter)
- **Precondition:** Asel is logged in and has previously submitted at least one idea.
- **Main Flow:**
  1. Asel navigates to "My Ideas" from the dashboard.
  2. The system displays all ideas she has submitted with their current status.
  3. She clicks on an idea to view its detail, including any evaluator comment.
- **Postcondition:** Asel can see the current status and evaluator feedback for each of her submitted ideas.
- **Alternative Flows:** If no ideas have been submitted, the page shows an empty state with a prompt to submit the first idea.

### UC-04: Manage Users and Roles
- **Actor:** Lena (Administrator)
- **Precondition:** Lena is logged in with Administrator role.
- **Main Flow:**
  1. Lena navigates to the Admin Panel and selects "User Management".
  2. She searches for a user by name or email.
  3. She selects a user and changes their role (e.g., Submitter → Evaluator).
  4. She saves the change; the system updates the user's permissions immediately.
- **Postcondition:** The selected user's role is updated and they gain or lose access to role-specific features on their next action.
- **Alternative Flows:** If the user does not exist, the search returns no results and Lena can invite a new user by email.

---

## 4. Functional Requirements

> Requirements follow the format: **FR-[ID]** — [The system shall…]

| ID    | Requirement                                                                                                  | Priority | Notes                                                       |
|-------|--------------------------------------------------------------------------------------------------------------|----------|-------------------------------------------------------------|
| FR-01 | The system shall allow any visitor to register for an account using an email address and password.           | Must     | Password must meet minimum complexity (8 chars, 1 uppercase, 1 number). |
| FR-02 | The system shall authenticate registered users via email and password login, issuing a session token on success. | Must  | JWT-based session; token expiry configurable.               |
| FR-03 | The system shall support two roles: Submitter and Admin/Evaluator, with role-based access control enforced on all routes. | Must | Role assigned at registration; changeable by Admin.        |
| FR-04 | The system shall allow authenticated Submitters to create an idea submission containing a title, description, category, and expected impact. | Must | All fields required except attachments.                    |
| FR-05 | The system shall allow Submitters to attach one or more files to an idea submission, with a maximum file size of 10 MB per file. | Must | Supported formats: PDF, DOCX, PNG, JPG, XLSX.              |
| FR-06 | The system shall persist each idea with a unique ID, submission timestamp, submitter identity, and one of the statuses: Submitted, Under Review, Accepted, Rejected. | Must | Status defaults to "Submitted" on creation.                |
| FR-07 | The system shall display a paginated list of all ideas to authenticated Admins/Evaluators, filterable by status and sortable by submission date. | Must | Default sort: newest first.                                |
| FR-08 | The system shall allow Admins/Evaluators to update an idea's status and add an evaluation comment.           | Must     | Status transitions must follow: Submitted → Under Review → Accepted / Rejected. |
| FR-09 | The system shall display to each Submitter only the ideas they submitted, with current status and any evaluator comments. | Must | Submitters must not see other users' ideas.                |
| FR-10 | The system shall send an in-app notification and email to the Submitter when their idea status changes.      | Should   | Email via SMTP; in-app notification via polling or WebSocket. |
| FR-11 | The system shall allow Admins to create, view, update, and deactivate user accounts and assign or change roles. | Must  | Deactivated users cannot log in.                           |
| FR-12 | The system shall provide an Admin dashboard showing total submissions, submissions by status, and average evaluation time. | Should | Read-only metrics view; no real-time requirement in Phase 1.|

---

## 5. Non-Functional Requirements

### 5.1 Performance
- **NFR-P1:** API response time for all standard read operations (idea list, idea detail) must not exceed 500 ms at the 95th percentile under a load of 100 concurrent users.
- **NFR-P2:** The React frontend must achieve a Largest Contentful Paint (LCP) of under 2.5 seconds on a standard broadband connection (10 Mbps+).
- **NFR-P3:** File upload for attachments up to 10 MB must complete within 10 seconds on a 10 Mbps connection.

### 5.2 Security
- **NFR-S1:** All data in transit between client and server must be encrypted using TLS 1.2 or higher.
- **NFR-S2:** All passwords must be hashed using bcrypt with a minimum cost factor of 12 before storage; plaintext passwords must never be persisted or logged.
- **NFR-S3:** The system must implement protections against the OWASP Top 10 vulnerabilities, including SQL injection, XSS, and CSRF.
- **NFR-S4:** JWT tokens must expire after 8 hours of inactivity; refresh tokens must be rotated on each use.
- **NFR-S5:** Role-based access control must be enforced server-side on every FastAPI endpoint; client-side role checks are supplementary only.
- **NFR-S6:** Uploaded files must be scanned for MIME-type mismatch; only explicitly allowlisted file types may be stored.

### 5.3 Reliability & Availability
- **NFR-R1:** The system must achieve 99.5% uptime during business hours (08:00–20:00 local time, Monday–Friday).
- **NFR-R2:** The SQLite database must be backed up automatically every 24 hours; backups must be retained for a minimum of 30 days.
- **NFR-R3:** Recovery Time Objective (RTO) after an unplanned outage: 4 hours. Recovery Point Objective (RPO): 24 hours.

### 5.4 Scalability
- **NFR-SC1:** The Phase 1 architecture must support a minimum of 500 registered users and 1,000 idea submissions without schema changes or data migration.
- **NFR-SC2:** The backend must be stateless (no in-memory session state) to enable horizontal scaling in future phases.

### 5.5 Usability & Accessibility
- **NFR-U1:** The UI must conform to WCAG 2.1 Level AA accessibility standards for all core user flows (registration, login, idea submission, idea tracking).
- **NFR-U2:** A first-time user must be able to complete idea submission within 5 minutes without external guidance.
- **NFR-U3:** The interface must be fully functional on modern browsers (Chrome 120+, Firefox 120+, Safari 17+) and on viewport widths from 375 px (mobile) to 1920 px (desktop).

### 5.6 Maintainability
- **NFR-M1:** Backend unit and integration test coverage must be at least 80% of all non-trivial code paths (measured by pytest-cov).
- **NFR-M2:** Frontend component and integration test coverage must be at least 70% (measured by Vitest).
- **NFR-M3:** All FastAPI endpoints must be documented via OpenAPI (auto-generated by FastAPI); the `/docs` route must be accessible in development.
- **NFR-M4:** All Python code must pass Ruff linting with zero errors; all TypeScript/React code must pass ESLint with zero errors before merge.

---

## 6. Success Metrics

| Metric                                      | Baseline       | Target                          | Measurement Method                                             |
|---------------------------------------------|----------------|---------------------------------|----------------------------------------------------------------|
| Tracked idea submissions per quarter        | 0              | ≥ 200 by end of Q3 2026         | Count of ideas with status ≠ Draft in the database per quarter |
| Average idea evaluation turnaround time     | Untracked      | ≤ 5 business days by Q4 2026    | Avg. time between `created_at` and first status change to Accepted/Rejected |
| Employee portal usability satisfaction score| N/A            | ≥ 4.0 / 5.0 within 60 days of Phase 1 launch | In-app post-submission survey (5-point Likert scale)   |
| Idea submission completion rate             | N/A (new flow) | ≥ 80% of started submissions are completed by Q3 2026 | (Completed submissions / Sessions reaching submission form) × 100 |
| Admin evaluation backlog (open > 5 days)    | Untracked      | < 10% of all open ideas by Q4 2026 | Count of ideas in Submitted/Under Review status > 5 business days / total open ideas |

### Key Performance Indicators (KPIs)
- Monthly Active Submitters (unique users submitting ≥ 1 idea per month)
- Ideas Accepted Rate (Accepted / Total Decided × 100)
- Mean Time to First Evaluation Action (Submitted → Under Review)

---

## 7. Scope

### 7.1 In Scope (Phase 1 — Core Portal)
- User registration and login with email/password authentication
- Role-based access control (Submitter and Admin/Evaluator roles)
- Idea submission form with title, description, category, impact, and file attachment(s)
- Idea status lifecycle: Submitted → Under Review → Accepted / Rejected
- Evaluator/Admin dashboard with idea list, filters, and status management
- Submitter "My Ideas" view with status and evaluator comments
- Admin user management (create, update, deactivate accounts; assign roles)
- Admin metrics dashboard (submission counts by status, average evaluation time)
- Email notification to submitter on status change

### 7.2 Out of Scope (deferred to later phases)
- Dynamic category-based submission forms — deferred to Phase 2 (Smart Submission Forms)
- Multiple file attachment preview in-browser — deferred to Phase 3 (Multi-Media Support)
- Draft save and edit before submission — deferred to Phase 4 (Draft Management)
- Multi-stage (4-stage) evaluation pipeline — deferred to Phase 5 (Multi-Stage Review)
- Anonymous / blind evaluation mode — deferred to Phase 6 (Blind Review)
- 1–5 dimensional scoring rubric for evaluations — deferred to Phase 7 (Scoring System)
- Mobile native application (iOS/Android)
- Single Sign-On (SSO) / OAuth integration (e.g., Google, Microsoft)

### 7.3 Assumptions
- All users have a valid EPAM email address for registration.
- The deployment environment provides SMTP relay for transactional email.
- SQLite is sufficient for Phase 1 data volumes (up to 1,000 submissions); migration to PostgreSQL will be evaluated before Phase 4.
- The product team will supply final UI copy and branding assets before frontend development begins.

### 7.4 Dependencies & Constraints
- Backend (FastAPI + SQLite) must be production-ready before frontend integration testing begins.
- shadcn/ui component library must be compatible with React 18 and Vite build toolchain.
- Phase 2–7 features must not require breaking changes to the Phase 1 data schema where avoidable.
- Phase 1 delivery is time-boxed to Q3 2026.

---

## Appendix

### Glossary
| Term             | Definition                                                                                  |
|------------------|---------------------------------------------------------------------------------------------|
| Idea Submission  | A structured record created by a Submitter containing an idea title, description, category, impact, and optional attachments. |
| Evaluator        | A user with permissions to review, comment on, and change the status of submitted ideas.    |
| Status Lifecycle | The ordered set of states an idea moves through: Submitted → Under Review → Accepted / Rejected. |
| Phase            | A time-boxed delivery increment of the InnovatEPAM Portal roadmap, each adding a distinct capability layer. |
| INVEST           | A set of principles for well-formed user stories: Independent, Negotiable, Valuable, Estimable, Small, Testable. |

### References
- `specs/templates/prd-template.md` — PRD template used as the basis for this document
- `agents.md` — Project conventions for AI assistants and contributors
- Phase requirements files: `phase-01-core/requirements.md` through `phase-07-scoring/requirements.md`

### Revision History
| Version | Date       | Author                    | Changes       |
|---------|------------|---------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team  | Initial draft |

# Feature Specification: Phase 1 Core Portal — InnovatEPAM Portal

**Feature Branch**: `001-phase-1-core-portal`
**Created**: 2026-05-15
**Status**: Draft
**Input**: User description: "Phase 1 Core Portal of the InnovatEPAM Portal — a web-based employee innovation management platform for EPAM."

## Clarifications

### Session 2026-05-15

- Q: What are the valid values for an idea's category field? → A: Fixed predefined list for Phase 1, config-driven in a later phase. Predefined values: Process Improvement, Cost Reduction, Customer Experience, Technology & Innovation, People & Culture, Other.
- Q: How many files can a Submitter attach to a single idea? → A: Single file per idea; file ≤ 10 MB. Multiple attachments are a Phase 3 feature.
- Q: Do the Evaluator and Admin personas have any action-level differences in Phase 1? → A: Same DB role (`admin`), identical access — any admin user can evaluate ideas AND manage users and view metrics; the Evaluator/Admin persona distinction is for documentation purposes only.
- Q: What happens when two admin users attempt to claim the same idea simultaneously? → A: First request wins and transitions the idea to `under_review`; the second request returns 409 Conflict with a message indicating the idea is already under review.
- Q: What is the default page size for paginated idea lists? → A: Default 20 items per page; client may request up to a maximum of 100 per request.

### Session 2026-05-15 (planning gaps)

- Q: How should the portal protect against brute-force login attempts? → A: Temporary account lockout — 5 failed login attempts per email within any 15-minute window triggers a 15-minute lockout; subsequent attempts during the lockout period return 429 Too Many Requests with a message indicating when the lockout expires.
- Q: Can a Submitter withdraw or cancel their own idea after submission? → A: No — submitted ideas can only be actioned by Evaluators; Submitter-initiated withdrawal is explicitly out of scope for Phase 1.
- Q: What should the email notification to a Submitter contain when their idea's status changes? → A: Idea title, new status, and — when the transition is to a terminal status (accepted or rejected) — the Evaluation Comment.
- Q: When multiple filters are applied on the Evaluator idea list, are they combined with AND or OR logic? → A: AND — all active filters must match simultaneously; a result must satisfy every applied filter to appear in the list.
- Q: Can a logged-in user change their own password after registration? → A: No — self-service password change and email-based password reset are both deferred to a later phase; not in scope for Phase 1.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Authentication & Identity (Priority: P1)

Any EPAM employee can create an account with their email and password, log in to receive a
session that lasts their working day, and log out to end it. After logging in they land on a
dashboard tailored to their role. Any attempt to reach a page or API route outside their
permitted role is blocked and redirected.

**Why this priority**: Without authentication there are no identifiable users, no role
enforcement, and no other feature can function. It is the unconditional blocker for every
other user journey.

**Independent Test**: Register a new account → log in → confirm the role-appropriate dashboard
appears → attempt to access a route for a different role → confirm access is denied → log out
→ confirm the session is ended and protected routes are inaccessible.

**Acceptance Scenarios**:

1. **Given** a visitor on the registration page, **When** they submit a valid email and
   password (≥ 8 chars), **Then** an account is created with the default Submitter role and
   they are redirected to the Submitter dashboard.
2. **Given** a visitor attempts to register with an email that is already in use, **When** they
   submit the form, **Then** an error is shown and no duplicate account is created.
3. **Given** a registered user on the login page, **When** they submit correct credentials,
   **Then** they receive a valid session (JWT access token, 8 h; refresh token, 7 d) and land
   on their role-appropriate dashboard.
4. **Given** a logged-in user, **When** they log out, **Then** the refresh token is revoked and
   all protected routes redirect to the login page.
5. **Given** a logged-in Submitter, **When** they request an Evaluator-only or Admin-only route,
   **Then** the server returns 403 and the UI redirects to their own dashboard.
6. **Given** a deactivated user with an existing session, **When** they make any API request,
   **Then** the server returns 401 and the UI redirects to the login page.
7. **Given** a user submits 5 incorrect passwords for the same email within 15 minutes,
   **When** the 5th failed attempt is processed, **Then** the account is locked for 15 minutes
   and subsequent login attempts return 429 with a message stating when the lockout expires.

---

### User Story 2 — Idea Submission (Priority: P2)

A logged-in Submitter fills a structured form describing their innovation idea and optionally
optionally attaches a single supporting file. On submit the idea is persisted and appears in their "My
Ideas" list. They can open any submitted idea to read its current status and, once evaluated,
see the written feedback from the Evaluator.

**Why this priority**: Idea submission is the central value-creating action of the platform.
Without it there is nothing for Evaluators to act on and no data for Admin metrics.

**Independent Test**: Log in as Submitter → submit a complete idea with 1 attachment → confirm
the idea appears in "My Ideas" with status *submitted* → open the idea detail → confirm all
fields and the attachment are visible → log in as Evaluator and record a decision → log back
in as Submitter → confirm the decision and Evaluation Comment are visible in the idea detail.

**Acceptance Scenarios**:

1. **Given** a logged-in Submitter on the submission form, **When** they provide all required
   fields (title, description, category, expected impact) and submit, **Then** an idea record is
   created with status `submitted` and they are redirected to their "My Ideas" list.
2. **Given** a Submitter attaching a file, **When** the file is PDF/DOCX/PNG/JPG/XLSX and
   ≤ 10 MB, **Then** the file is stored and linked to the idea.
3. **Given** a Submitter attaching a file, **When** the file exceeds 10 MB or has a disallowed
   MIME type (validated server-side via magic bytes), **Then** the file is rejected with a
   clear error message and the idea is not saved.
4. **Given** a Submitter on their "My Ideas" list, **When** the page loads, **Then** only their
   own ideas are shown, paginated, with visible status badges.
5. **Given** a Submitter opening an idea that has been decided, **When** the detail page loads,
   **Then** the final status and the Evaluator's written comment are displayed in read-only form.

---

### User Story 3 — Evaluation Workflow (Priority: P3)

A logged-in Evaluator or Admin views all submitted ideas in a filterable, paginated list, opens
the full detail of any idea (including attachments), marks it as under review to signal active
assessment, and then records a final decision — accepted or rejected — with a mandatory written
rationale. The Submitter is notified by email on every status change.

**Why this priority**: The Evaluation Workflow is the mechanism by which the PRD's turnaround
and backlog metrics are achieved. Without it submitted ideas accumulate with no resolution.

**Independent Test**: Log in as Evaluator → confirm all ideas are visible in the dashboard →
filter/sort the list → open an idea → mark it under_review → confirm status changes → attempt
to record a decision without a comment (expect rejection) → record accepted with a valid comment
→ confirm terminal status is set → confirm the Submitter's detail view shows the decision.

**Acceptance Scenarios**:

1. **Given** a logged-in Evaluator, **When** the Evaluator dashboard loads, **Then** all ideas
   from all Submitters are shown, paginated, with filter controls (at minimum: by status,
   by category).
2. **Given** an Evaluator opening an idea detail, **When** the page loads, **Then** all
   submission fields, attachment links, and current status are visible.
3. **Given** an Evaluator on an idea in `submitted` status, **When** they click "Mark Under
   Review", **Then** the status transitions to `under_review` and `status_changed_at` is
   recorded.
3a. **Given** two Evaluators attempt to claim the same `submitted` idea simultaneously,
   **When** both requests are processed, **Then** the first request succeeds (status becomes
   `under_review`) and the second returns 409 Conflict with a descriptive message.
4. **Given** an Evaluator on an idea in `under_review` status, **When** they submit a decision
   (`accepted` or `rejected`) with a non-empty comment (≤ 2 000 chars), **Then** the status
   transitions to the terminal state and the decision is persisted.
5. **Given** an Evaluator submitting a decision with an empty or missing comment, **When** the
   request is processed, **Then** the server returns 422 and the status does not change.
6. **Given** any request to transition an idea via an invalid path (e.g., `submitted` →
   `accepted`), **When** the request is processed, **Then** the server returns 422.
7. **Given** an idea that reaches a terminal status, **When** any further status-change request
   is received, **Then** the server returns 422.
8. **Given** a status change occurs, **When** the transition is persisted, **Then** an email
   notification is dispatched to the Submitter.

---

### User Story 4 — User & Admin Management (Priority: P4)

A logged-in Admin can search for and view all registered users, promote or demote any user's
role, and deactivate any user account. The Admin's dashboard also surfaces an operational
summary: total ideas submitted and average evaluation turnaround time in business days.

**Why this priority**: Role management and deactivation are required for operational security
and programme governance. The metrics summary gives the Admin real-time visibility into
pipeline health.

**Independent Test**: Log in as Admin → open User Management → search for a specific user by
email → change their role → log in as that user and confirm new role takes effect immediately →
deactivate that user as Admin → attempt login as deactivated user and confirm rejection → return
to Admin dashboard and verify submission count and turnaround figures update.

**Acceptance Scenarios**:

1. **Given** a logged-in Admin on the User Management page, **When** they search by email or
   name, **Then** matching user records are returned with role and status visible.
2. **Given** an Admin changing a user's role, **When** the change is saved, **Then** the user's
   `role` is updated in the database and takes effect on their very next API request — no
   re-login required.
3. **Given** an Admin deactivating a user, **When** the action is confirmed, **Then**
   `is_active` is set to false and any subsequent request from that user returns 401.
4. **Given** a logged-in Admin on the Admin dashboard, **When** the page loads, **Then** the
   total number of idea submissions and the average evaluation turnaround time (in business
   days, Mon–Fri) are displayed.

---

### User Story 5 — Overdue Idea Surfacing (Priority: P5)

Ideas that have remained in an open status (`submitted` or `under_review`) for more than 5
business days without reaching a terminal decision are automatically flagged as overdue. This
flag appears in the Evaluator dashboard so stale ideas can be identified and prioritised.

**Why this priority**: Overdue surfacing directly enforces the PRD backlog metric (< 10% of
open ideas older than 5 business days). It requires no new user action — only computed state
derived from existing data.

**Independent Test**: Create an idea and simulate 6 business days passing → load the Evaluator
dashboard → confirm the idea is visually flagged as overdue → verify a terminal-status idea of
the same age is not flagged → verify an idea that is exactly 5 business days old is not yet
flagged.

**Acceptance Scenarios**:

1. **Given** an idea in `submitted` or `under_review` status, **When** more than 5 business
   days (Mon–Fri, excluding weekends) have elapsed since the relevant reference timestamp,
   **Then** the idea is returned with `is_overdue: true` in list API responses.
2. **Given** an idea that has reached a terminal status (`accepted` or `rejected`),
   **When** any amount of time has elapsed, **Then** `is_overdue` is always `false`.
3. **Given** the Evaluator dashboard, **When** overdue ideas are present, **Then** they are
   visually distinguished (e.g., a warning badge or highlighted row) from non-overdue ideas.
4. **Given** an idea that is exactly 5 business days old, **When** the list is fetched,
   **Then** `is_overdue` is `false` (the threshold is > 5, not ≥ 5).

---

### Edge Cases

- User registers with an email already in use → 409 conflict, clear error message, no duplicate.
- User submits 5 incorrect passwords within 15 minutes → account locked for 15 minutes;
  login returns 429 with lockout-expiry time; successful login after lockout resets the counter.
- File uploaded with an allowed extension but wrong MIME type (e.g., `.pdf` file that is
  actually executable) → rejected server-side via magic-byte validation, not by extension.
- Evaluator requests `submitted` → `accepted` directly (skipping `under_review`) → 422.
- Submitter attempts to delete, edit, or withdraw their submitted idea → 403; no such action
  is available to Submitters in Phase 1.
- Two Evaluators attempt to claim the same idea simultaneously → first request wins
  (idea moves to `under_review`); second request returns 409 Conflict.
- Evaluator requests any transition on a terminal-status idea → 422.
- Evaluator submits a decision with an empty comment string → 422.
- Deactivated user makes a request mid-session → 401 on their very next API call.
- Admin changes a user's role while the user is actively using the portal → new role applies on
  the user's next request; no re-login or session disruption required.
- Idea reaches exactly 5 business days open → not overdue; 5 business days + 1 day → overdue.
- Idea created on a Friday: Saturday and Sunday do not count toward the 5-business-day clock.
- User's refresh token is revoked after logout; subsequent refresh attempts return 401.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow visitors to register with a unique email address and a
  password of at least 8 characters; the default role assigned on registration is Submitter.
- **FR-002**: The system MUST allow registered, active users to log in with correct credentials
  and receive a JWT access token (8-hour expiry) and a refresh token (7-day expiry, rotated on
  every use).
- **FR-003**: The system MUST allow authenticated users to log out, which revokes the current
  refresh token.
- **FR-004**: After login, the system MUST route each user to a dashboard appropriate for their
  role: Submitters land on the Submitter dashboard; users with the `admin` role land on the
  Evaluator view (idea list). Users with the `admin` role can navigate freely between the
  Evaluator view (idea list and detail), User Management, and Admin Metrics — all three are
  accessible with a single `admin` role; there is no separate Evaluator role in Phase 1.
- **FR-005**: The system MUST block access to any API route or UI page that is outside the
  authenticated user's role, returning 403 for API calls and redirecting for UI navigation.
- **FR-006**: Authenticated Submitters MUST be able to create an idea submission containing:
  title (required), description (required), category (required, selected from the predefined
  list: Process Improvement, Cost Reduction, Customer Experience, Technology & Innovation,
  People & Culture, Other), and expected business impact (required). The category list is
  fixed for Phase 1 and is not editable at runtime.
- **FR-007**: Submitters MAY attach one file to an idea submission; the file MUST be
  PDF, DOCX, PNG, JPG, or XLSX; the file's size MUST NOT exceed 10 MB; MIME type MUST be
  validated server-side via magic bytes, not by file extension or client-supplied Content-Type.
  Multiple attachments per idea are deferred to Phase 3.
- **FR-008**: Submitters MUST be able to view a paginated list of their own idea submissions,
  each showing current status. The default page size is 20; clients may request up to 100
  items per page. Results are ordered by creation date descending. Submitters have read-only
  access to their submitted ideas — no edit, delete, or withdrawal action is available in
  Phase 1.
- **FR-009**: Submitters MUST be able to open the detail view of any of their own ideas, seeing
  all fields, current status, attachment name, and — once a decision exists — the Evaluator's
  written comment.
- **FR-010**: Evaluators and Admins MUST be able to view a paginated list of all ideas from all
  Submitters, with filters for at least status and category. Multiple active filters are
  combined with AND logic — a result must satisfy every applied filter simultaneously. The
  default page size is 20; clients may request up to 100 items per page. Results are ordered
  by creation date descending by default.
- **FR-011**: Evaluators and Admins MUST be able to open the full detail of any idea, including
  a link to download any attached file.
- **FR-012**: Evaluators and Admins MUST be able to transition an idea from `submitted` to
  `under_review`. If two users attempt this transition concurrently, the first request MUST
  succeed and the second MUST return 409 Conflict with a message indicating the idea is already
  under review.
- **FR-013**: Evaluators and Admins MUST be able to record a final decision (`accepted` or
  `rejected`) on an idea in `under_review` status, supplying a mandatory non-empty comment of
  up to 2 000 characters.
- **FR-014**: The system MUST enforce the status lifecycle:
  `submitted` → `under_review` → `accepted` (terminal) or `rejected` (terminal).
  All other transitions MUST be rejected with HTTP 422.
- **FR-015**: When any idea's status changes, the system MUST send an email notification to the
  idea's Submitter containing: the idea title, the new status, and — when the new status is
  a terminal decision (`accepted` or `rejected`) — the Evaluation Comment written by the
  Evaluator. The email for a `submitted` → `under_review` transition MUST NOT include a
  comment (none exists at that point).
- **FR-016**: Admins MUST be able to search for users by email or name and view their role and
  active status.
- **FR-017**: Admins MUST be able to change any user's role; the change MUST take effect on the
  user's next API request without requiring re-login.
- **FR-018**: Admins MUST be able to deactivate any user account; the deactivated user MUST be
  rejected (401) on their next API request.
- **FR-019**: The Admin dashboard MUST display the total number of idea submissions and the
  average evaluation turnaround time in business days (Mon–Fri only).
- **FR-020**: Ideas in an open status (`submitted` or `under_review`) for more than 5 business
  days MUST be returned with `is_overdue: true` in list API responses; terminal-status ideas
  MUST always return `is_overdue: false`.
- **FR-021**: The Evaluator dashboard MUST visually distinguish overdue ideas from non-overdue
  ideas.
- **FR-022**: The system MUST track failed login attempts per email address. After 5 consecutive
  failed attempts within any 15-minute window, the system MUST reject further login attempts
  for that email with HTTP 429 and a message indicating when the lockout expires (15 minutes
  from the first failed attempt in the triggering window). A successful login resets the
  failed-attempt counter for that email.

### Key Entities

- **User**: Unique identifier, email (unique), hashed password, role (`submitter` | `admin`),
  active flag, registration timestamp. The `admin` role grants identical access to all
  admin-level features: idea evaluation, user management, and admin metrics. The Evaluator
  and Admin personas described in the PRD are both served by the single `admin` role in
  Phase 1; no finer-grained role distinction is enforced.
- **Idea**: Unique identifier, reference to submitting User, title, description, category
  (one value from the fixed predefined list: Process Improvement, Cost Reduction, Customer
  Experience, Technology & Innovation, People & Culture, Other), expected business impact,
  status, creation timestamp, timestamp of last status change.
- **Attachment**: Unique identifier, reference to Idea, display filename (sanitised), validated
  MIME type, file size in bytes, relative storage path, upload timestamp.
- **Evaluation**: Unique identifier, reference to Idea (one evaluation per idea), reference to
  evaluating User, decision (`accepted` | `rejected`), written comment, evaluation timestamp.
- **Notification**: Unique identifier, reference to recipient User, notification type
  (`status_changed`), payload (idea title, new status, Evaluation Comment when status is
  terminal), read flag, creation timestamp. One notification record is created per status
  transition; the payload is stored as structured data to support both email dispatch and
  future in-app display.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Any EPAM employee can register, submit their first idea, and receive confirmation
  within 5 minutes of opening the portal for the first time.
- **SC-002**: Evaluators can open, review, and record a decision on any submitted idea entirely
  within the portal — no external tools or file transfers required.
- **SC-003**: A Submitter sees their idea's updated status and Evaluation Comment within a
  short time of the Evaluator recording a decision (best-effort target: email dispatched as a
  background task within the same request cycle; actual delivery time depends on SMTP relay).
- **SC-004**: The portal reaches 200+ trackable idea submissions per quarter within 90 days of
  Phase 1 launch.
- **SC-005**: Average idea evaluation turnaround time falls to ≤ 5 business days by end of
  Q4 2026.
- **SC-006**: Employee satisfaction with portal usability scores ≥ 4.0 / 5.0 in a post-launch
  survey conducted within 60 days of Phase 1 release.
- **SC-007**: The proportion of open ideas older than 5 business days remains below 10% of the
  total open-idea backlog.
- **SC-008**: The portal sustains up to 500 registered users and 1 000 idea submissions without
  measurable degradation in response time or error rate.

---

## Assumptions

- Users access the portal via a modern desktop web browser (Chrome, Firefox, Edge, or Safari —
  current or one prior major version); mobile-optimised layout is a nice-to-have, not a
  requirement.
- EPAM operates an SMTP relay that the application can use for outbound email; no push
  notifications or real-time WebSocket delivery are required for Phase 1.
- File attachments are optional; a complete idea submission with no attachment is always valid.
  A Submitter may attach at most one file per idea. Multiple attachments are a Phase 3 feature.
- Password strength is enforced at a minimum of 8 characters; additional complexity rules
  (uppercase, symbols) are implementation-level decisions not specified here.
- All users share a single tenant; multi-tenancy is out of scope.
- Registration is open to any user who can access the portal URL; no invite or domain
  restriction is required for Phase 1.
- SSO, OAuth, and third-party identity providers are explicitly deferred to a post-Phase 1
  release.
- The `admin` database role covers both Evaluator and Admin personas in Phase 1 with identical
  access to all admin-level features (idea evaluation, user management, admin metrics). Any
  user with the `admin` role can perform all of these actions. Finer-grained role separation
  (e.g., a separate `evaluator` role restricted from user management) is deferred to a later
  phase.
- Email delivery failures are logged but do not roll back the status transition that triggered
  the notification.
- The business-day clock for overdue calculation uses the server's UTC clock; no timezone
  localisation per user is required for Phase 1.
- The idea category list (Process Improvement, Cost Reduction, Customer Experience,
  Technology & Innovation, People & Culture, Other) is fixed for Phase 1; runtime editing
  by Admins and configurable category management are deferred to a later phase.
- All paginated list endpoints default to 20 items per page; the maximum page size a client
  may request is 100. Cursor-based pagination is deferred to a later phase; offset-based
  pagination is sufficient for Phase 1 data volumes.
- Submitters cannot edit, delete, or withdraw their own ideas after submission in Phase 1;
  all status transitions are exclusively initiated by Evaluators and Admins. Submitter-initiated
  withdrawal is deferred to a later phase.
- Self-service password change and email-based password reset (forgot password) are both out of
  scope for Phase 1. If a user loses access to their account, an Admin can deactivate and
  re-create it. Password reset flow is deferred to a later phase.

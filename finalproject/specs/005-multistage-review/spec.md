# Feature Specification: Multi-Stage Review Pipeline

**Feature Branch**: `005-multistage-review`  
**Created**: 2026-05-15  
**Status**: Draft  
**Input**: Phase 5 — 4-stage evaluation pipeline replacing the current single-step accepted/rejected decision

## Clarifications

### Session 2026-05-15

- Q: Is `low_impact` at stage 3 a proceed or reject outcome, and does it contradict FR-007? → A: `low_impact` is a **proceed** outcome — the idea advances to Final Review with a visible “Low Impact” badge. FR-007 updated to apply only to explicitly negative keywords (`reject_early`, `reject`). `low_impact` is not a rejection.
- Q: When does a `submitted` idea's status change to `screening`? → A: Only when the `/advance` POST is submitted with an outcome. The idea stays in `submitted` status while the evaluator reads it; the status changes to `technical_review` atomically on the first successful stage-1 advance call. There is no intermediate `screening` status — `screening` is a stage name only, not a status value.
- Q: Can the same evaluator submit multiple stage reviews at the same stage for the same idea? → A: No. Each evaluator may record exactly one review per stage per idea. A second attempt by the same reviewer on the same stage returns 409.
- Q: What does the submitter see for an idea in `needs_revision` state? → A: A read-only informational message showing the reviewer’s comment and the stage at which revision was requested. No edit-and-resubmit action is available (re-entry flow is out of scope for this phase).
- Q: Are `needs_revision` ideas visible in the evaluator dashboard queue? → A: Yes, they remain visible with a “Needs Revision” badge, but the stage-advance panel is disabled — the evaluator cannot progress the idea until the submitter re-submits (deferred to a future phase).

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Evaluator advances an idea through the pipeline (Priority: P1)

Marcus (evaluator) opens an idea that has just been submitted and performs the Initial Screening step: he reads the title and description, decides the idea meets minimum quality criteria, and marks it as "pass". The portal moves the idea to the Technical Review stage. Marcus (or another evaluator) later opens it again, assesses feasibility, and records a "feasible" outcome. The idea progresses to Business Impact Assessment and then to Final Selection, where an admin formally accepts it.

**Why this priority**: This is the entire purpose of the feature. Without the ability to move an idea through the 4 stages in sequence, nothing else in this feature has value.

**Independent Test**: Open a freshly submitted idea, advance it through all 4 stages using the stage-advance panel, and confirm the idea ends up in "approved" status with 4 stage_review records.

**Acceptance Scenarios**:

1. **Given** an idea in `submitted` status, **When** an evaluator submits a stage-1 `/advance` POST with outcome "pass", **Then** the idea status changes atomically from `submitted` to `technical_review` (skipping `screening` as a transient state) and a stage_review row is recorded with the reviewer, outcome, comment, and timestamp. The idea status remains `submitted` until this POST completes successfully.
2. **Given** an idea in `technical_review` status, **When** an evaluator submits a stage-2 review with outcome "feasible", **Then** the idea advances to `business_review`.
3. **Given** an idea in `business_review` status, **When** an evaluator submits a stage-3 review with outcome `high_impact`, **Then** the idea advances to `final_review`.
4. **Given** an idea in `business_review` status, **When** an evaluator submits a stage-3 review with outcome `low_impact`, **Then** the idea advances to `final_review` and a “Low Impact” badge is attached to the idea, visible to the stage-4 reviewer.
5. **Given** an idea in `final_review` status, **When** an admin submits a stage-4 review with outcome `accepted`, **Then** the idea status becomes `approved`.
6. **Given** an evaluator who has already recorded a stage-2 review on idea #42, **When** the same evaluator submits another stage-2 review on idea #42, **Then** the system returns a conflict error and the existing review is unchanged.
7. **Given** an idea in `technical_review` status, **When** an evaluator tries to submit a stage-3 review (skipping stage 2), **Then** the system rejects the request with a validation error (HTTP 422) and the idea status does not change.

---

### User Story 2 — Evaluator rejects or returns an idea at any stage (Priority: P2)

Marcus can end the pipeline early at any stage by recording a rejection outcome. At stage 2 he can also return the idea to the submitter with revision notes, which transitions the idea to a "needs revision" state.

**Why this priority**: Early rejection and revision loops are core to making the pipeline useful — evaluators need a way to exit the funnel without advancing to the end.

**Independent Test**: Submit a stage-2 review with outcome "reject" on an idea in `technical_review` status. Confirm the idea moves to `rejected` and no further stage advances are accepted.

**Acceptance Scenarios**:

1. **Given** an idea in `submitted` status, **When** an evaluator records outcome `reject_early` via a stage-1 `/advance` POST, **Then** the idea status changes to `rejected` and the pipeline is closed. (Note: the idea never enters a `screening` intermediate status — it transitions directly from `submitted` to `rejected`.)
2. **Given** an idea in `technical_review` status, **When** an evaluator records outcome "needs_revision", **Then** the idea status changes to `needs_revision` and the submitter can see the reviewer comment on their idea detail page.
3. **Given** an idea in `needs_revision` status, **When** an evaluator calls advance, **Then** the request is rejected — the idea must be re-submitted by the submitter to re-enter the pipeline.
4. **Given** an idea in `rejected` or `approved` status, **When** any user calls advance, **Then** the system rejects the request — terminal states cannot be advanced.

---

### User Story 3 — Submitter tracks their idea's pipeline progress (Priority: P2)

Asel (submitter) visits her idea detail page after submitting. She sees a read-only 4-step progress indicator showing which stages have been completed, which is active, and which are pending. When her idea is returned for revision she sees the reviewer's notes.

**Why this priority**: Transparency for submitters is the second-most important user outcome — without it, the pipeline is a black box to the people whose ideas are being reviewed.

**Independent Test**: Submit an idea, advance it to stage 2, then open the idea detail as the submitter. Verify the progress indicator shows stage 1 complete, stage 2 active, stages 3–4 pending.

**Acceptance Scenarios**:

1. **Given** an idea that has passed Initial Screening, **When** the submitter opens the idea detail, **Then** a 4-step progress bar shows stage 1 as completed (filled), stage 2 as active, and stages 3–4 as pending (hollow).
2. **Given** an idea returned with "needs_revision", **When** the submitter opens the idea detail, **Then** they see a read-only informational message showing the reviewer’s comment and the stage at which revision was requested. No edit-or-resubmit action is shown; the submitter is informed that the idea is awaiting a future re-submission capability.
3. **Given** an idea in `approved` status, **When** the submitter opens the idea, **Then** all 4 steps are shown as completed and an "Approved for implementation" label is visible.

---

### User Story 4 — Evaluator filters the dashboard by pipeline stage (Priority: P3)

Marcus opens the Evaluator Dashboard and wants to see only ideas currently at the Business Impact Assessment stage. He uses the stage filter to narrow the list. The stage progress column replaces the old status column and shows a 4-dot indicator per row.

**Why this priority**: Filtering is a productivity feature that becomes valuable once ideas are flowing through the pipeline; it is not needed to demonstrate the core workflow.

**Independent Test**: Seed three ideas at different stages. Apply the "Business Review" filter. Confirm only ideas at that stage are returned.

**Acceptance Scenarios**:

1. **Given** ideas at various stages, **When** the evaluator selects "Technical Review" from the stage filter, **Then** only ideas with status `technical_review` are shown.
2. **Given** an evaluator dashboard row, **When** the idea is at stage 3 of 4, **Then** the stage indicator shows 2 filled dots, 1 active dot, and 1 hollow dot.
3. **Given** an idea still in the old `submitted`/`under_review`/`accepted`/`rejected` flow, **When** it appears in the dashboard, **Then** it shows its existing status text (no dot indicator), ensuring backward compatibility.
4. **Given** an idea in `needs_revision` status, **When** it appears in the evaluator dashboard, **Then** it shows a “Needs Revision” badge and the stage-advance panel on its detail page is disabled with an explanatory message — the evaluator cannot progress it until the submitter re-submits.

---

### Edge Cases

- What happens when two **different** evaluators submit a stage review for the same idea at the same stage simultaneously? The first write wins; both reviews are stored, but stage advancement is triggered only once (idempotent advance check — the status transition is guarded by checking the current status before writing).
- What happens when the **same** evaluator submits a second stage review for the same stage on the same idea? The system returns 409 Conflict; only one review per evaluator per stage per idea is allowed.
- What happens when an idea has no stage reviews yet? The dashboard shows it as `submitted` (unchanged) and the submitter progress bar shows all 4 dots hollow.
- How does the system handle an idea whose status is one of the legacy values (`under_review`, `accepted`, `rejected`) being passed to the new advance endpoint? These statuses are not in `STATUS_TO_STAGE`, so the endpoint returns HTTP 422 — these terminal or legacy-flow ideas are not eligible for pipeline advancement. Note: `submitted` is the valid pipeline entry point (maps to stage 1) and is NOT a legacy value in this context.
- What if the comment field is left blank? Comments are optional for all non-rejection, non-revision outcomes. A comment is **required** for `needs_revision` (stage 2) and for any rejection outcome (`reject_early` at stage 1, `reject` at stages 2–4), so the submitter receives meaningful feedback on why their idea was returned or closed. A missing comment on these outcomes MUST return HTTP 422.
- What does the evaluator see when opening an idea in `needs_revision` status? The stage-advance panel is rendered in a disabled state with an explanatory note: “This idea is awaiting submitter action before it can be advanced.”
- What does the stage-3 `low_impact` badge look like to the Final Selection reviewer? It appears as an amber “Low Impact” tag on the idea header and in the stage history timeline, giving the stage-4 reviewer full context before making the final decision.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST maintain a fixed 4-stage pipeline: Initial Screening → Technical Review → Business Impact Assessment → Final Selection.
- **FR-002**: An idea MUST advance through stages in order; skipping a stage MUST be rejected with a validation error (HTTP 422). (Reserve HTTP 409 Conflict exclusively for duplicate-review attempts per FR-016.)
- **FR-003**: Any authenticated evaluator or admin MUST be able to record a stage review for stages 1–3.
- **FR-004**: Only admins MUST be able to record the stage-4 Final Selection review.
- **FR-005**: Each stage review MUST record: reviewer identity, stage, outcome, optional comment, and timestamp.
- **FR-006**: An outcome of "needs_revision" at stage 2 MUST transition the idea to a "needs_revision" state that prevents further pipeline advancement until the submitter re-submits.
- **FR-007**: Explicitly negative outcomes — `reject_early` (stage 1) and `reject` (stages 2–4) — MUST transition the idea to `rejected` and close the pipeline. The stage-3 outcome `low_impact` is NOT a rejection; it is a proceed outcome that advances the idea to Final Review with a visible “Low Impact” badge.
- **FR-008**: A final-selection outcome of "accepted" MUST transition the idea to `approved`.
- **FR-009**: The evaluator dashboard MUST display a per-row stage progress indicator (4 dots: filled = complete, active = current, hollow = pending).
- **FR-010**: The evaluator dashboard MUST support filtering by current pipeline stage.
- **FR-011**: The evaluator idea detail view MUST show a stage-aware review panel displaying the current stage name, its valid outcome choices, a comment field, and a read-only history of all prior stage reviews.
- **FR-012**: The submitter idea detail view MUST show a read-only 4-step progress indicator reflecting the idea's current stage.
- **FR-013**: Legacy ideas (those with status `submitted`, `under_review`, `accepted`, `rejected`) MUST continue to display and function using the existing evaluation flow without modification.
- **FR-014**: All pipeline stage data MUST be seeded via an Alembic migration; no manual DB setup should be required.
- **FR-015**: The stage progress bar MUST be implemented as a reusable component usable in both the evaluator and submitter views.
- **FR-016**: Each evaluator MUST be limited to one stage review per stage per idea. A second submission by the same reviewer at the same stage MUST be rejected with a conflict response.
- **FR-017**: An idea’s status MUST only change from `submitted` to the next stage status at the moment the `/advance` POST is successfully committed — there is no intermediate “in progress” status while an evaluator is composing their review.
- **FR-018**: Ideas in `needs_revision` status MUST remain visible in the evaluator dashboard with a “Needs Revision” badge, but the stage-advance panel on the idea detail page MUST be rendered in a disabled state with an explanatory message.

### Key Entities

- **PipelineStage**: Represents one evaluation stage. Attributes: id, name, display_order, description, valid_outcomes (ordered list of allowed outcome strings for this stage). Stage 3 valid outcomes: `high_impact`, `low_impact` (proceed), `reject`. The `low_impact` outcome is distinguished from negative outcomes by a boolean `is_rejection` flag per outcome, not by outcome name alone.
- **StageReview**: A single reviewer's assessment at one stage of one idea. Attributes: id, idea_id, stage_id, reviewer_id, outcome, comment (optional except for "needs_revision"), reviewed_at.
- **Idea** (extended): gains new status values — `technical_review`, `business_review`, `final_review`, `needs_revision`, `approved` — in addition to existing values. (`screening` is a stage name only, not a status value — the idea moves directly from `submitted` to `technical_review` on a successful stage-1 pass.)

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An evaluator can complete a full 4-stage review of a single idea in under 5 minutes of interaction time (4 review submissions, no page errors).
- **SC-002**: All ideas processed through the pipeline have a complete, ordered audit trail — 100% of advanced ideas have one stage_review record per completed stage.
- **SC-003**: The stage filter on the evaluator dashboard returns only ideas at the selected stage with zero false positives in testing.
- **SC-004**: Submitters can identify their idea's current pipeline stage without contacting an evaluator — confirmed by the presence of the read-only progress indicator on every idea detail page for pipeline-enrolled ideas.
- **SC-005**: Attempting to skip a stage or advance a terminal-state idea produces a clear error message visible to the user within 2 seconds, with no unintended state change in the data.
- **SC-006**: Backend test coverage remains at or above 80% after all pipeline changes are applied.
- **SC-007**: All legacy ideas (pre-Phase 5) continue to display and function correctly after the migration is applied — zero regressions on existing evaluation endpoints.

---

## Assumptions

- Ideas enter the 4-stage pipeline when an evaluator explicitly starts the pipeline by performing a stage-1 Initial Screening review. Ideas sitting in `submitted` status are not automatically enrolled. The status changes from `submitted` to the next stage value atomically on the first successful `/advance` call.
- The `screening` label is used only as a conceptual stage name; the idea’s status skips a distinct `screening` value and moves directly from `submitted` to `technical_review` on a successful stage-1 pass. This keeps the status values minimal and unambiguous.
- The 4 pipeline stages are fixed for this phase. No admin UI for adding, removing, or reordering stages is required.
- Stage-specific reviewer assignment (e.g., assigning stage 2 to a specific domain expert) is out of scope; any evaluator may review any stage 1–3.
- Email or in-app notifications triggered by stage transitions are out of scope for this phase.
- The `evaluations` table and existing `/evaluations` endpoints are left unchanged. Legacy-flow ideas continue to use them.
- A "needs_revision" idea requires the submitter to take an explicit action (edit and resubmit) before it can re-enter the pipeline. The re-submission mechanism itself is out of scope for this phase — the state is surfaced to both the submitter (read-only message with reviewer comment) and the evaluator (disabled advance panel), but the re-entry flow is deferred.
- The `StageProgress` component renders dots with text labels; no animation or gamification is required.
- All new DB tables are created via Alembic auto-generated migrations and seeded within the same migration script.
- The existing `ideas.status` column is widened to accept the new stage-status values; no separate `current_stage_id` column is added to keep the status a single source of truth.
- The `low_impact` outcome at stage 3 is stored as a normal stage_review record with outcome `low_impact`; the “Low Impact” badge is derived by querying whether any stage-3 review for the idea has this outcome. No separate column is added to the ideas table.

# Domain Glossary — InnovatEPAM Portal

**Purpose:** Canonical definitions for all project-specific terms used in the InnovatEPAM Portal. AI assistants and contributors must use these definitions consistently when writing user stories, acceptance criteria, API field names, UI copy, database schemas, or any other artefact that references domain language. If a term is not listed here, default to plain English; do not invent a synonym for a term that already exists in this glossary.

**Last updated:** 2026-05-15

---

## Terms

---

### 1. Idea Submission

**Definition:**  
A structured innovation proposal created by a Submitter within the InnovatEPAM Portal. An Idea Submission is a first-class domain record containing: `title` (required), `description` (required), `category` (required), `expected_impact` (required), zero or more `attachments`, a `submitter_id` (FK to the creating user), a unique system-assigned `id`, a `created_at` timestamp, and a `status` field that tracks the submission's position in the Status Lifecycle.

**Context (why it matters):**  
"Idea Submission" is the central domain object around which all other features (evaluation, notifications, metrics) are organised. The term "idea" and "idea submission" are used interchangeably in the codebase; however, the database table is named `ideas` and the Pydantic models are named `IdeaCreateRequest` / `IdeaResponse`. When an engineer says "idea", they mean the persisted `ideas` record. Do not confuse "idea" with a draft or a comment — a submission is a completed, persisted record with status `submitted`.

**Example usage:**  
- "Asel creates an Idea Submission by filling in the submission form and clicking Submit."  
- DB column: `ideas.title`, `ideas.expected_impact`  
- API endpoint: `POST /api/ideas` creates an Idea Submission.

---

### 2. Status Lifecycle

**Definition:**  
The ordered, server-enforced set of states that an Idea Submission moves through from creation to final decision. The valid states and the only permitted transitions are:

```
submitted → under_review → accepted   (terminal)
                        → rejected    (terminal)
```

- `submitted` — default state on creation; the idea has been received but no evaluator has acted on it.
- `under_review` — an Evaluator has claimed the idea for assessment; the submission is actively being evaluated.
- `accepted` — the Evaluator has approved the idea; this is a **terminal state** — no further transitions are permitted.
- `rejected` — the Evaluator has declined the idea; this is a **terminal state** — no further transitions are permitted.

All invalid transitions (e.g., `submitted` → `accepted`, `accepted` → `under_review`) must be rejected by the server with HTTP 422 and a descriptive error message.

**Context (why it matters):**  
The Status Lifecycle is a server-side state machine enforced on every `PATCH /api/admin/ideas/{id}/status` call. It is the foundation of the evaluation workflow, the notification system, and the admin turnaround metrics. Violating the lifecycle (e.g., allowing a direct `submitted` → `accepted` jump) would produce incorrect metrics and bypass the required `under_review` accountability step. Engineers must never apply status transitions without calling the service function that enforces this state machine.

**Example usage:**  
- "The idea's Status Lifecycle began at `submitted` on Monday; Marcus moved it to `under_review` on Tuesday and recorded a decision of `accepted` on Thursday — a turnaround of 2 business days."  
- DB column: `ideas.status` (enum), `ideas.status_changed_at` (timestamp of last transition).

---

### 3. Evaluation Workflow

**Definition:**  
The end-to-end process by which an Evaluator or Admin reviews, assesses, and decides on a submitted idea. The Evaluation Workflow consists of three sequential actions:

1. **Browse** — the Evaluator views the paginated, filterable list of all ideas on the Evaluator Dashboard.
2. **Assess** — the Evaluator opens the full Idea Detail view, reads the submission content and attachments, and marks the idea `under_review` to signal active assessment.
3. **Decide** — the Evaluator selects `accepted` or `rejected`, writes a mandatory Evaluation Comment, and confirms. The system records the decision and triggers a submitter notification.

The Evaluation Workflow is owned by EPIC-003 and is distinct from the Submitter's "My Ideas" tracking view.

**Context (why it matters):**  
The Evaluation Workflow is the primary mechanism by which the PRD's turnaround metric (≤ 5 business days) and backlog metric (< 10% open > 5 days) are achieved. The phrase "evaluation workflow" in a story, AC, or technical note always refers to this 3-step process. Do not use "review" as a synonym for the full workflow — "review" may refer only to the assess step.

**Example usage:**  
- "The Evaluation Workflow requires Marcus to move an idea to `under_review` before he can record a final decision."  
- Epic: EPIC-003 — Evaluation Workflow & Decision Management.

---

### 4. Evaluation Comment

**Definition:**  
A mandatory, free-text written rationale that an Evaluator must supply when recording a final decision (`accepted` or `rejected`). The Evaluation Comment is stored in the `evaluations` table alongside the decision, the evaluator's `user_id`, and an `evaluated_at` timestamp. It is displayed to the Submitter in read-only form in their Idea Detail view once a decision has been recorded. The maximum length is 2,000 characters.

**Context (why it matters):**  
The Evaluation Comment is not optional. It is required server-side when transitioning to `accepted` or `rejected` — a PATCH request without a `comment` field must return 422. This is distinct from the UI validation that also enforces the field. The comment provides the submitter with transparent, documented feedback and creates an organisational audit trail of evaluation decisions. Do not confuse "Evaluation Comment" with general discussion comments or in-app notification messages — those are different domain objects.

**Example usage:**  
- "Marcus writes the Evaluation Comment: 'Strong ROI potential — recommend piloting in Q4.' The system stores this alongside his decision of `accepted`."  
- DB table: `evaluations.comment` (text, not null).  
- API payload: `{ "status": "accepted", "comment": "Strong ROI potential..." }`.

---

### 5. Overdue Idea

**Definition:**  
An Idea Submission that has been in an open status (`submitted` or `under_review`) for more than **5 business days** without reaching a terminal status (`accepted` or `rejected`). The age of an overdue idea is calculated using only Monday–Friday calendar days (weekends excluded). The reference date is:
- `ideas.created_at` for ideas still in `submitted` status (time since submission).
- `ideas.status_changed_at` for ideas in `under_review` status (time since entering review).

An Overdue Idea is flagged with `is_overdue: true` in the `GET /api/admin/ideas` response. Terminal-status ideas are never overdue regardless of age.

**Context (why it matters):**  
The Overdue Idea concept is the operational expression of the PRD backlog metric: "Admin evaluation backlog for open ideas older than 5 business days < 10% by Q4 2026." It enables Lena (Administrator) to identify stalled evaluations at a glance and is the data source for the Admin Metrics Dashboard backlog percentage. The 5-business-day threshold is hardcoded in Phase 1; a configurable SLA threshold is deferred to Phase 5. Any calculation involving idea age must use business days, not calendar days.

**Example usage:**  
- "An idea submitted on Monday 2026-05-11 and still in `submitted` status on Wednesday 2026-05-20 (7 business days later) is an Overdue Idea."  
- API field: `is_overdue: true` on the idea list item.  
- Utility function: `calculate_business_days(start: datetime, end: datetime) -> int` in `app/utils/business_days.py`.

---

### 6. Terminal Status

**Definition:**  
A Status Lifecycle state from which no further transitions are permitted. The two terminal statuses in Phase 1 are `accepted` and `rejected`. Once an idea reaches a terminal status, the evaluation action controls are hidden in the UI and any server-side request to change status returns 422 regardless of the requested target status.

**Context (why it matters):**  
The term "terminal status" is used in acceptance criteria, state machine enforcement code, and test case descriptions to mean "no further transitions allowed — ever". It is a precise technical shorthand. Do not describe `accepted` or `rejected` merely as "final" states (ambiguous) — always use "terminal status" in technical contexts to make the immutability explicit. In contrast, `submitted` and `under_review` are referred to as "open statuses" or "active statuses".

**Example usage:**  
- AC: "Given an idea has reached a terminal status, when a PATCH status request is received, then the server returns 422."  
- "The Evaluation Comment is stored permanently when an idea reaches a terminal status."

---

### 7. Phase

**Definition:**  
A time-boxed delivery increment of the InnovatEPAM Portal roadmap. Each Phase adds a distinct capability layer and is shipped as a complete, independently deployable release. Phase 1 is the Core Portal (target: Q3 2026). Phases 2–7 are planned for Q4 2026 – Q2 2027 and add progressive features without breaking Phase 1 data contracts.

| Phase | Name | Key Capability |
|-------|------|---------------|
| 1 | Core Portal | Registration, submission, evaluation, user management, admin metrics |
| 2 | Smart Submission Forms | Dynamic category-based fields |
| 3 | Multi-Media Support | In-browser file preview |
| 4 | Draft Management | Save and edit before submission |
| 5 | Multi-Stage Review | 4-stage evaluation pipeline |
| 6 | Blind Review | Anonymous evaluation mode |
| 7 | Scoring System | 1–5 dimensional scoring rubric |

**Context (why it matters):**  
"Phase" is used throughout specs, stories, and code comments to scope features that are intentionally deferred. When a story or AC says "deferred to Phase N", it means the feature is explicitly out of scope and must not be built yet — not forgotten. When evaluating whether a code change is in scope, check whether the feature it enables belongs to Phase 1. Phase boundaries also govern which database schema changes are acceptable: Phase 1 schema decisions must not require breaking migrations before Phase 4 (per PRD Section 7.4).

**Example usage:**  
- "In-browser file preview is deferred to Phase 3 — do not add it to the file upload component in Phase 1."  
- "The `storage_path` column on `attachments` is designed to support Phase 3 S3 migration without a schema change."

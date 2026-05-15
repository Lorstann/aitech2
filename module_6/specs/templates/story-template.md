# Story: [STORY TITLE]

> **Story ID:** [EPIC-NUM]-S[XX]
> **Epic:** [EPIC-NUM: Epic Title]
> **Status:** [To Do | In Progress | In Review | Done | Blocked]
> **Sprint:** [Sprint number or name, or "Backlog"]
> **Author:** [NAME]
> **Last Updated:** [YYYY-MM-DD]

---

## 1. User Story

<!-- The canonical format. Fill in all three parts — none are optional.
     Rules:
       - [persona]  → use a named persona from the PRD, not a generic "user"
       - [action]   → describe what they want to DO, not what the system does
       - [benefit]  → the outcome or value, not a restatement of the action

     Bad:  "As a user, I want a form, so that I can use it."
     Good: "As a Support Manager, I want to filter feedback by category,
            so that I can prioritize critical bug reports without scrolling
            through all submissions." -->

> **As a** [PERSONA NAME from PRD],
> **I want** [specific action or capability],
> **so that** [tangible benefit or outcome].

---

## 2. Acceptance Criteria

<!-- RULES FOR ACCEPTANCE CRITERIA:
     1. Each criterion is independently verifiable (true or false — no partial credit)
     2. Written from the user's perspective, not the implementation's
     3. Specific and measurable — no vague words like "fast", "easy", "correctly"
     4. Covers the happy path AND the most important edge/error cases
     5. Aim for 3–5 criteria; more than 7 suggests the Story is too large

     Format: "Given [context], when [action], then [expected outcome]."
     OR plain declarative: "[System/UI] does X when Y."

     Bad:  "Form works correctly"          ← not testable
     Bad:  "Validation is good"            ← not measurable
     Good: "Given an invalid email format, when the user submits the form,
            then an inline error 'Please enter a valid email address'
            appears below the email field and submission is blocked." -->

- [ ] **AC-01 (Happy path):** Given [context], when [action], then [specific, observable outcome].
- [ ] **AC-02 (Happy path):** Given [context], when [action], then [specific, observable outcome].
- [ ] **AC-03 (Validation / edge case):** Given [invalid or boundary input], when [action], then [error message or fallback behavior — be exact about the message text or behavior].
- [ ] **AC-04 (Error / failure case):** Given [system error or unexpected condition], when [action], then [how the system recovers or communicates the failure to the user].
- [ ] **AC-05 (Optional — add or remove as needed):** [Additional criterion].

---

## 3. Definition of Done

<!-- These are STANDARD checks that apply to every Story in the project.
     Customise once at the team level; copy into each Story or reference from a shared doc.
     A Story is NOT done until every box is checked. -->

- [ ] All Acceptance Criteria verified (manually or via automated test)
- [ ] Unit tests written and passing (coverage ≥ [X]%)
- [ ] Integration / E2E test added for the primary happy-path flow
- [ ] No new linter errors or type errors introduced
- [ ] Code reviewed and approved by at least one peer
- [ ] Accessibility checked (keyboard navigation, ARIA labels where applicable)
- [ ] Relevant documentation updated (README, API docs, Storybook, etc.)
- [ ] Feature deployed to staging and smoke-tested

---

## 4. Technical Notes

<!-- OPTIONAL — for implementation hints, constraints, or context the developer needs.
     Do NOT over-specify implementation here — that undermines negotiability (the N in INVEST).
     Use this section for:
       - Known constraints (e.g., "must use existing AuthService, not a new one")
       - Non-obvious decisions already made (e.g., "use optimistic UI — see ADR-04")
       - API contracts or data shapes if agreed upon
       - Performance targets specific to this Story
     Leave blank if the Story is self-evident from the ACs. -->

### Relevant ADRs
- [ADR-XX: Title — brief note on relevance]

### API / Data Notes
- [e.g., POST /api/feedback — request/response shape defined in OpenAPI spec v2.1]
- [e.g., `feedback.category` must be one of the enum values in `CategoryType`]

### UI / UX Notes
- [e.g., Designs in Figma: [link] — Frame "Feedback Form v3"]
- [e.g., Use the `<FormField>` component from the design system, not a raw `<input>`]

### Performance Constraints
- [e.g., Form validation must run client-side; do NOT make a network call on each keystroke]

### Security Considerations
- [e.g., Sanitize all text inputs before persisting — see NFR-07 in PRD]

---

## 5. Estimation

<!-- Story points use a Fibonacci-like scale: 1, 2, 3, 5, 8, 13
     If your team uses days, use 0.5, 1, 2, 3, 5.

     Reference:
       1–2 pts  → Trivial change, well understood, no unknowns
       3 pts    → Small feature, clear requirements, minor risk
       5 pts    → Medium feature, some complexity or unknowns
       8 pts    → Large, multiple components involved — consider splitting
       13 pts   → Too big; MUST be split before sprint planning

     If estimated at 8+, document WHY it hasn't been split yet. -->

| Field | Value |
|-------|-------|
| **Story Points** | [1 / 2 / 3 / 5 / 8 / 13] |
| **Estimated Days** | [0.5 / 1 / 2 / 3 / 5] |
| **Complexity** | [Low / Medium / High] |
| **Risk** | [Low / Medium / High] |
| **Estimated by** | [Name or "Team"] |
| **Estimation method** | [Planning Poker / T-shirt / Solo estimate] |

**Notes:** [Any caveats on the estimate — e.g., "Estimate assumes email service is already
integrated; add 2 pts if not."]

---

## 6. Dependencies

<!-- Stories should be Independent (the I in INVEST), but dependencies sometimes exist.
     List them explicitly so the sprint plan accounts for them. -->

| ID | Depends On | Type | Status |
|----|-----------|------|--------|
| [EPIC-NUM]-S[XX] | [Story or Epic that must be done first] | Story / Epic / Infra / Design | [Done / In Progress / Pending] |
| [External] | [e.g., SendGrid API key provisioned in staging env] | Infrastructure | [Pending] |

---

## 7. INVEST Validation

<!-- Work through this checklist before marking the Story "Ready for Development".
     A Story that fails any criterion must be revised before it enters a sprint.
     These are comments — delete this section before moving to the sprint board,
     or keep it as a team review artefact. -->

<!--
INVEST CHECKLIST

[ ] INDEPENDENT
    Can this Story be built and deployed without requiring another Story to be in progress simultaneously?
    If NO → restructure or split so that the dependency is a prerequisite, not a parallel constraint.

[ ] NEGOTIABLE
    Are the implementation details (how it's built) open for discussion?
    The WHAT (ACs) is fixed; the HOW is flexible.
    If NO → move prescriptive implementation details to Technical Notes and soften the ACs.

[ ] VALUABLE
    Does this Story deliver value to a real persona on its own?
    Would a stakeholder or user notice/care if this Story shipped?
    If NO → it's a task or a technical subtask, not a Story — track it differently.

[ ] ESTIMABLE
    Does the team have enough information to estimate this Story in points?
    If NO → spike/research ticket needed first; create a time-boxed investigation task.

[ ] SMALL
    Can one developer complete this in a single sprint (≤ 5 days)?
    If NO → split the Story. Epics and large Stories are NOT sprint-ready.

[ ] TESTABLE
    Can a QA engineer (or automated test) verify every Acceptance Criterion?
    Is it unambiguous whether each AC passes or fails?
    If NO → rewrite the failing AC with a specific, observable outcome.
-->

---

## 8. Open Questions

<!-- Questions that must be answered BEFORE development starts.
     An unresolved question at sprint start = a blocked Story. -->

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | [e.g., Should the form auto-save drafts, or only persist on explicit submit?] | [Name] | [YYYY-MM-DD] | [Pending] |
| Q-02 | [Add more as needed] | [Name] | [YYYY-MM-DD] | [Pending] |

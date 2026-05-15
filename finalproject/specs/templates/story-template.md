# User Story: [STORY TITLE]

**Story ID:** [US-###]  
**Epic:** [EPIC-### — Epic Title]  
**Author:** [AUTHOR NAME]  
**Created:** [DATE]  
**Status:** [To Do | In Progress | In Review | Done]  
**Sprint / Iteration:** [SPRINT NAME or NUMBER]

---

<!-- INVEST CHECKLIST — Validate this story before moving it to Ready.
     A well-formed story should satisfy all six criteria.

     [I] Independent  — Can this story be developed and delivered without depending on another
                        in-progress story? Reorder or split if blocked by another story.
     [N] Negotiable   — Is this a conversation starter, not a contract? Details should be
                        discussed with the team; avoid over-specifying implementation.
     [V] Valuable     — Does completing this story deliver visible value to a user or the business?
                        If only engineers benefit, reconsider whether it belongs in a story.
     [E] Estimable    — Does the team have enough information to size this story?
                        If not, spike first and return with more detail.
     [S] Small        — Can this story be completed within a single sprint?
                        If not, split it into smaller stories.
     [T] Testable     — Can each acceptance criterion be verified with a clear pass/fail test?
                        Vague criteria ("works well", "is fast") are not testable.

     Review before grooming:
     - [ ] Independent
     - [ ] Negotiable
     - [ ] Valuable
     - [ ] Estimable
     - [ ] Small
     - [ ] Testable
-->

---

## 1. Story ID and Title

**[US-###] — [STORY TITLE]**

<!-- Title should be short and action-oriented.
     Examples: "Filter search results by category", "Export report as PDF" -->

---

## 2. User Story

<!-- Use the standard format: "As a [persona], I want [action] so that [benefit]."
     - [persona]  — a specific user role from the PRD, not "a user" or "someone"
     - [action]   — what the user wants to do; start with a verb
     - [benefit]  — the outcome or value; explains *why* this matters to them -->

> As a **[PERSONA, e.g. registered user]**,  
> I want to **[ACTION, e.g. reset my password via email]**  
> so that **[BENEFIT, e.g. I can regain access to my account without contacting support]**.

---

## 3. Acceptance Criteria

<!-- Write 3–5 criteria that define "done" for this story.
     Each criterion must be:
       - Specific — tied to a concrete behaviour or outcome
       - Testable — verifiable with a clear pass/fail result
       - Written from the user's perspective where possible

     Use Given/When/Then (Gherkin-style) for clarity, or plain statements.
     Avoid "should", "might", or "usually" — use "must" or present tense. -->

- [ ] **AC-1:** Given [PRECONDITION], when [ACTION], then [EXPECTED OUTCOME].
- [ ] **AC-2:** Given [PRECONDITION], when [ACTION], then [EXPECTED OUTCOME].
- [ ] **AC-3:** Given [PRECONDITION], when [ACTION], then [EXPECTED OUTCOME].
- [ ] **AC-4 (optional):** Given [PRECONDITION], when [ACTION], then [EXPECTED OUTCOME].
- [ ] **AC-5 (optional):** Given [PRECONDITION], when [ACTION], then [EXPECTED OUTCOME].

### Out of Scope for This Story
<!-- Explicitly state what this story does NOT cover to prevent scope creep. -->
- [BEHAVIOUR or EDGE CASE not included here — note where it will be handled if known]

---

## 4. Technical Notes

<!-- Optional. Use this section for implementation hints, constraints, or context that
     helps the engineering team without over-specifying the solution.
     Leave blank or remove if there are no technical considerations. -->

### Relevant Endpoints / Components
- [COMPONENT or API endpoint affected, e.g. `POST /api/auth/reset-password`]
- [COMPONENT or API endpoint affected]

### Data / Schema Considerations
- [Any data model changes, new fields, or migrations required]

### Edge Cases to Handle
- [EDGE CASE 1 — e.g., Token expiry after 24 hours]
- [EDGE CASE 2 — e.g., Multiple simultaneous reset requests for the same account]

### Non-Functional Constraints
- [e.g., Response must complete within 500ms]
- [e.g., Must comply with NFR-S1 — all tokens transmitted over TLS]

### External Dependencies
- [e.g., Requires SendGrid email service to be configured]

---

## 5. Estimation

<!-- Story points use a Fibonacci scale: 1, 2, 3, 5, 8, 13
     Rough time guide (adjust to your team's velocity):
       1–2 pts  → Less than half a day; trivial change
       3 pts    → About 1 day; straightforward, well-understood work
       5 pts    → 2–3 days; moderate complexity or some unknowns
       8 pts    → ~1 week; high complexity — consider splitting
       13 pts   → Too large; must be split before sprint planning

     If using time-based estimation, note days or hours instead. -->

**Story Points:** [1 | 2 | 3 | 5 | 8 | 13]  
**Estimated Effort:** [e.g., ~2 days]  
**Confidence:** [High | Medium | Low]  
**Sizing Notes:** [Optional: brief rationale for the estimate, or what would change it]

---

## Definition of Done

<!-- The team-level DoD that applies to every story. Customise per project. -->

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Unit tests written and passing (coverage meets project threshold)
- [ ] Integration / E2E tests updated if applicable
- [ ] No new linting or security warnings introduced
- [ ] Feature deployed to staging environment
- [ ] Documentation updated if behaviour changed

---

## Revision History

| Version | Date   | Author | Changes       |
|---------|--------|--------|---------------|
| 1.0     | [DATE] | [NAME] | Initial draft |

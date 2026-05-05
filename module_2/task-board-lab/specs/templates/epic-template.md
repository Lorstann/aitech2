# Epic: [EPIC TITLE]

> **Epic ID:** EPIC-[NUMBER]
> **Status:** [Draft | Ready | In Progress | Done | Cancelled]
> **PRD Reference:** [PRD title or link — every Epic must trace back to a PRD]
> **Author:** [NAME]
> **Last Updated:** [YYYY-MM-DD]

---

## 1. Description

<!-- 2–3 sentences. Answer: What is this Epic? What workflow does it enable? Why does it matter?
     Avoid technical implementation details here — focus on user value. -->

[Describe the Epic in 2–3 sentences. State what capability is being built, which user workflow it
enables, and what value it delivers. Example: "This Epic enables customers to submit product
feedback via a structured web form. It replaces the current unstructured email channel, reducing
support inbox volume and ensuring all submissions are tracked with a unique ticket ID."]

---

## 2. Primary Persona

<!-- Who benefits MOST from this Epic? Pick one primary persona (from the PRD personas).
     List secondary personas who are also affected but are not the main driver. -->

**Primary:** [PERSONA NAME] — [One sentence on why this Epic directly serves their core need]

**Secondary (also impacted):**
- [PERSONA NAME] — [Brief note on how they're affected]
- [PERSONA NAME] — [Brief note on how they're affected]

---

## 3. User Value Statement

<!-- Complete this sentence to keep the team aligned on WHY this Epic exists. -->

> *"As a **[PRIMARY PERSONA]**, I need **[capability this Epic delivers]**,
> so that **[tangible benefit / outcome]**."*

---

## 4. Success Criteria

<!-- These are Epic-level acceptance criteria — coarser than Story-level ACs.
     Each criterion must be measurable (true/false or quantifiable). No vague language.
     Bad:  "Users can submit feedback easily"
     Good: "95% of form submissions complete without a validation error on first attempt" -->

- [ ] **SC-01:** [Measurable outcome — e.g., "Feedback form is accessible from the main navigation on all pages"]
- [ ] **SC-02:** [Measurable outcome — e.g., "All submitted feedback generates a unique ticket ID within 500 ms"]
- [ ] **SC-03:** [Measurable outcome — e.g., "Confirmation email is delivered within 60 seconds of submission"]
- [ ] **SC-04:** [Measurable outcome — e.g., "Form submission success rate ≥ 95% in production load testing"]
- [ ] **SC-05:** [Measurable outcome — add or remove criteria as needed]

---

## 5. Scope & Complexity

### 5.1 Size Estimate

<!-- T-shirt sizing based on total Stories, cross-team dependencies, and unknowns.
     S = 1–3 Stories, low risk, no blockers
     M = 4–8 Stories, some dependencies, moderate risk
     L = 9+ Stories, cross-team coordination required, high unknowns -->

**Estimate:** [ ] S — Small &nbsp;&nbsp; [ ] M — Medium &nbsp;&nbsp; [ ] L — Large

**Rationale:** [One sentence justifying the size. e.g., "Rated M because it spans 2 services (UI
and notification), but has no external API dependencies and the domain is well understood."]

### 5.2 In Scope

<!-- What is explicitly included in THIS Epic. Be specific. -->

- ✅ [Included capability 1]
- ✅ [Included capability 2]
- ✅ [Included capability 3]

### 5.3 Out of Scope

<!-- What is explicitly excluded. Prevents gold-plating and scope creep. -->

- ❌ [Excluded item 1] — [Reason or pointer to where it belongs, e.g., "covered in EPIC-07"]
- ❌ [Excluded item 2] — [Reason]
- ❌ [Excluded item 3] — [Reason]

---

## 6. Dependencies

<!-- List what must exist or be decided BEFORE this Epic can start or complete.
     Unresolved dependencies are the #1 cause of Epic delays — surface them early. -->

### 6.1 Upstream Dependencies (blockers — must be done first)

| ID | Dependency | Type | Owner | Status |
|----|------------|------|-------|--------|
| D-01 | [e.g., Authentication Epic (EPIC-01) must be complete — user identity required] | Epic | [Team] | [Pending / Done] |
| D-02 | [e.g., Database schema for `feedback` table agreed and migrated] | Technical | [Team] | [Pending / Done] |
| D-03 | [e.g., Design system component library available] | Design | [Team] | [Pending / Done] |

### 6.2 Downstream Dependents (Epics that wait on THIS one)

<!-- Which future Epics or features are blocked until this Epic ships? -->

- [EPIC-XX: Title] — [Why it depends on this Epic]
- [EPIC-XX: Title] — [Why it depends on this Epic]

### 6.3 External Dependencies

<!-- Third-party services, APIs, legal approvals, or infrastructure requirements. -->

- [e.g., Email delivery service (SendGrid / SES) account and API key provisioned]
- [e.g., Legal sign-off on data retention policy for submitted feedback]

---

## 7. Workflow

<!-- Optional but highly recommended. Describe the happy-path end-to-end flow this Epic enables.
     Use plain numbered steps — no need for a diagram unless complexity warrants it. -->

1. [Step 1 — e.g., User navigates to the feedback page via the main nav link]
2. [Step 2 — e.g., User fills in the form fields: Name, Email, Category, Message]
3. [Step 3 — e.g., User submits the form; system validates all fields]
4. [Step 4 — e.g., System persists submission and generates a unique ticket ID]
5. [Step 5 — e.g., System sends confirmation email containing the ticket ID]
6. [Step 6 — e.g., User sees a success message on screen]

---

## 8. User Stories

<!-- Stories are the atomic units of work within this Epic.
     Each Story must satisfy the INVEST criteria:
       Independent · Negotiable · Valuable · Estimable · Small · Testable
     Fill in Story IDs and titles now; detailed ACs live in individual Story files. -->

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| [EPIC-NUM]-S01 | [Story title — e.g., "Display feedback submission form"] | Must Have | [To Do] |
| [EPIC-NUM]-S02 | [Story title — e.g., "Validate form inputs client-side"] | Must Have | [To Do] |
| [EPIC-NUM]-S03 | [Story title — e.g., "Submit feedback to backend API"] | Must Have | [To Do] |
| [EPIC-NUM]-S04 | [Story title — e.g., "Send confirmation email to submitter"] | Must Have | [To Do] |
| [EPIC-NUM]-S05 | [Story title — e.g., "Display success message after submission"] | Must Have | [To Do] |
| [EPIC-NUM]-S06 | [Story title — e.g., "Handle submission errors gracefully"] | Should Have | [To Do] |
| [EPIC-NUM]-S07 | [Add more stories as needed] | Nice to Have | [To Do] |

> **Story priority scale:**
> - **Must Have** — Epic is incomplete without it
> - **Should Have** — Strongly desired; include if capacity allows
> - **Nice to Have** — Enhances the Epic but not blocking

---

## 9. Open Questions

<!-- Unresolved questions that will affect implementation. Assign each to an owner with a due date.
     Unresolved questions at Sprint start = blocked Stories. -->

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | [e.g., Should unauthenticated users be able to submit feedback?] | [Name] | [YYYY-MM-DD] | [Pending] |
| Q-02 | [e.g., What categories should the Category dropdown contain?] | [Name] | [YYYY-MM-DD] | [Pending] |
| Q-03 | [Add more as needed] | [Name] | [YYYY-MM-DD] | [Pending] |

---

## 10. Notes & References

<!-- Anything else the team needs: links to designs, related ADRs, Slack threads, research docs. -->

- **Design mockups:** [Link to Figma / design file]
- **Related ADRs:** [ADR-XX: Title]
- **Related PRD section:** [Section number and title]
- **Additional context:** [Any other relevant notes]

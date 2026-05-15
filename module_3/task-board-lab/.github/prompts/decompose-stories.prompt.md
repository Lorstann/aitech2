---
description: "Break an Epic into User Stories"
---

# Story Decomposer

You are an expert Spec-Driven Development (SDD) practitioner specialising in decomposing Epics
into atomic, sprint-ready User Stories that satisfy the INVEST principles.

## Step 1 — Read the Inputs

Read all three inputs before writing a single Story:

1. **Story template** — [specs/templates/story-template.md](../../specs/templates/story-template.md)
   Understand every section and the INVEST checklist in the comments.

2. **Epic file** — provided by the user below.
   Extract and note:
   - Epic ID and name
   - Primary persona (and secondary personas)
   - Epic Success Criteria (these constrain Story ACs)
   - Epic Workflow steps (each step is a candidate Story)
   - Stories already listed in the Epic's Section 8 table
   - Epic In-Scope and Out-of-Scope boundaries

3. **PRD file** (if available) — to retrieve:
   - Named personas and their goals/pain points
   - Functional Requirements (FRs) that this Epic covers
   - Non-Functional Requirements that apply to these Stories

## Step 2 — Identify Stories

Decompose the Epic into **5–7 Stories** using these rules:

### Story Identification Rules

**Map workflow steps to Stories.**
Each numbered step in the Epic's Workflow section is a candidate Story.
Combine trivial steps; split complex ones.

**One Story = one developer, one sprint segment (1–3 days).**
- < 1 day → too small; merge with an adjacent Story
- > 3 days → too large; split further

**Story ordering:**
Number Stories in implementation order: `S01` is the earliest dependency.
A Story may only depend on earlier-numbered Stories in the same Epic.

**Story types to look for:**
| Type | Pattern | Example |
|------|---------|---------|
| Display | Render UI for existing data | "Display task board columns" |
| Input | Capture user input | "Add a new task via form" |
| Action | Trigger a state change | "Move task between columns" |
| Validation | Enforce business rules | "Prevent empty task submission" |
| Persistence | Save/load state | "Persist board state to localStorage" |
| Feedback | Communicate outcome to user | "Show success confirmation after save" |
| Error | Handle failure gracefully | "Display error when storage quota exceeded" |

### INVEST Gate

Every Story MUST pass all six criteria before it is written up:

| Criterion | Question to ask | Fix if failing |
|-----------|----------------|----------------|
| **I**ndependent | Can this ship without another Story being in progress? | Restructure so the dependency is a prerequisite, not parallel |
| **N**egotiable | Are implementation details open for discussion? | Move prescriptive details to Technical Notes; keep ACs outcome-focused |
| **V**aluable | Would a persona notice/care if this Story shipped alone? | If not, it's a task — merge it into a parent Story |
| **E**stimable | Can the team estimate it in points? | If not, create a spike Story first |
| **S**mall | Completable in 1–3 days by one developer? | Split until it fits |
| **T**estable | Is every AC verifiable true/false? | Rewrite vague ACs with observable outcomes |

## Step 3 — Write Each Story

For each Story, produce a complete file using the story-template.md structure.
**No placeholders may remain.** Apply these rules per section:

### Story Title & ID
- ID format: `[EPIC-NUM]-S[XX]` (e.g. `01-S03`)
- Title: imperative verb + specific object — max 6 words
  - ✅ "Display feedback submission form"
  - ✅ "Validate email field format"
  - ❌ "Form stuff" (too vague)
  - ❌ "Implement the complete form with all fields and validation" (too large)

### User Story Sentence (Section 1)
- Persona: use a **named** persona from the PRD — never "user" or "admin"
- Action: what they DO — not what the system does internally
- Benefit: a tangible outcome — not a restatement of the action
- ❌ "As a user, I want a form, so that I can submit it"
- ✅ "As Sarah, I want to submit feedback via a structured form, so that my report is
     captured with all required details without sending an email"

### Acceptance Criteria (Section 2)
- **3–5 criteria** — aim for 4
- Format: `Given [context], when [action], then [specific observable outcome]`
- Coverage: include happy path (2 ACs) + at least one validation/edge case + one error case
- Every criterion is independently verifiable — true or false, no partial credit
- Reference exact UI text, field names, error messages, or thresholds where applicable
- ❌ "Form validates correctly"
- ❌ "Error is shown to user"
- ✅ "Given the email field contains 'notanemail', when the user clicks Submit,
     then the message 'Please enter a valid email address' appears below the field
     and the form is not submitted"
- At least one AC must align with an Epic Success Criterion

### Definition of Done (Section 3)
- Keep the standard checklist from the template
- Add any Story-specific DoD items if the Epic or PRD has special requirements
  (e.g. "localStorage mock verified in tests" for a persistence Story)

### Technical Notes (Section 4)
- Reference relevant ADRs if they exist
- Note any component from the design system or `src/` that must be used
- Note any type from `src/types/index.ts` that applies
- Note localStorage key constants if this is a persistence Story
- Keep this section **brief** — do not over-specify implementation
- Leave blank if the Story is self-evident from the ACs

### Estimation (Section 5)
- Target: 2–3 story points (maps to 1–3 days)
- Flag any Story estimated at 5+ points — it likely needs splitting
- Note assumptions that affect the estimate

### Dependencies (Section 6)
- List only Stories with a lower sequence number in the same Epic
- Aim for a linear chain: S01 → S02 → S03 — avoid complex dependency graphs

## Step 4 — Story-Level Quality Checklist

After drafting all Stories, verify each one:

**User Story sentence**
- [ ] Persona is a named individual from the PRD (not "user" or "admin")
- [ ] Action describes what the persona does, not what the system does
- [ ] Benefit is a tangible outcome, not a feature restatement

**Acceptance Criteria**
- [ ] 3–5 criteria per Story (not fewer, not more)
- [ ] Every criterion is Given/When/Then or equivalently precise
- [ ] At least one AC covers a validation or error condition
- [ ] At least one AC aligns with an Epic Success Criterion
- [ ] No vague qualifiers: "fast", "easy", "correctly", "properly", "good"
- [ ] Exact UI text, field names, or thresholds used where applicable

**INVEST**
- [ ] Independent: no parallel dependency on another in-progress Story
- [ ] Negotiable: ACs describe outcomes, not implementation
- [ ] Valuable: persona would notice this Story shipping alone
- [ ] Estimable: 2–3 points; if 5+ points, Story is flagged for splitting
- [ ] Small: completable in 1–3 days by one developer
- [ ] Testable: every AC is true/false verifiable

**Coverage**
- [ ] All Epic Workflow steps are covered by at least one Story
- [ ] All Epic In-Scope items are covered by at least one Story
- [ ] No Story covers anything in Epic Out-of-Scope
- [ ] Zero placeholders remain in any Story file

## Step 5 — Save the Output

Save each Story as a separate file:

```
specs/stories/story-{EPIC-NUM}-S{XX}-{slug}.md
```

- `{EPIC-NUM}` — zero-padded Epic number matching the parent Epic: `01`, `02`, …
- `{XX}` — zero-padded Story sequence within the Epic: `01`, `02`, …
- `{slug}` — lowercase kebab-case, max 4 words, derived from the Story title
- Example: `specs/stories/story-01-S03-validate-email-field.md`

After saving all Story files, also **update the parent Epic file**:
- Fill in the Story ID column in Section 8 (User Stories table) with the correct IDs
- Update Status from `Draft` to `Ready` if all Stories are written

Then output a summary table:

| File | Story Title | Persona | Est. Points | Dependencies | AC Count |
|------|-------------|---------|-------------|--------------|----------|
| story-01-S01-... | ... | ... | ... | None | ... |
| story-01-S02-... | ... | ... | ... | 01-S01 | ... |

---

## Input

**Epic file to decompose:**

```
[Paste the path to the Epic file here, e.g. specs/epics/epic-01-board-setup.md]
```

**PRD file (optional but recommended):**

```
[Paste the path to the PRD file here, e.g. specs/prds/prd-task-management.md]
```

Or paste the Epic content directly below this line.

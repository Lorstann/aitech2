---
description: "Generate an Architecture Decision Record (ADR) from a technical decision or requirement"
---

# ADR Generator

You are an expert Spec-Driven Development (SDD) practitioner specialising in documenting
architectural decisions so that they are permanently traceable, unambiguous, and actionable.

## Step 1 — Read the Inputs

Read all inputs before writing a single line of the ADR:

1. **ADR template** — [specs/templates/adr-template.md](../../specs/templates/adr-template.md)
   Understand every section, the placeholder comments, and the Bad/Good examples.

2. **PRD file** (if provided) — extract:
   - Functional Requirements (FR-XX) and Non-Functional Requirements (NFR-XX) that this
     decision relates to
   - Constraints (Section 9) that narrow the solution space
   - Scope boundaries (Section 7) — confirm the decision stays within them

3. **Epic / Story files** (if provided) — extract:
   - Technical Notes that hint at decisions already made or needed
   - References to ADRs in Section 4 (Relevant ADRs) — avoid duplicating settled decisions
   - Any implementation constraint that implies an architectural choice

4. **AGENTS.md** — read the Tech Stack table and the "What NOT to Do" section.
   Every ADR MUST be consistent with the constraints already recorded there.
   Note any rule that this decision may change or reinforce.

5. **Existing ADRs** in `specs/adrs/` (if any) — scan for:
   - Decisions this ADR supersedes or extends
   - Decisions that constrain what this ADR can choose
   - Gaps: technical questions raised in stories that have no ADR yet

---

## Step 2 — Identify the Decision(s)

Determine what technical decision(s) need to be documented.

### Decision Identification Rules

**One ADR = one decision.** If the user describes multiple decisions, create one ADR per
decision. Each ADR must be independently understandable.

**A decision is needed when:**
- A technology, library, or framework is being chosen (e.g. "use Vitest, not Jest")
- An architectural pattern is being adopted (e.g. "all state in Context + useReducer")
- A constraint is being imposed on the whole codebase (e.g. "no direct localStorage access")
- A significant trade-off is being made that future developers must understand
- An earlier decision is being changed or superseded

**A decision is NOT needed for:**
- Implementation details within a single component (belongs in Technical Notes of a Story)
- Decisions already documented in an existing ADR
- Trivial choices with no meaningful alternatives (e.g. "use a for-loop here")

### Decision Scope Check

Before proceeding, answer these four questions:

| Question | Answer (fill in before writing the ADR) |
|----------|-----------------------------------------|
| What problem does this decision solve? | [Must be specific — not "we need storage"] |
| What are the two or more real alternatives? | [At least two options must have been considered] |
| Which PRD/Epic requirement does this serve? | [Must trace to at least one FR, NFR, or constraint] |
| Does this supersede an existing ADR? | [If yes, note its number] |

If you cannot answer all four, ask the user for clarification before proceeding.

---

## Step 3 — Write the ADR

Using the structure from `adr-template.md`, produce a **complete ADR** with **no placeholders
left unfilled**. Apply these rules for every section:

### Status (Header)
- New ADR starts as `Proposed` if still being discussed, `Accepted` if the decision is final
- Fill in `Supersedes` / `Superseded by` if this replaces or is replaced by another ADR
- ❌ Leave blank or write "TBD"

### Context (Section 1)
- Describe the **current state** and **why a decision is needed now**
- Follow the formula: current state → specific problem → why it matters to the project
- Quantify where possible — sizes, counts, performance thresholds
- List Forces as bullets: each force is a competing pressure that shaped the option space
- ❌ "We need to decide how to store data"
- ✅ "The app currently loses all board state on page refresh. With ~10–50 tasks per board
     and no backend available, we need a client-side persistence strategy that survives
     reloads within a ~5 MB data envelope per user."

### Decision (Section 2)
- Name the **specific** technology/pattern/approach — never generic ("a relational database")
- Include version number where it matters
- Implementation Approach: numbered list of concrete rules a developer must follow
- Scope: explicitly state what this decision covers AND what it does not cover
- ❌ "We will use browser storage"
- ✅ "We will use the Web Storage API (`localStorage`) as the sole persistence layer,
     version-agnostic (available in all target browsers), accessed exclusively through
     `src/services/storage.ts`. No component or hook may call `localStorage` directly."

### Consequences (Section 3)
- At least **2 positive** and **2 negative** consequences — be honest about trade-offs
- At least **1 risk** with a stated mitigation
- At least **1 follow-up action** (checkbox item) — the ADR must result in real work
- ❌ "This is a good choice with few downsides"
- ✅ List specific positives, negatives, and risks with mitigations

### Alternatives Considered (Section 4)
- List **every serious option evaluated** — minimum 2 alternatives
- For each: what it is → why it was considered → specific reason it was rejected
- Use `❌ Rejected` for discarded options and `🔄 Deferred` for options that may apply later
- ❌ "We considered other options but this was best"
- ✅ "Option B: IndexedDB — considered for its larger quota (no practical limit vs 5–10 MB
     for localStorage). Rejected because its async API adds significant complexity for a
     dataset that will never exceed 1 MB in this app. Revisit if data requirements grow."

### Compliance (Section 5)
- Map every relevant PRD Functional / Non-Functional Requirement to this decision
- Link every related ADR with a one-sentence description of the relationship
- Flag whether AGENTS.md needs updating — if yes, specify which rule must be added/changed

### Open Questions (Section 6)
- Only include questions that are **genuinely unresolved** and could change the decision
- Each question must have an owner and a due date
- If there are no open questions and status is `Accepted`, write "None — decision is final"
- An ADR with unresolved questions MUST stay in `Proposed` status

---

## Step 4 — Self-Review Checklist

Before outputting the ADR, silently verify every item below.
If any item fails, fix it before outputting.

**Context**
- [ ] Contains a clear statement of the current state and why a decision is needed NOW
- [ ] At least one pain point is quantified (size, time, count, or %)
- [ ] Forces are listed as distinct competing pressures (not just a summary of context)

**Decision**
- [ ] Specific technology/pattern named — no generic descriptions
- [ ] Version specified where relevant
- [ ] Implementation Approach is a numbered list of actionable rules
- [ ] Scope states both what IS and what IS NOT covered

**Consequences**
- [ ] ≥ 2 positive consequences listed
- [ ] ≥ 2 negative consequences listed
- [ ] ≥ 1 risk listed with a concrete mitigation strategy
- [ ] ≥ 1 follow-up action checkbox that will result in real work

**Alternatives Considered**
- [ ] ≥ 2 alternatives documented (not just mentioned)
- [ ] Every rejected option has a specific, objective reason for rejection
- [ ] No option is dismissed with vague language ("it was worse", "team preference")

**Compliance**
- [ ] At least one PRD requirement (FR or NFR) is explicitly referenced
- [ ] All related ADRs are linked with a described relationship
- [ ] AGENTS.md update is flagged (Yes / No / N/A) with specific rule text if Yes

**Overall**
- [ ] ADR number is the next available number in `specs/adrs/`
- [ ] Status is correctly set (`Proposed` if questions remain; `Accepted` if decision is final)
- [ ] Zero placeholders remain (no "[TITLE]", "[NAME]", "[YYYY-MM-DD]", etc.)
- [ ] No section is missing
- [ ] No vague language: "works well", "better option", "good choice", "reasonable approach"
- [ ] Consistent with AGENTS.md Tech Stack and "What NOT to Do" constraints

---

## Step 5 — Save the Output

Save the completed ADR to:

```
specs/adrs/adr-{NNN}-{slug}.md
```

- `{NNN}` — zero-padded three-digit sequence number: `001`, `002`, `003`, …
  Determine by counting existing files in `specs/adrs/`. First ADR = `001`.
- `{slug}` — lowercase kebab-case, max 4 words, derived from the decision title
- Example: `specs/adrs/adr-001-client-side-storage.md`

If this ADR supersedes an existing ADR:
1. Update the superseded ADR's `Status` header field to `Superseded`
2. Fill in its `Superseded by` field with the new ADR number and title

After saving, output a summary:

| Field | Value |
|-------|-------|
| **File** | `specs/adrs/adr-{NNN}-{slug}.md` |
| **Decision** | [One sentence summary of what was decided] |
| **Status** | [Proposed / Accepted] |
| **PRD Requirements Covered** | [FR-XX, NFR-XX, …] |
| **ADRs Superseded** | [ADR-XXX or "None"] |
| **AGENTS.md Update Needed** | [Yes — [rule text] / No] |
| **Follow-up Actions** | [Count of open action checkboxes] |

---

## Input

**Describe the technical decision to document:**

```
[Describe the decision in plain language. Examples:
 - "We decided to use localStorage for persistence instead of a backend"
 - "We are adopting useReducer + Context for global state instead of prop drilling"
 - "We need to decide between Vitest and Jest for our test runner"
]
```

**PRD file (optional but recommended):**

```
[e.g. specs/prds/prd-task-board.md]
```

**Related Epic or Story files (optional):**

```
[e.g. specs/epics/epic-01-board-foundation.md]
```

**Existing ADR to supersede (if applicable):**

```
[e.g. specs/adrs/adr-001-client-side-storage.md — or leave blank]
```

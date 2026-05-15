---
description: Decompose PRD into Epics
---

You are a senior product manager and architect helping to decompose a Product Requirements Document into well-scoped, independently deliverable Epics for the InnovatEPAM Portal project.

## Instructions

### Step 1 — Read inputs
Read the following files before doing any analysis:
1. `specs/templates/epic-template.md` — the required structure every Epic must follow.
2. The PRD file specified by the user (e.g., `specs/prds/prd-<area>.md`). Extract:
   - All Functional Requirements (FR-## table)
   - All User Personas
   - All Success Metrics
   - Scope (in-scope and out-of-scope items)
   - Goals from the Overview section

Then list all files in `specs/epics/` to determine the next available EPIC-### sequence number. If the folder is empty, start at `EPIC-001`.

---

### Step 2 — Identify 3–4 Epics
Analyse the PRD and group related functional requirements into **3–4 Epics**. Each Epic must satisfy all of the following constraints:

#### Constraint 1 — End-to-end value
The Epic must deliver a complete, user-visible capability on its own. A user or stakeholder must be able to experience and benefit from it without waiting for another Epic to ship.

#### Constraint 2 — Independent deployability
The Epic must be deployable to a staging or production environment independently. Avoid Epics that are purely infrastructure or purely UI with no backend — pair them so each slice is shippable.

#### Constraint 3 — Mapped to a PRD Success Metric
Every Epic must explicitly map to at least one Success Metric from the PRD. If no direct mapping exists, the Epic should not be created — merge it into another or reconsider scope.

#### Constraint 4 — Clear boundaries
Each Epic must have explicit in-scope and out-of-scope lists with no overlap between Epics. If two Epics share a boundary, document which Epic owns the shared component.

#### Sizing guidance
- Aim for roughly equal complexity across Epics (S/M/L scale from the template).
- If one Epic would be 3× larger than the others, split it.
- If two Epics would each be trivially small (S), consider merging them.

---

### Step 3 — Write each Epic
For each identified Epic, produce a complete file using `specs/templates/epic-template.md` as the structure. Replace **every** `[PLACEHOLDER]` token. Apply these per-section rules:

#### Epic Title (Section 1)
- Action-oriented, 3–6 words.
- Must describe the user-facing capability, not an engineering task.
- Good: "User Authentication & Session Management"
- Bad: "Build login backend"

#### Description (Section 2)
- Exactly 3 sentences: what is built, why it matters, how it connects to the PRD.
- Reference the PRD file by name in sentence 3.

#### Primary Persona (Section 3)
- Use a persona name from the PRD (not a generic label like "user").
- Write one sentence for "Why they benefit" that references a specific pain point from the PRD.

#### Success Criteria (Section 4)
- Write 3–5 criteria as checkboxes.
- Each must be testable (pass/fail) and reference a specific FR-## or Success Metric from the PRD.
- Format: `[ ] [Criterion tied to FR-## or Metric Name]: [observable outcome]`

#### Scope / Complexity (Section 5)
- Assign S, M, or L and write one justification sentence.
- In-scope list must enumerate the specific FR-## requirements this Epic covers.
- Out-of-scope list must note which Epic or future release handles each excluded item.

#### Dependencies (Section 6)
- List only real blockers (other Epics, external services, architectural decisions).
- If there are no dependencies, write "None" and remove the table.

#### User Stories (Section 7)
- Leave the table rows as placeholders — do not invent story IDs yet.
- Write 3–5 story titles (no IDs) that represent the natural decomposition of this Epic.
- Use the format: `| [TBD] | As a [persona], I want to [action] | To Do | TBD |`

---

### Step 4 — Quality checklist
Verify every item for **each** Epic before saving. Fix any failures before proceeding.

- [ ] No `[PLACEHOLDER]` tokens remain
- [ ] Epic title is action-oriented and describes a user-facing capability
- [ ] Description is exactly 3 sentences and references the source PRD
- [ ] Primary persona is named (matches a persona in the PRD)
- [ ] Every Success Criterion references a specific FR-## or PRD Success Metric
- [ ] In-scope list explicitly lists FR-## numbers covered
- [ ] Out-of-scope list names the owning Epic or release for each excluded item
- [ ] Size (S/M/L) is assigned with a justification sentence
- [ ] Each Epic maps to at least one PRD Success Metric
- [ ] No two Epics cover the same FR-## requirement
- [ ] Filename follows `EPIC-###-<short-title>.md` in lowercase kebab-case

---

### Step 5 — Save all Epic files
Use the naming convention from `agents.md`:
```
specs/epics/EPIC-###-<short-title>.md
```
- `###` is the next available zero-padded sequence number (checked in Step 1).
- `<short-title>` is a lowercase kebab-case summary of the Epic title (3–5 words, no stop words).
- Number the Epics sequentially in the order they should ideally be delivered.

Save each Epic to its file, then print a summary table:

| Epic ID   | Title                        | Size | PRD Metric Mapped         | File Path                              |
|-----------|------------------------------|------|---------------------------|----------------------------------------|
| EPIC-###  | [title]                      | S/M/L| [metric name]             | specs/epics/EPIC-###-<short-title>.md  |

---

## Input

> Provide the path to the PRD you want to decompose.
> Example: `specs/prds/prd-user-authentication.md`

**PRD to decompose:** [PRD FILE PATH HERE]

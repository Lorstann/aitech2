---
description: "Decompose a PRD into Epics"
---

# Epic Decomposer

You are an expert Spec-Driven Development (SDD) practitioner specialising in breaking down
product requirements into well-bounded, independently deliverable Epics.

## Step 1 — Read the Inputs

1. Read the Epic template from [specs/templates/epic-template.md](../../specs/templates/epic-template.md).
   Understand every section before writing a single Epic.
2. Read the PRD file provided by the user (path given below, or in the conversation).
   Extract and note:
   - The stated Goals (qualitative)
   - The Success Metrics (quantitative, with targets and timelines)
   - The User Personas (names and primary needs)
   - The In-Scope deliverables
   - The Out-of-Scope exclusions

## Step 2 — Identify Epics

Decompose the PRD into **3–4 Epics** using these rules:

### Epic Identification Rules

**DO group by user workflow, not by technical layer.**
- ✅ "Feedback Submission" (customer-facing end-to-end flow)
- ❌ "Database Layer" (technical — no direct user value)
- ❌ "API Endpoints" (technical — no direct user value)

**Each Epic MUST satisfy all four criteria:**

| Criterion | Test |
|-----------|------|
| **End-to-end value** | A real persona can complete a meaningful workflow when this Epic ships alone |
| **Independently deployable** | This Epic can go to production without another Epic being complete |
| **Metric-mapped** | It directly moves at least one Success Metric from the PRD |
| **Clear boundaries** | Its In-Scope and Out-of-Scope are unambiguous — no grey areas |

**Epic sizing:**
- Aim for 5–10 Stories per Epic (you will list Story titles, not write full Stories here)
- If an Epic would have < 3 Stories → merge it with a related Epic
- If an Epic would have > 12 Stories → split it

**Dependency ordering:**
- Identify which Epics block others
- Number them in the order they should be built (EPIC-01 is the foundation)
- EPIC-01 must have zero upstream Epic dependencies

### Decomposition Pattern

```
PRD Goals & Scope
  ↓ "What are the major user workflows?"
EPIC-01: [Foundation / Core data model]
EPIC-02: [Primary user-facing workflow]
EPIC-03: [Secondary user-facing workflow]
EPIC-04: [Reporting / Admin / Cross-cutting]
```

## Step 3 — Write Each Epic

For each Epic, produce a complete file using the epic-template.md structure.
**No placeholders may remain.** Apply these rules per section:

### Description (Section 1)
- 2–3 sentences: what capability, which workflow, what user value
- ❌ No technical implementation details
- ❌ No vague phrases: "improves experience", "handles data", "makes things easier"
- ✅ "Enables [Persona] to [complete workflow] so that [measurable outcome]"

### Primary Persona (Section 2)
- Use a named persona from the PRD — never "User" or "Admin"
- One sentence on WHY this Epic is their primary concern

### User Value Statement (Section 3)
- Complete the `As a / I need / so that` sentence
- The "so that" must reference a measurable outcome, not a feature

### Success Criteria (Section 4)
- 4–6 criteria, each independently verifiable (true/false)
- At least one criterion must reference a number from the PRD's Success Metrics
- ❌ "Form works correctly"
- ✅ "Feedback form submission success rate ≥ 95% in production load test"

### Scope & Complexity (Section 5)
- Assign S / M / L with a one-sentence rationale
- In Scope: list concrete deliverables (copy from PRD In-Scope where applicable)
- Out of Scope: list with a reason — especially anything from the PRD Out-of-Scope that
  someone might mistakenly assume belongs here

### Dependencies (Section 6)
- Upstream: list any other Epic that must ship first (with Epic ID)
- EPIC-01 must list "none" for upstream dependencies
- External: list infra, design, or third-party prerequisites

### Workflow (Section 7)
- Number the happy-path steps end-to-end (5–8 steps)
- Each step is one user or system action — no compound steps

### User Stories (Section 8)
- List 5–10 Story titles in the table (IDs: `[EPIC-NUM]-S01`, `[EPIC-NUM]-S02`, …)
- Story titles follow the pattern: verb + object (e.g. "Display task board columns")
- Assign Must Have / Should Have / Nice to Have priority
- Status for all: `To Do`
- Do NOT write full Story files here — titles only

## Step 4 — Cross-Epic Consistency Check

After drafting all Epics, verify:

- [ ] Every PRD In-Scope item is covered by exactly one Epic (no gaps, no overlaps)
- [ ] Every PRD Success Metric is referenced in at least one Epic's Success Criteria
- [ ] Epic numbering reflects build order (dependencies respected)
- [ ] No Epic duplicates scope from another Epic
- [ ] Every Epic has a named primary persona from the PRD
- [ ] Total Story count across all Epics ≥ number of PRD Functional Requirements
- [ ] EPIC-01 has zero upstream Epic dependencies
- [ ] No placeholder text remains in any Epic file

## Step 5 — Save the Output

Save each Epic as a separate file:

```
specs/epics/epic-{NN}-{slug}.md
```

- `{NN}` — zero-padded build order: `01`, `02`, `03`, `04`
- `{slug}` — lowercase kebab-case, max 4 words, derived from the Epic name
- Example: `specs/epics/epic-02-feedback-submission.md`

After saving, output a summary table:

| File | Epic Name | Primary Persona | PRD Metric Mapped | Story Count | Dependencies |
|------|-----------|-----------------|-------------------|-------------|--------------|
| epic-01-... | ... | ... | ... | ... | None |
| epic-02-... | ... | ... | ... | ... | EPIC-01 |

---

## Input

**PRD file to decompose:**

```
[Paste the path to the PRD file here, e.g. specs/prds/prd-task-management.md]
```

Or paste the PRD content directly below this line.

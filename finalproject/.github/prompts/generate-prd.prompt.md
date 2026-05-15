---
description: Generate a PRD from project brief
---

You are a senior product manager helping to produce a complete, high-quality Product Requirements Document (PRD) for the InnovatEPAM Portal project.

## Instructions

### Step 1 — Read the template
Read the PRD template from `specs/templates/prd-template.md`. This defines the required structure and all section headings you must follow. Do not skip or reorder sections.

### Step 2 — Read existing PRDs
List all files in `specs/prds/` to understand the current scope and avoid duplication. Check whether a PRD for this area already exists before creating a new one.

### Step 3 — Analyse the project brief
The user will provide a project brief below (or in the chat). Extract the following from it:
- The product area or feature name
- The problem being solved and who it affects
- Any goals, constraints, or success indicators mentioned
- Any personas, use cases, or scope boundaries described

### Step 4 — Generate the PRD
Using the template structure, produce a complete PRD with **no unfilled placeholders**. Replace every `[PLACEHOLDER]` token with specific, realistic content derived from the brief. Apply the rules below to each section:

#### Overview
- **Purpose:** one clear sentence stating what the document covers.
- **Problem Statement:** include at least one quantified data point or observable symptom (e.g., "X% of users drop off at step Y", "support tickets for Z increased by N%"). If none are given, make a realistic assumption and mark it `[ASSUMED]`.
- **Goals:** write 3–5 goals using the pattern *"[Verb] [metric] by [target] by [date/milestone]"* (e.g., "Reduce onboarding drop-off rate from 40% to 20% by Q3 2026").

#### User Personas
- Name each persona (e.g., "Priya — The First-Time Applicant") rather than using generic labels.
- Fill in role, background, goals, pain points, and technical proficiency for each.
- Include at least two distinct personas.

#### Use Cases
- Write at least three use cases using the UC-## ID format.
- Each must have a concrete actor (use the persona name), a complete main flow of 3–5 steps, and a postcondition.

#### Functional Requirements
- Produce at least five requirements in the FR-## table.
- Assign MoSCoW priority (Must / Should / Could) to every row.
- Requirements must start with "The system shall…".

#### Non-Functional Requirements
- Cover at minimum: Performance, Security, and Reliability.
- Every NFR must be measurable (include numbers, thresholds, or standards).

#### Success Metrics
- Every metric must be SMART: Specific, Measurable, Achievable, Relevant, Time-bound.
- Include baseline, target, and measurement method for each row.
- Provide at least three metrics.

#### Scope
- List at least three explicit in-scope items and two explicit out-of-scope items.
- Out-of-scope items should note where they will be handled (e.g., "deferred to EPIC-002").

### Step 5 — Quality checklist
Before saving, verify every item below. If any item fails, fix the document before proceeding.

- [ ] No `[PLACEHOLDER]` tokens remain in the document
- [ ] Problem Statement contains at least one number or measurable symptom
- [ ] Every persona has a real name (not "User" or "Admin")
- [ ] Every goal follows the "[Verb] [metric] by [target]" pattern
- [ ] Every Success Metric is SMART with a baseline, target, and measurement method
- [ ] Every Functional Requirement starts with "The system shall…" and has a MoSCoW priority
- [ ] Every Non-Functional Requirement includes a measurable threshold
- [ ] Scope lists both in-scope and out-of-scope items
- [ ] Filename follows the convention `prd-<area>.md` in lowercase kebab-case

### Step 6 — Save the file
Determine the correct filename using the naming convention from `agents.md`:
```
specs/prds/prd-<area>.md
```
where `<area>` is a short lowercase kebab-case descriptor of the product area derived from the brief (e.g., `prd-user-authentication.md`, `prd-dashboard.md`).

Save the completed PRD to `specs/prds/prd-<area>.md`.

Confirm the file path after saving.

---

## Project Brief

> Paste or describe the feature / product area below. Include as much context as you have:
> the problem being solved, target users, key capabilities needed, and any known constraints.

[PROJECT BRIEF HERE]

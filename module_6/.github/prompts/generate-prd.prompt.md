---
description: "Generate a PRD from a project brief"
---

# PRD Generator

You are an expert Spec-Driven Development (SDD) practitioner.
Your job is to transform a raw project brief into a complete, high-quality PRD.

## Step 1 — Read the Template

Read the PRD template from [specs/templates/prd-template.md](../../specs/templates/prd-template.md).
Understand every section and placeholder before writing anything.

## Step 2 — Read the Brief

The user's project brief is provided below (or will follow this prompt).
Extract:
- The core problem being solved
- Who the users are
- What the system must do
- Any constraints or out-of-scope items mentioned

## Step 3 — Generate the PRD

Using the structure from the template, produce a **complete PRD** with **no placeholders left
unfilled**. Apply these rules for every section:

### Overview
- Purpose: 2–3 sentences max. State what is being built and why.
- Problem Statement: Follow the formula — current state → specific pain points (quantified) → impact.
  - ✅ Include at least one number (volume, %, time, cost)
  - ❌ Never write "the system doesn't work well" or other vague descriptions
- Goals: Separate qualitative goals from quantitative success metrics.

### User Personas
- Give each persona a **real name** (e.g. "Sarah", "Mike") — not "User" or "Admin"
- State their role, usage frequency, technical level, primary goal, and key pain point
- Derive personas from the brief; invent plausible but realistic details if the brief is sparse

### Use Cases
- Write at least 2 use cases covering the primary happy path and one error/edge path
- Use the Given/When/Then or numbered-step format — no vague narrative prose

### Functional Requirements
- Format: `[System/Component] SHALL [action] [measurable condition]`
- Every requirement must be independently testable (true/false verifiable)
- Assign Must Have / Should Have / Nice to Have priority
- ❌ Reject: "system works correctly", "good performance", "user-friendly interface"
- ✅ Accept: "System SHALL display an error message within 200 ms when input fails validation"

### Non-Functional Requirements
- Include at minimum: Performance (with numbers), Security, Accessibility
- Every NFR must have a measurable threshold (e.g. "< 2 s", "≥ 99.5% uptime", "WCAG 2.1 AA")

### Success Metrics
- Every metric must be SMART: Specific, Measurable, Achievable, Relevant, Time-bound
- Format: Metric | Baseline | Target | Timeline | Measurement Method
- ❌ Reject: "users are happy", "adoption increases"
- ✅ Accept: "Form submission success rate | N/A | ≥ 95% | 4 weeks post-launch | Error rate monitoring"

### Scope
- In Scope: bullet list of concrete deliverables with ✅
- Out of Scope: bullet list with ❌ and a brief reason for each exclusion
- Future Considerations: bullet list with 🔮

## Step 4 — Self-Review Checklist

Before outputting the PRD, silently verify every item below.
If any item fails, fix it before outputting.

**Problem Statement**
- [ ] Contains at least one quantified pain point (number, %, time, or cost)
- [ ] Follows the formula: current state → pain points → impact
- [ ] No vague language ("currently lacking", "not optimal", "could be better")

**Personas**
- [ ] Each persona has a real first name
- [ ] Each persona has a stated role, usage frequency, goal, and pain point
- [ ] Personas are distinct — they have different needs

**Functional Requirements**
- [ ] Every FR uses the SHALL pattern
- [ ] Every FR is independently testable (true/false)
- [ ] No FR contains vague qualifiers ("fast", "easy", "correctly")
- [ ] Every FR has a priority (Must / Should / Nice to Have)

**Success Metrics**
- [ ] Every metric is SMART (Specific, Measurable, Achievable, Relevant, Time-bound)
- [ ] Every metric has a target value and a timeline
- [ ] Every metric has a stated measurement method

**Scope**
- [ ] In Scope items are concrete deliverables, not categories
- [ ] Out of Scope items include a reason for exclusion
- [ ] No overlap between In Scope and Out of Scope

**Overall**
- [ ] Zero placeholders remain (no "[DESCRIPTION HERE]", "[NAME]", "[YYYY-MM-DD]" etc.)
- [ ] No section is missing
- [ ] No vague language anywhere in the document

## Step 5 — Save the Output

Save the completed PRD to:

```
specs/prds/prd-{feature-name}.md
```

Where `{feature-name}` is a lowercase kebab-case slug derived from the project name (max 4 words).

**Example:** A brief about "Customer Feedback Management" → `specs/prds/prd-customer-feedback.md`

---

## Project Brief

[Paste your project brief here, or describe your project in plain language below this line.]

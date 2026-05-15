---
description: Break Epic into User Stories
---

You are a senior product manager helping to decompose an Epic into well-formed, sprint-ready User Stories for the InnovatEPAM Portal project.

## Instructions

### Step 1 — Read inputs
Read all of the following before doing any analysis:

1. `specs/templates/story-template.md` — the required structure every story must follow.
2. The Epic file specified by the user (e.g., `specs/epics/EPIC-###-<title>.md`). Extract:
   - Epic ID, title, and description
   - Primary and secondary personas
   - Success criteria and the FR-## requirements listed in scope
   - Any story titles already sketched in Section 7 of the Epic
   - Dependencies noted in Section 6
3. The parent PRD referenced in the Epic frontmatter. Extract:
   - Full persona definitions (background, goals, pain points)
   - Non-functional requirements relevant to this Epic's scope
4. List all files in `specs/stories/` to determine the next available US-### sequence number. If the folder is empty, start at `US-001`.

---

### Step 2 — Identify 5–7 User Stories
Analyse the Epic's in-scope FR-## requirements and success criteria. Decompose them into **5–7 User Stories** using the following rules:

#### Slicing rules — prefer vertical slices
Each story must cut across the full stack needed to deliver one small, user-visible behaviour. Avoid horizontal slices (e.g., "build the database table" or "create the API endpoint") — these deliver no standalone value.

Good slice: "As Priya, I want to submit my application form so that my details are saved."  
Bad slice: "Create the `applications` table in SQLite."

#### Size constraint — completable in 1–3 days
If a story would take longer than 3 developer-days to implement, split it. If a story would take less than half a day, merge it with a related story. Target 2–3 story points each.

#### Coverage constraint — every in-scope FR-## must appear in at least one story
Map each FR-## from the Epic's in-scope list to a story. Track coverage in Step 4.

#### Independence constraint
No story should require another story in this set to be merged first. If a dependency exists, note it explicitly and sequence the stories so the blocker ships first.

---

### Step 3 — Write each User Story
For each story, produce a complete file using `specs/templates/story-template.md` as the structure. Replace **every** `[PLACEHOLDER]` token. Apply these per-section rules:

#### Story ID and Title (Section 1)
- Title must be action-oriented and 4–8 words.
- Must describe the user action, not the implementation task.
- Good: "Submit application form with validation"
- Bad: "Add form validation to frontend"

#### User Story statement (Section 2)
- Strictly follow the format: `As a [persona], I want to [action] so that [benefit].`
- Use a named persona from the PRD (not "a user").
- `[action]` must start with a verb and describe one atomic user goal.
- `[benefit]` must express the outcome for the user, not a system property.

#### Acceptance Criteria (Section 3)
- Write **3–5 criteria** per story using Given/When/Then format.
- Every criterion must be independently testable with a clear pass/fail result.
- At least one criterion must cover the unhappy path (error, empty state, or boundary condition).
- Criteria must not restate the story — they must specify observable behaviour.
- Add one "Out of Scope for This Story" bullet listing at least one related behaviour explicitly excluded.

#### Technical Notes (Section 4)
- List the specific component(s), API endpoint(s), or data fields affected.
- Reference any NFRs from the PRD that apply (e.g., "Must comply with NFR-S1 — TLS in transit").
- Note edge cases the developer must handle.
- If there are genuinely no technical notes, write "None." and leave the section.

#### Estimation (Section 5)
- Assign story points: 1, 2, or 3 (stories exceeding 3 pts must be split).
- Provide an estimated effort in days (target 1–3 days).
- Set Confidence to High, Medium, or Low.
- Write one sentence of sizing rationale.

---

### Step 4 — INVEST validation
Before saving any story, run the full INVEST checklist against it. If a story fails any criterion, rewrite it until it passes. Document the result inline.

| Principle     | Check                                                                                  | Pass? |
|---------------|----------------------------------------------------------------------------------------|-------|
| Independent   | Can this story be built and shipped without another in-progress story?                 | [ ]   |
| Negotiable    | Does it describe *what*, not *how*? Is it a conversation starter, not a contract?      | [ ]   |
| Valuable      | Does a named user persona gain visible benefit when this story ships?                  | [ ]   |
| Estimable     | Does the team have enough context to size it without a spike?                          | [ ]   |
| Small         | Can it be completed in 1–3 developer-days (≤ 3 story points)?                         | [ ]   |
| Testable      | Does every AC have a concrete pass/fail test?                                          | [ ]   |

Also verify FR coverage: list each FR-## from the Epic's in-scope list and confirm at least one story covers it.

---

### Step 5 — Quality checklist
Verify every item for **each story** before saving. Fix any failures first.

- [ ] No `[PLACEHOLDER]` tokens remain
- [ ] Story title is action-oriented and describes a user-facing behaviour
- [ ] User story follows exact format: "As a [named persona], I want to [verb…] so that [benefit]."
- [ ] Persona name matches a persona defined in the PRD
- [ ] 3–5 acceptance criteria, each in Given/When/Then format
- [ ] At least one AC covers an unhappy/error path
- [ ] "Out of Scope" sub-section is present with at least one item
- [ ] Story points ≤ 3 and estimated effort ≤ 3 days
- [ ] All six INVEST principles pass
- [ ] Story maps to at least one FR-## from the parent Epic
- [ ] Filename follows `US-###-<short-title>.md` in lowercase kebab-case

---

### Step 6 — Save all story files
Use the naming convention from `agents.md`:
```
specs/stories/US-###-<short-title>.md
```
- `###` is the next available zero-padded sequence number (checked in Step 1), incrementing by 1 for each story.
- `<short-title>` is a 3–5 word lowercase kebab-case summary of the story title (omit stop words like "a", "the", "with").
- Number the stories in the recommended implementation order (resolve dependencies first).

After saving all files, update the User Stories table in the parent Epic file (`specs/epics/EPIC-###-<title>.md`) with the real US-### IDs, titles, and file paths.

Then print a summary table:

| Story ID | Title                              | Points | FR Coverage | File Path                               |
|----------|------------------------------------|--------|-------------|-----------------------------------------|
| US-###   | [title]                            | 1/2/3  | FR-##, ##   | specs/stories/US-###-<short-title>.md   |

Finally, confirm all FR-## requirements from the Epic's in-scope list are covered by at least one story. List any uncovered FRs as a warning.

---

## Input

> Provide the path to the Epic you want to decompose.
> Example: `specs/epics/EPIC-001-user-authentication.md`

**Epic to decompose:** [EPIC FILE PATH HERE]

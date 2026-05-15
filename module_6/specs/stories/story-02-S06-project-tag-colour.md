# Story: Display Project Tag with Consistent Colour

> **Story ID:** 02-S06
> **Epic:** EPIC-02: Task Lifecycle (CRUD)
> **Status:** To Do
> **Sprint:** Backlog
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05

---

## 1. User Story

> **As** Alex,
> **I want** each project tag to always appear in the same colour across all task cards,
> **so that** I can instantly identify which project a task belongs to by colour without reading the tag text every time.

---

## 2. Acceptance Criteria

- [ ] **AC-01 (Happy path — tag rendered):** Given a task has the project tag "ClientA", when the board renders, then the task card displays a coloured label pill showing the text "ClientA".
- [ ] **AC-02 (Colour consistency within session):** Given two tasks both have the project tag "ClientA" and a third task has the tag "SideProject", when all three cards are visible on the board, then both "ClientA" cards display the same background colour and the "SideProject" card displays a visually distinct background colour.
- [ ] **AC-03 (Colour persistence across reload):** Given a task with tag "ClientA" is assigned colour `#4A90E2` (or whichever colour the algorithm produces), when the browser is hard-reloaded, then the "ClientA" tag still renders in the same colour — the colour does not change between sessions.
- [ ] **AC-04 (No tag = no label):** Given a task has no project tag (empty string or undefined), when the card renders, then no tag label element is present in the DOM for that card.
- [ ] **AC-05 (WCAG contrast):** Given any tag label is rendered, when the label background colour and text colour are measured, then the contrast ratio between the label text and its background is ≥ 4.5:1 (WCAG 2.1 AA for normal text).

---

## 3. Definition of Done

- [ ] All Acceptance Criteria verified via component tests
- [ ] Unit tests cover the colour-assignment utility: same input string always returns same colour; different strings return different colours (for the first 8 unique tags); empty/undefined returns null/undefined
- [ ] No new linter errors or TypeScript errors introduced
- [ ] Code reviewed and approved
- [ ] Accessibility checked: tag label has sufficient contrast (AC-05); tag text is not the only means of conveying project identity (colour is supplementary, not the sole indicator)
- [ ] Colour utility is a pure function in `src/utils/tagColour.ts` with its own unit test file

---

## 4. Technical Notes

### Relevant ADRs
- ADR for tag colour strategy should be written before this Story (see Epic Q-01) — the implementation approach below is a default recommendation, not a hard constraint

### Colour Strategy (recommended default — negotiable)
- Maintain a fixed palette of 8 visually distinct, WCAG-AA-compliant colour pairs (background + text)
- Assign colours by taking `hashCode(tagString) % palette.length` — this is deterministic and requires no stored mapping
- A simple hash: sum of char codes modulo palette length is sufficient for 8 slots
- The palette and hash function live in `src/utils/tagColour.ts`, exported as `getTagColour(tag: string): { background: string; text: string }`

### UI / UX Notes
- Tag label renders as a small pill/badge inside `TaskCard` — e.g. `<span className={styles.tagLabel} style={{ backgroundColor, color }}>ClientA</span>`
- If the palette approach is used, the background colours must be pre-validated for WCAG contrast against their paired text colours before shipping

### Security Considerations
- Tag text is rendered as a JSX text node inside the label — never `dangerouslySetInnerHTML`

---

## 5. Estimation

| Field | Value |
|-------|-------|
| **Story Points** | 2 |
| **Estimated Days** | 1 |
| **Complexity** | Low |
| **Risk** | Low |
| **Estimated by** | Team |
| **Estimation method** | Planning Poker |

**Notes:** Estimate assumes a fixed-palette hash approach. If a dynamic colour-picker or user-configurable palette is required, add 2 pts (out of current scope).

---

## 6. Dependencies

| ID | Depends On | Type | Status |
|----|-----------|------|--------|
| 02-S06 | 02-S01 — `TaskCard` component must exist to host the tag label | Story | Pending |
| 02-S06 | 02-S02 — Tasks with tags must be creatable before tag rendering can be tested end-to-end | Story | Pending |

---

## 8. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | Fixed-palette hash vs. user-assigned colour per tag — which approach? (Resolves Epic Q-01; hash is simpler and recommended for MVP) | Developer | Before sprint start | Pending |
| Q-02 | How many unique tag colours should the palette support before wrapping? (8 recommended for MVP — covers most single-developer use cases) | Developer | Before sprint start | Pending |

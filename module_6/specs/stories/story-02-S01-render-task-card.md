# Story: Render Task Card Component

> **Story ID:** 02-S01
> **Epic:** EPIC-02: Task Lifecycle (CRUD)
> **Status:** To Do
> **Sprint:** Backlog
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05

---

## 1. User Story

> **As** Jordan,
> **I want** to see each task displayed as a card with its title and project tag,
> **so that** I can scan my board at a glance and immediately understand what each task is and which project it belongs to.

---

## 2. Acceptance Criteria

- [ ] **AC-01 (Happy path):** Given a task with a title and a project tag exists in board state, when the board renders, then a card displays the task title as visible text and the project tag as a label beneath the title.
- [ ] **AC-02 (Happy path):** Given a task with a title but no project tag exists in board state, when the board renders, then a card displays only the task title with no tag area or empty label visible.
- [ ] **AC-03 (Actions):** Given a task card is rendered, when the user views the card, then an edit button (pencil icon or "Edit" label) and a delete button (trash icon or "Delete" label) are both visible on the card.
- [ ] **AC-04 (Edge case):** Given a task title is exactly 140 characters long, when the card renders, then the full title is displayed without truncation or overflow breaking the card layout.
- [ ] **AC-05 (Accessibility):** Given a task card is rendered, when inspected by a screen reader, then the card has `role="article"` or equivalent and its title is announced as the accessible name.

---

## 3. Definition of Done

- [ ] All Acceptance Criteria verified via component tests
- [ ] Unit tests written and passing (coverage ≥ 80% for `TaskCard` component)
- [ ] No new linter errors or TypeScript errors introduced
- [ ] Code reviewed and approved
- [ ] Accessibility checked: card is reachable by keyboard and announced correctly by screen reader
- [ ] `TaskCard` component is documented with JSDoc on its props interface

---

## 4. Technical Notes

### Relevant ADRs
- None yet — no ADR required for a pure display component

### UI / UX Notes
- Component lives at `src/components/TaskCard/index.tsx` with accompanying `TaskCard.module.css`
- Props interface `TaskCardProps` must be defined in the same file and use the `Task` type from `src/types/index.ts`
- Edit and delete buttons must be present in the DOM at all times (not hover-only) to remain keyboard-accessible
- No inline styles — all layout via `TaskCard.module.css`

### Security Considerations
- Render title and tag using JSX text nodes only — never `dangerouslySetInnerHTML` (NFR-04)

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

**Notes:** Pure display component with no state or event logic — straightforward to build and test.

---

## 6. Dependencies

| ID | Depends On | Type | Status |
|----|-----------|------|--------|
| 02-S01 | EPIC-01 complete — `Task` type defined in `src/types/index.ts`; board column components exist | Epic | Pending |

---

## 8. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | Should edit and delete buttons always be visible on the card, or only on hover/focus? (Accessibility requires always-visible or focus-visible.) | Developer | Before sprint start | Pending |

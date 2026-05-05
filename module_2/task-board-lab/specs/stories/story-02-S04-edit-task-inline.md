# Story: Edit Task Inline

> **Story ID:** 02-S04
> **Epic:** EPIC-02: Task Lifecycle (CRUD)
> **Status:** To Do
> **Sprint:** Backlog
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05

---

## 1. User Story

> **As** Alex,
> **I want** to edit a task's title and project tag directly on the card,
> **so that** I can keep my board accurate as requirements change without interrupting my workflow to navigate to a separate edit page.

---

## 2. Acceptance Criteria

- [ ] **AC-01 (Happy path — open):** Given a task card is visible on the board, when Alex double-clicks the card or clicks the edit button on the card, then an inline edit form appears in place of the card, pre-filled with the current title and current project tag (or empty tag field if none).
- [ ] **AC-02 (Happy path — save):** Given the inline edit form is open with the title changed to "Refactor auth module", when Alex presses Enter or clicks Save, then the card in the board updates immediately to display "Refactor auth module", the edit form closes, and the updated task is persisted to localStorage.
- [ ] **AC-03 (Cancel discards changes):** Given the inline edit form is open and Alex has changed the title to "some new value", when Alex presses Escape or clicks Cancel, then the form closes, the card still displays the original title (unchanged), and localStorage is not updated.
- [ ] **AC-04 (Persistence):** Given Alex has saved an edited task title "Updated title", when the browser page is hard-reloaded, then the task card displays "Updated title" — confirming the edit was persisted.
- [ ] **AC-05 (Validation in edit form):** Given the inline edit form is open and Alex clears the title field completely, when Alex clicks Save, then the inline error "Task title is required" appears and the form does not close.

---

## 3. Definition of Done

- [ ] All Acceptance Criteria verified via component tests
- [ ] Unit tests cover: open pre-filled with current values, save updates card + localStorage, cancel restores original, validation blocks empty save
- [ ] No new linter errors or TypeScript errors introduced
- [ ] Code reviewed and approved
- [ ] Accessibility checked: edit form fields have `<label>` elements; focus moves to title input when form opens; focus returns to the task card when form closes
- [ ] `storage.ts` update path covered by unit test (mock localStorage, assert updated payload)

---

## 4. Technical Notes

### Relevant ADRs
- None required

### Data Notes
- The edit operation updates the existing `Task` object in `BoardState` by ID — it must not create a duplicate or change the task's `id`, `status`, or column assignment
- All writes go through `storage.ts`

### UI / UX Notes
- The inline edit form replaces the card content in the DOM while editing (not a modal overlay)
- The edit form reuses the same validation rules as `02-S03`: title required, max 140 chars; tag max 20 chars
- Tag field: free-text input (per Epic Q-03 default assumption — update if question resolves differently)
- On open, focus is programmatically moved to the title input (`autoFocus` or `ref.focus()`)
- On close (save or cancel), focus is returned to the task card element

### Security Considerations
- Title and tag values must be rendered as JSX text nodes — never `dangerouslySetInnerHTML` (NFR-04)

---

## 5. Estimation

| Field | Value |
|-------|-------|
| **Story Points** | 3 |
| **Estimated Days** | 2 |
| **Complexity** | Medium |
| **Risk** | Low |
| **Estimated by** | Team |
| **Estimation method** | Planning Poker |

**Notes:** Estimate includes focus management (open + restore) and reusing validation from 02-S03. Assumes tag field is a plain text input (not a dropdown). Add 1 pt if autocomplete dropdown is required.

---

## 6. Dependencies

| ID | Depends On | Type | Status |
|----|-----------|------|--------|
| 02-S04 | 02-S01 — `TaskCard` component must exist as the host for the inline form | Story | Pending |
| 02-S04 | 02-S03 — Validation utility must exist to reuse in the edit form | Story | Pending |

---

## 8. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | Should the tag field in the edit form be a plain `<input>` or a dropdown of previously used tags? (Resolves Epic Q-03) | Developer | Before sprint start | Pending |
| Q-02 | Should double-clicking a card activate edit mode, or only the explicit edit button? (Double-click may conflict with text selection.) | Developer | Before sprint start | Pending |

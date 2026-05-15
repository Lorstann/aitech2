# Story: Delete Task with Confirmation

> **Story ID:** 02-S05
> **Epic:** EPIC-02: Task Lifecycle (CRUD)
> **Status:** To Do
> **Sprint:** Backlog
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05

---

## 1. User Story

> **As** Alex,
> **I want** to delete a task only after confirming my intent,
> **so that** I never lose a task by accidentally clicking the wrong button, and I have one clear chance to cancel before the data is gone.

---

## 2. Acceptance Criteria

- [ ] **AC-01 (Happy path — confirm):** Given a task card is visible on the board, when Alex clicks the delete button on the card, then a confirmation dialog appears with the exact message "Delete this task? This cannot be undone." and two action buttons: "Delete" (confirm) and "Cancel".
- [ ] **AC-02 (Confirm removes task):** Given the confirmation dialog is open, when Alex clicks "Delete", then the dialog closes, the task card is removed from the board immediately, and the column count badge decrements by 1.
- [ ] **AC-03 (Confirm persists removal):** Given Alex has confirmed deletion of a task, when the browser page is hard-reloaded, then the deleted task is no longer present on the board in any column.
- [ ] **AC-04 (Cancel preserves task):** Given the confirmation dialog is open, when Alex clicks "Cancel", then the dialog closes and the task card remains on the board unchanged — no state change occurs.
- [ ] **AC-05 (Escape cancels):** Given the confirmation dialog is open, when Alex presses Escape, then the dialog closes and the task remains on the board unchanged — identical outcome to clicking "Cancel".

---

## 3. Definition of Done

- [ ] All Acceptance Criteria verified via component tests
- [ ] Unit tests cover: dialog opens on delete click, confirm removes from state + localStorage, cancel leaves state unchanged, Escape closes dialog
- [ ] No new linter errors or TypeScript errors introduced
- [ ] Code reviewed and approved
- [ ] Accessibility checked: dialog has `role="dialog"` and `aria-modal="true"`; focus is trapped inside dialog while open; on close, focus returns to the task card that triggered the dialog (or next card if task was deleted)
- [ ] `storage.ts` delete path covered by unit test (mock localStorage, assert key removed from payload)

---

## 4. Technical Notes

### Relevant ADRs
- None required — native `<dialog>` element or a simple React conditional render is sufficient; no library needed

### Data Notes
- Deletion removes the `Task` object from `BoardState` by matching `task.id` — do not filter by title
- All writes go through `storage.ts`

### UI / UX Notes
- The confirmation dialog must display the exact string: `"Delete this task? This cannot be undone."` — tests will assert this text character-for-character
- Dialog component lives at `src/components/ConfirmDialog/index.tsx` (reusable for future use cases)
- Focus trap: while the dialog is open, `Tab` must cycle only between the "Delete" and "Cancel" buttons
- On confirm (task deleted): focus moves to the next task card in the same column, or the column header if the column is now empty
- On cancel: focus returns to the delete button on the task card

### Security Considerations
- Task title is shown in the dialog only if a preview is added in future — for now the dialog text is static and safe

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

**Notes:** The focus trap and focus-restoration logic is the only non-trivial part. Using the native `<dialog>` element simplifies this significantly.

---

## 6. Dependencies

| ID | Depends On | Type | Status |
|----|-----------|------|--------|
| 02-S05 | 02-S01 — `TaskCard` component must exist and expose a delete action affordance | Story | Pending |

---

## 8. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | Should the confirmation dialog show the task title (e.g. "Delete 'Fix login bug'? This cannot be undone.") for added clarity, or keep the static generic message? | Developer | Before sprint start | Pending |

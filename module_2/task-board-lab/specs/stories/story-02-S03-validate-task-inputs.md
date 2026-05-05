# Story: Validate Task Form Inputs

> **Story ID:** 02-S03
> **Epic:** EPIC-02: Task Lifecycle (CRUD)
> **Status:** To Do
> **Sprint:** Backlog
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05

---

## 1. User Story

> **As** Jordan,
> **I want** the task form to tell me immediately when my input is invalid,
> **so that** I never submit an unusable task and I know exactly what to fix without guessing.

---

## 2. Acceptance Criteria

- [ ] **AC-01 (Empty title):** Given the new-task form is open and the title field is empty, when Jordan clicks Submit (or presses Enter), then the form does not close, no task is created, and the inline error message "Task title is required" appears directly below the title field.
- [ ] **AC-02 (Title too long):** Given the title field contains 141 characters, when Jordan attempts to submit, then the inline error "Task title must be 140 characters or fewer" appears below the title field and no task is created.
- [ ] **AC-03 (Tag too long):** Given the tag field contains 21 characters, when Jordan attempts to submit, then the inline error "Project tag must be 20 characters or fewer" appears below the tag field and no task is created.
- [ ] **AC-04 (Error clears on correction):** Given an inline error is visible on the title field, when Jordan types a valid title (1–140 chars) into the field, then the error message disappears before the next submission attempt.
- [ ] **AC-05 (Valid submission clears all errors):** Given both title and tag fields have inline errors visible, when Jordan corrects both fields and submits successfully, then no error messages remain visible after the form closes.

---

## 3. Definition of Done

- [ ] All Acceptance Criteria verified via component tests (one test per AC)
- [ ] Unit tests cover all three invalid conditions (empty, title > 140, tag > 20) and the correction-clears-error behaviour
- [ ] No new linter errors or TypeScript errors introduced
- [ ] Code reviewed and approved
- [ ] Accessibility checked: error messages are associated with their fields via `aria-describedby`; errors are announced by screen readers without requiring a page reload
- [ ] Validation logic is a pure utility function in `src/utils/` with its own unit test file

---

## 4. Technical Notes

### Relevant ADRs
- None required

### UI / UX Notes
- Error messages appear inline immediately below the relevant input field — not in a toast or banner
- Exact error strings are mandated by PRD/Epic and must match character-for-character in tests:
  - Empty title: `"Task title is required"`
  - Title overflow: `"Task title must be 140 characters or fewer"`
  - Tag overflow: `"Project tag must be 20 characters or fewer"`
- Associate each error with its field: `<p id="title-error" role="alert">` + `aria-describedby="title-error"` on the input

### Performance Constraints
- Validation fires on submit only — not on every keystroke — to avoid noisy error states while the user is still typing
- Error clearing fires on `onChange` of the field that had the error (optimistic feedback on correction)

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

**Notes:** Validation logic is pure functions — easy to unit test in isolation. The main work is wiring error state into the form component from 02-S02.

---

## 6. Dependencies

| ID | Depends On | Type | Status |
|----|-----------|------|--------|
| 02-S03 | 02-S02 — `TaskForm` component must exist before validation can be layered onto it | Story | Pending |

---

## 8. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | Should the Submit button be disabled while the title field is empty, or should it remain enabled and show the error only on click? (Disabled = prevents one click; enabled = accessible to screen readers.) | Developer | Before sprint start | Pending |

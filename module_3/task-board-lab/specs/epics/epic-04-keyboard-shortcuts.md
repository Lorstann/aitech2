# Epic: Keyboard Shortcuts & Focus Management

> **Epic ID:** EPIC-04
> **Status:** Ready
> **PRD Reference:** [PRD: Personal Task Board](../prds/prd-task-board.md)
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05

---

## 1. Description

This Epic delivers the keyboard-first experience that distinguishes the Personal Task Board from
heavyweight SaaS tools. It implements the five global shortcuts (`N`, `E`, `Delete`, `Escape`,
`Enter`) that open and close forms and dialogs, plus `Tab` / `Shift+Tab` focus traversal across
task cards. Together these allow Alex — and any power user — to perform every primary board
action without touching the mouse, satisfying the PRD goal of "all primary interactions in ≤ 3
keystrokes".

---

## 2. Primary Persona

**Primary:** Alex — Alex's defining need is keyboard-first task management; this entire Epic
exists to serve Alex's preference for staying on the home row and avoiding context switches
between keyboard and mouse.

**Secondary (also impacted):**
- Jordan — benefits from `Escape` to cancel and `Enter` to confirm without hunting for buttons,
  even without adopting the full shortcut set

---

## 3. User Value Statement

> *"As **Alex**, I need **to create, edit, and delete tasks entirely from the keyboard**,
> so that **I never have to reach for the mouse during a triage session, keeping me in flow**."*

---

## 4. Success Criteria

- [ ] **SC-01:** Pressing `N` when no input element is focused opens the new-task form; the title field receives focus automatically
- [ ] **SC-02:** Pressing `E` when a task card is focused opens the inline edit form for that specific task; the title field receives focus automatically
- [ ] **SC-03:** Pressing `Delete` when a task card is focused opens the delete-confirmation dialog for that specific task
- [ ] **SC-04:** Pressing `Escape` in any open form or dialog closes it without saving any changes, and returns focus to the element that triggered it
- [ ] **SC-05:** `Tab` advances focus through task cards in left-to-right, top-to-bottom DOM reading order; `Shift+Tab` reverses; focus indicator is visible at all times (outline ≥ 2 px, WCAG AA contrast)

---

## 5. Scope & Complexity

### 5.1 Size Estimate

**Estimate:** [x] M — Medium

**Rationale:** Rated M because global keyboard event handling requires careful guard logic
(not firing when an input is focused), and focus management (trap, restore, ARIA) adds
non-trivial accessibility work across multiple components.

### 5.2 In Scope

- ✅ Global `keydown` listener for `N` — fires only when no `<input>`, `<textarea>`, or `<select>` is the active element
- ✅ Card-scoped `keydown` listener for `E` — fires when a task card or its child has focus
- ✅ Card-scoped `keydown` listener for `Delete` — fires when a task card or its child has focus
- ✅ `Escape` handler in every open form and dialog — closes without saving; restores focus to trigger element
- ✅ `Enter` handler in the new-task and edit forms — submits if validation passes (delegates to EPIC-02 validation)
- ✅ `Tab` / `Shift+Tab` traversal: task cards are focusable (`tabIndex={0}`); traversal follows DOM reading order
- ✅ Visible focus indicator on all interactive elements (outline ≥ 2 px, WCAG 2.1 AA contrast)
- ✅ Focus trap inside confirmation dialogs (Delete confirm) — Tab cannot escape the dialog while it is open
- ✅ Focus restoration after dialog/form close — focus returns to the card that triggered the action

### 5.3 Out of Scope

- ❌ `←` / `→` arrow keys for moving tasks between columns — covered in EPIC-03 (these are *move* operations, not *shortcut* operations)
- ❌ Global undo/redo (`Ctrl+Z` / `Ctrl+Y`) — out of PRD MVP scope (deferred to v2)
- ❌ Custom shortcut remapping — out of PRD scope
- ❌ `?` help overlay listing all shortcuts — not in PRD MVP; could be v2 Nice to Have

---

## 6. Dependencies

### 6.1 Upstream Dependencies (blockers — must be done first)

| ID | Dependency | Type | Owner | Status |
|----|------------|------|-------|--------|
| D-01 | EPIC-01 complete — board shell rendered; app entry point available for global event listener | Epic | Developer | Pending |
| D-02 | EPIC-02 complete — new-task form, edit form, and delete dialog components exist and accept programmatic open/focus | Epic | Developer | Pending |
| D-03 | EPIC-03 complete — task cards are rendered with `tabIndex={0}` and stable identifiers (shared work may be coordinated) | Epic | Developer | Pending |

### 6.2 Downstream Dependents (Epics that wait on THIS one)

- None — EPIC-04 is the final Epic in the build sequence

### 6.3 External Dependencies

- None — keyboard event handling and focus management are native browser APIs; no library required

---

## 7. Workflow

**`N` — Create new task:**
1. User is on the board with no input focused
2. User presses `N`; the new-task form opens (built in EPIC-02)
3. Focus moves to the title input field automatically
4. User types title, (optionally) tag, then presses `Enter` to save or `Escape` to cancel
5. On cancel or save, focus returns to the board (first task card in "To Do", or the column header)

**`E` — Edit focused task:**
1. User focuses a task card via `Tab` or mouse click
2. User presses `E`; the inline edit form for that card opens (built in EPIC-02)
3. Focus moves to the title input field pre-filled with current title
4. User edits and presses `Enter` to save or `Escape` to discard
5. On close, focus returns to the same task card

**`Delete` — Delete focused task:**
1. User focuses a task card and presses `Delete`
2. The delete-confirmation dialog opens (built in EPIC-02); focus moves to the "Confirm" button
3. Tab is trapped inside the dialog; user presses `Enter` to confirm or `Escape` to cancel
4. On cancel or confirm, focus returns to the next task card in the column, or the column header if no tasks remain

**`Tab` / `Shift+Tab` — Focus traversal:**
1. User presses `Tab` from any non-input context
2. Focus moves forward through task cards in DOM reading order (To Do column top-to-bottom, then In Progress, then Done)
3. `Shift+Tab` reverses the direction
4. Focus indicator (2 px outline) is visible on the active card at all times

---

## 8. User Stories

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| 04-S01 | Make task cards keyboard-focusable with visible focus indicator | Must Have | To Do |
| 04-S02 | Open new-task form with N shortcut | Must Have | To Do |
| 04-S03 | Open edit form with E shortcut on focused card | Should Have | To Do |
| 04-S04 | Trigger delete dialog with Delete shortcut on focused card | Should Have | To Do |
| 04-S05 | Close any open form or dialog with Escape | Must Have | To Do |
| 04-S06 | Trap focus inside confirmation dialogs and restore on close | Must Have | To Do |

---

## 9. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | Should `N` work from anywhere on the page, or only when the board itself is the active region (to avoid conflicts when browser DevTools are open)? | Developer | Before 04-S02 | Pending |
| Q-02 | Should the `Delete` key be guarded to require the card itself (not a child button) to be focused, to prevent accidental deletion when focus is on the delete icon button? | Developer | Before 04-S04 | Pending |

---

## 10. Notes & References

- **Related ADRs:** None required — no new libraries needed for this Epic
- **Related PRD sections:** §4.4 Keyboard Navigation (FR-14–FR-19), §5.4 Accessibility (NFR-09, NFR-10, NFR-11), §1.3 Goals ("keyboard-first interaction"), §3 UC-01 (keyboard triage workflow)
- **Additional context:** Global shortcuts (`N`) MUST check `document.activeElement` before firing — do not trigger when any `<input>`, `<textarea>`, or `<select>` is focused. This guard prevents `N` from typing into a field that happens to be open.

# Epic: Task Movement

> **Epic ID:** EPIC-03
> **Status:** Ready
> **PRD Reference:** [PRD: Personal Task Board](../prds/prd-task-board.md)
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05

---

## 1. Description

This Epic enables users to move tasks between the three Kanban columns via two co-equal
interaction paths: drag-and-drop with the mouse, and arrow-key movement with the keyboard.
Both paths must update the task's column assignment immediately, persist the change to
localStorage, and reflect the updated column count badges. The drag path must snap cards back to
their origin column if dropped outside a valid target.

---

## 2. Primary Persona

**Primary:** Jordan — Jordan's primary end-of-task action is dragging a card to "Done"; this
Epic is the moment of completion satisfaction in Jordan's daily workflow.

**Secondary (also impacted):**
- Alex — uses the `←` / `→` keyboard shortcuts to move tasks without touching the mouse, which
  is the keyboard-first workflow explicitly called out in the PRD goals

---

## 3. User Value Statement

> *"As **Jordan**, I need **to move tasks between columns by dragging them**,
> so that **I can update my workflow status in a single gesture without navigating menus or
> editing a field**."*

---

## 4. Success Criteria

- [ ] **SC-01:** A task card dragged from any column and dropped onto a different valid column moves to that column immediately; column count badges update within one render cycle
- [ ] **SC-02:** A task card dropped outside any column (invalid target) snaps back to its origin column with no state change
- [ ] **SC-03:** Drag-and-drop operations complete at ≥ 60 fps on Chrome and Firefox (latest) on a mid-range laptop with up to 50 cards on the board
- [ ] **SC-04:** A task card moved via `←` or `→` arrow keys shifts one column in the pressed direction; the task's new column is reflected in the UI within one render cycle
- [ ] **SC-05:** All task moves (drag or keyboard) are persisted to localStorage within 300 ms via `storage.ts`, verified by reading back the saved state

---

## 5. Scope & Complexity

### 5.1 Size Estimate

**Estimate:** [x] M — Medium

**Rationale:** Rated M because drag-and-drop requires a library choice (ADR-gated), ARIA
keyboard-alternative implementation, and snap-back logic, but the data model change itself
(update column field + save) is simple.

### 5.2 In Scope

- ✅ Drag-and-drop: task card is draggable; columns are drop targets
- ✅ Valid drop: task moves to target column; count badges update; state saved to localStorage
- ✅ Invalid drop (outside any column): card snaps back to original column; no state change
- ✅ Drag-over visual feedback: target column is visually highlighted while a card is dragged over it
- ✅ Keyboard movement: `←` key moves a focused task one column to the left; `→` moves it one column to the right
- ✅ Boundary enforcement: `←` on a task in "To Do" is a no-op; `→` on a task in "Done" is a no-op
- ✅ ARIA live region announces column change to screen readers (e.g. "Task moved to In Progress")

### 5.3 Out of Scope

- ❌ Drag-to-reorder within a single column — column order is append-only in v1 (deferred to v2)
- ❌ Touch drag-and-drop on mobile — keyboard alternative satisfies accessibility; native mobile deferred
- ❌ Undo of a move — out of PRD MVP scope (deferred to v2)
- ❌ Opening/closing forms via keyboard — covered in EPIC-04
- ❌ `Tab` / `Shift+Tab` focus navigation between cards — covered in EPIC-04

---

## 6. Dependencies

### 6.1 Upstream Dependencies (blockers — must be done first)

| ID | Dependency | Type | Owner | Status |
|----|------------|------|-------|--------|
| D-01 | EPIC-01 complete — board columns rendered as drop targets; `storage.ts` available | Epic | Developer | Pending |
| D-02 | EPIC-02 complete — task cards rendered on the board with stable IDs | Epic | Developer | Pending |
| D-03 | ADR for drag-and-drop library choice written and accepted | ADR | Developer | Pending |

### 6.2 Downstream Dependents (Epics that wait on THIS one)

- EPIC-04: Keyboard Shortcuts — the `←` / `→` movement keys in EPIC-04 depend on the column-move logic built here (or the two Epics share the move utility function)

### 6.3 External Dependencies

- Drag-and-drop library (e.g. `@dnd-kit/core` or `react-beautiful-dnd`) — version must be pinned; choice requires ADR before development starts

---

## 7. Workflow

**Drag-and-drop path:**
1. User presses and holds a task card; the card is lifted and a drag ghost appears
2. User drags the ghost over a target column; the column highlights to indicate a valid drop zone
3. User releases the card over the target column; the task moves to that column
4. Column count badges for both source and target columns update immediately
5. Updated `BoardState` is saved to localStorage via `storage.ts` within 300 ms
6. If the user drops outside any column, the card animates back to its original position; no state change

**Keyboard movement path:**
1. User focuses a task card via `Tab` (EPIC-04) or mouse click
2. User presses `→`; if the task is not already in "Done", it moves one column to the right
3. User presses `←`; if the task is not already in "To Do", it moves one column to the left
4. Card visually moves to the new column; count badges update; focus follows the card
5. An ARIA live region announces "Task moved to [column name]"
6. Updated `BoardState` is saved to localStorage via `storage.ts` within 300 ms

---

## 8. User Stories

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| 03-S01 | Make task cards draggable between columns | Must Have | To Do |
| 03-S02 | Highlight drop target column during drag | Should Have | To Do |
| 03-S03 | Snap card back on invalid drop | Must Have | To Do |
| 03-S04 | Move task via left/right arrow keys | Must Have | To Do |
| 03-S05 | Announce column change to screen readers via ARIA live region | Must Have | To Do |

---

## 9. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | Which drag-and-drop library to use — `@dnd-kit/core` (modern, accessible) vs `react-beautiful-dnd` (popular but less maintained)? | Developer | Before 03-S01 | Pending — requires ADR |
| Q-02 | Should the keyboard `←`/`→` movement be handled in this Epic's move utility, or re-exported from it for EPIC-04 to consume? | Developer | Before 03-S04 | Pending |
| Q-03 | What visual treatment for the drag ghost — clone of the card at reduced opacity, or a simplified title-only chip? | Developer | Before 03-S01 | Pending |

---

## 10. Notes & References

- **Related ADRs:** ADR for drag-and-drop library is a hard blocker for 03-S01 — write it first
- **Related PRD sections:** §4.2 Task Management (FR-09, FR-10), §5.1 Performance (NFR-03 — 60 fps), §5.4 Accessibility (NFR-09, NFR-10), §3 UC-02 Drag to Done
- **Additional context:** The keyboard `←`/`→` movement (FR-10) is placed in this Epic (not EPIC-04) because it is semantically a *move* operation, not a *shortcut* operation. EPIC-04 handles form-opening shortcuts (N, E, Delete, Escape) and focus traversal (Tab).

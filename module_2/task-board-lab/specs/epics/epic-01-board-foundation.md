# Epic: Board Foundation & Persistence

> **Epic ID:** EPIC-01
> **Status:** Ready
> **PRD Reference:** [PRD: Personal Task Board](../prds/prd-task-board.md)
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05

---

## 1. Description

This Epic establishes the structural foundation of the task board: rendering the three Kanban
columns, loading persisted state from localStorage on startup, and saving all board mutations back
to localStorage within 300 ms. It also covers the localStorage service abstraction, error
handling when storage writes fail, and the empty-state experience for new users. Every other Epic
depends on this one — nothing can be built without the board shell and its persistence layer.

---

## 2. Primary Persona

**Primary:** Alex — Alex opens the board at the start of every work session and needs it to
render in under 1 second with all yesterday's tasks intact, with zero setup or configuration.

**Secondary (also impacted):**
- Jordan — benefits from instant load and reliable persistence without needing to understand how it works

---

## 3. User Value Statement

> *"As **Alex**, I need **a board that loads instantly with all my tasks from my last session**,
> so that **I can start triaging work within 10 seconds of opening the app, every single day**."*

---

## 4. Success Criteria

- [ ] **SC-01:** Three columns labelled exactly "To Do", "In Progress", and "Done" render on initial page load in < 1 000 ms on a laptop with ≥ 4 GB RAM (measured by Lighthouse and manual timing)
- [ ] **SC-02:** All tasks present in localStorage are displayed in the correct columns within 500 ms of page load with zero data loss after a hard browser refresh
- [ ] **SC-03:** Any board mutation (add, edit, move, delete) is written to localStorage within 300 ms, verified by reading back and asserting equality
- [ ] **SC-04:** When `localStorage.setItem` throws a `QuotaExceededError`, a non-blocking banner reading "Could not save — localStorage may be full" appears within 500 ms
- [ ] **SC-05:** Each column displays a count badge showing the exact number of tasks in that column, updating immediately after every mutation

---

## 5. Scope & Complexity

### 5.1 Size Estimate

**Estimate:** [x] M — Medium

**Rationale:** Rated M because it spans both the UI shell (React components) and the
`storage.ts` service with error handling, but has no external dependencies and the domain
(render + localStorage read/write) is fully understood.

### 5.2 In Scope

- ✅ Three-column board layout with "To Do", "In Progress", "Done" column headers
- ✅ Column task-count badge (updates reactively on every mutation)
- ✅ Empty-state message per column: "No tasks yet — press N to add one"
- ✅ `src/services/storage.ts` — all localStorage reads and writes; key namespace `taskboard:*`
- ✅ Load and deserialise full board state from localStorage on app initialisation
- ✅ Save and serialise full board state to localStorage on every mutation (≤ 300 ms)
- ✅ Non-blocking error banner on `QuotaExceededError` during save
- ✅ Shared TypeScript types: `Task`, `TaskStatus`, `BoardState` in `src/types/index.ts`

### 5.3 Out of Scope

- ❌ Creating, editing, or deleting tasks — covered in EPIC-02
- ❌ Drag-and-drop or keyboard task movement — covered in EPIC-03
- ❌ Keyboard shortcuts (N, E, Delete, Escape) — covered in EPIC-04
- ❌ Project tag colour assignment — covered in EPIC-02
- ❌ Multi-board support — out of PRD scope (v2)
- ❌ Data export / import — out of PRD scope (v2)

---

## 6. Dependencies

### 6.1 Upstream Dependencies (blockers — must be done first)

| ID | Dependency | Type | Owner | Status |
|----|------------|------|-------|--------|
| D-01 | Vite + React 18 + TypeScript project scaffold initialised | Infrastructure | Developer | Done |
| D-02 | AGENTS.md coding conventions agreed | Convention | Developer | Done |

### 6.2 Downstream Dependents (Epics that wait on THIS one)

- EPIC-02: Task Lifecycle — needs `BoardState`, `Task` types, `storage.ts`, and column components to render tasks into
- EPIC-03: Task Movement — needs board columns as drag-and-drop targets and `storage.ts` to persist moves
- EPIC-04: Keyboard Shortcuts — needs the board shell to exist before shortcuts can act on it

### 6.3 External Dependencies

- None — all work is local to the browser with no third-party services

---

## 7. Workflow

1. User opens the app URL in the browser
2. React app bootstraps; `storage.ts` reads the `taskboard:board` key from localStorage
3. If the key exists, the stored JSON is deserialised into `BoardState` and passed to the board component
4. If the key is missing or malformed, an empty `BoardState` is used (no error shown to user)
5. The three column components render with tasks in the correct columns and count badges updated
6. If all columns are empty, each column displays the empty-state message
7. On any subsequent mutation (handled by other Epics), the updated `BoardState` is serialised and written back to localStorage via `storage.ts`
8. If the write throws `QuotaExceededError`, the error banner appears; the in-memory state is unaffected

---

## 8. User Stories

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| 01-S01 | Define core TypeScript types (Task, TaskStatus, BoardState) | Must Have | To Do |
| 01-S02 | Implement localStorage storage service | Must Have | To Do |
| 01-S03 | Render three-column board layout | Must Have | To Do |
| 01-S04 | Load and display board state from localStorage on startup | Must Have | To Do |
| 01-S05 | Display column task-count badges | Must Have | To Do |
| 01-S06 | Show empty-state message when a column has no tasks | Should Have | To Do |
| 01-S07 | Display error banner on localStorage write failure | Should Have | To Do |

---

## 9. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | Should a malformed localStorage payload silently reset to empty state, or show a recoverable error to the user? | Developer | Before 01-S04 | Pending |
| Q-02 | Should the board state be stored as one JSON blob under `taskboard:board`, or as individual keys per task? | Developer | Before 01-S02 | Pending |

---

## 10. Notes & References

- **Related ADRs:** None yet — ADR for localStorage schema shape should be written before 01-S02
- **Related PRD sections:** §4.1 Board Display, §4.3 Persistence, §5.1 Performance, §5.2 Security (NFR-06 key namespace)
- **Additional context:** All localStorage access MUST go through `src/services/storage.ts` — direct calls to `localStorage` in components or hooks are prohibited per AGENTS.md

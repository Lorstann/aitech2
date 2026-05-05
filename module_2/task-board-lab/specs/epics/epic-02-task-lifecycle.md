# Epic: Task Lifecycle (CRUD)

> **Epic ID:** EPIC-02
> **Status:** Ready — all Stories written (2026-05-05)
> **PRD Reference:** [PRD: Personal Task Board](../prds/prd-task-board.md)
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05

---

## 1. Description

This Epic covers the complete task lifecycle: creating a new task with a title and optional
project tag, editing an existing task inline, and deleting a task with a confirmation dialog. It
also establishes the project-tag system — rendering a coloured label on each card and assigning
a consistent colour to each unique tag string. Together these capabilities give both Alex and
Jordan full control over the content of the board.

---

## 2. Primary Persona

**Primary:** Jordan — Jordan's core workflow is adding tasks quickly, seeing them on the board,
and marking them done; every action in this Epic is a direct step in that workflow.

**Secondary (also impacted):**
- Alex — uses edit and delete heavily to maintain a clean, up-to-date board across multiple projects

---

## 3. User Value Statement

> *"As **Jordan**, I need **to create, update, and remove tasks with minimal friction**,
> so that **my board always reflects my actual work without me having to fight the tool**."*

---

## 4. Success Criteria

- [ ] **SC-01:** A new task with a non-empty title (max 140 chars) and optional tag (max 20 chars) can be created and appears in the "To Do" column within 500 ms of form submission
- [ ] **SC-02:** Submitting the new-task form with an empty title field displays the inline error "Task title is required" and does not create a task
- [ ] **SC-03:** An existing task's title and tag can be edited inline; the card reflects the updated values immediately after saving, with no page reload
- [ ] **SC-04:** A delete action always presents the confirmation message "Delete this task? This cannot be undone." before removing the task; cancelling leaves the task unchanged
- [ ] **SC-05:** Each unique project tag string renders with a consistent colour label across all cards — the same tag always gets the same colour within a session and after reload

---

## 5. Scope & Complexity

### 5.1 Size Estimate

**Estimate:** [x] M — Medium

**Rationale:** Rated M because it involves 3 distinct interaction flows (create, edit, delete)
plus the tag colour system, each with their own form states and validation rules, but all data
stays local with no async operations.

### 5.2 In Scope

- ✅ New-task form: title input (required, max 140 chars), project tag input (optional, max 20 chars), submit and cancel actions
- ✅ Client-side validation: block submission on empty title; display "Task title is required" inline
- ✅ Task card component: displays title, project tag label (if set), and action affordances (edit, delete)
- ✅ Inline edit form: pre-filled with current title and tag; confirm (Enter) and cancel (Escape) actions
- ✅ Delete confirmation dialog with exact text: "Delete this task? This cannot be undone."
- ✅ Project tag colour system: deterministic colour assignment per unique tag string; consistent across reload
- ✅ All mutations persisted to localStorage via `storage.ts` (inherited from EPIC-01)

### 5.3 Out of Scope

- ❌ Opening the new-task form via the `N` keyboard shortcut — covered in EPIC-04
- ❌ Opening the edit form via the `E` keyboard shortcut — covered in EPIC-04
- ❌ Triggering delete via the `Delete` keyboard shortcut — covered in EPIC-04
- ❌ Moving tasks between columns — covered in EPIC-03
- ❌ Task filtering by project tag — out of PRD MVP scope (FR-22 is Nice to Have, deferred to v2)
- ❌ Due dates, priorities, or sub-tasks — out of PRD scope

---

## 6. Dependencies

### 6.1 Upstream Dependencies (blockers — must be done first)

| ID | Dependency | Type | Owner | Status |
|----|------------|------|-------|--------|
| D-01 | EPIC-01 complete — `Task`, `BoardState` types defined; `storage.ts` implemented; board columns rendered | Epic | Developer | Pending |

### 6.2 Downstream Dependents (Epics that wait on THIS one)

- EPIC-03: Task Movement — needs tasks to exist on the board before they can be dragged or moved
- EPIC-04: Keyboard Shortcuts — `N`, `E`, `Delete` shortcuts trigger flows built in this Epic

### 6.3 External Dependencies

- None — no third-party form or dialog libraries required (per AGENTS.md, new dependencies need an ADR)

---

## 7. Workflow

**Create task:**
1. User opens the new-task form (click button or keyboard shortcut from EPIC-04)
2. User types a task title (required) and optionally a project tag
3. If title is empty on submit, inline error "Task title is required" appears; form stays open
4. If title is valid, the task is appended to the "To Do" column and the form closes
5. Board state is saved to localStorage via `storage.ts`

**Edit task:**
1. User activates edit mode on a task card (double-click or keyboard shortcut from EPIC-04)
2. An inline form appears pre-filled with the current title and tag
3. User modifies values and presses Enter (or clicks Save)
4. Card updates in place; updated state saved to localStorage
5. If user presses Escape, all changes are discarded and the card reverts

**Delete task:**
1. User clicks the delete icon on a task card (or uses keyboard shortcut from EPIC-04)
2. Confirmation dialog appears: "Delete this task? This cannot be undone."
3. User confirms → task removed from board and from localStorage
4. User cancels → no change; dialog closes

---

## 8. User Stories

| Story ID | Title | Priority | Status |
|----------|-------|----------|--------|
| 02-S01 | Render task card component | Must Have | To Do |
| 02-S02 | Create new task via form | Must Have | To Do |
| 02-S03 | Validate task form inputs | Must Have | To Do |
| 02-S04 | Edit task inline | Must Have | To Do |
| 02-S05 | Delete task with confirmation | Must Have | To Do |
| 02-S06 | Display project tag with consistent colour on task card | Should Have | To Do |

---

## 9. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | How should tag colours be assigned — a fixed palette of N colours cycled by insertion order, or a deterministic hash of the tag string? | Developer | Before 02-S06 | Pending |
| Q-02 | Should the new-task form open as a modal dialog, an inline form at the top of the "To Do" column, or a slide-in panel? | Developer | Before 02-S02 | Pending |
| Q-03 | When editing a task, should the tag field be a free-text input or a dropdown of previously used tags? | Developer | Before 02-S04 | Pending |

---

## 10. Notes & References

- **Related ADRs:** None yet — ADR for tag colour strategy recommended before 02-S06
- **Related PRD sections:** §4.2 Task Management (FR-05–FR-08), §4.5 Project Tagging (FR-20–FR-21), §3 UC-03 Edit, §3 UC-04 Delete
- **Additional context:** All inputs must be sanitised before rendering (NFR-04) — use React's default JSX escaping; never use `dangerouslySetInnerHTML`

---
description: "Task list for Epic 02 — Task Lifecycle (CRUD)"
---

# Tasks: Task Lifecycle (CRUD)

**Input**: `specs/task-lifecycle/spec.md` · `specs/task-lifecycle/plan.md`
**Stories**: 02-S01 (US1) · 02-S02 (US2) · 02-S03 (US3) · 02-S04 (US4) · 02-S05 (US5) · 02-S06 (US6)
**Testing approach**: TDD per Constitution §1 — tests written and confirmed RED before any implementation code

## Format: `[ID] [P?] [Story] Description with file path`

- **[P]**: Parallelisable (different files, no pending dependencies)
- **[Story]**: Which user story this task belongs to
- All test tasks MUST be written and confirmed failing before the paired implementation task begins

## Dependencies (story completion order)

```
Phase 1 (Setup)
  └─► Phase 2 (Foundational types + test-utils)
        ├─► Phase 3 (US1 TaskCard)  ──────────────────────┐
        ├─► Phase 5 (US3 Validation – pure util, parallel) │
        ├─► Phase 8 (US6 Tag colour – pure util, parallel) │
        │                                                  │
        │   Phase 3 complete ──────────────────────────────┤
        │         ├─► Phase 4 (US2 Create form)            │
        │         ├─► Phase 6 (US4 Edit inline)            │
        │         └─► Phase 7 (US5 Delete + dialog)        │
        └─► Phase 9 (Polish / quality gates) ◄─────────────┘
```

## Parallel execution examples

- T005 (US1 tests) + T011 (US3 tests) + T021 (US6 tests) — all write different files
- T007 (TaskCard CSS) + T010 (TaskForm CSS) + T019 (ConfirmDialog CSS) — pure styling
- T024 (lint) + T025 (coverage) run after all implementation tasks complete

---

## Phase 1: Setup (Shared Test Infrastructure)

**Purpose**: Create the test-utility files required by every subsequent story.
These MUST exist before any test task begins.

- [ ] T001 Create canonical localStorage Fake in `src/test-utils/localStorageMock.ts` (Constitution §6 pattern: IIFE with `getItem`, `setItem`, `removeItem`, `clear`)
- [ ] T002 Create test factory helpers in `src/test-utils/factories.ts`: `createTestTask(overrides?)` returning a valid `Task`; `createTestBoard(columnCount?)` returning a valid `BoardState`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Types and storage operations that every story depends on.

- [ ] T003 Verify or extend `src/types/index.ts`: ensure `Task` interface has `id`, `title`, `status`, `tag?`, `createdAt` fields; add `TaskStatus = 'todo' | 'inProgress' | 'done'` if absent
- [ ] T004 Verify or extend `src/services/storage.ts`: ensure it exports `getTasks()`, `saveTask(task)`, `updateTask(task)`, `deleteTask(id)` — all reading/writing the same localStorage key constant

---

## Phase 3: User Story 1 – Render Task Card (P1)

**Story goal**: A pure display component that shows a task's title, optional tag, edit button, and delete button.
**Independent test**: `render(<TaskCard task={createTestTask()} ... />)` in RTL — no board, no storage.

### Tests (write first — must be RED before T006)

- [ ] T005 [P] [US1] Write `src/components/TaskCard/TaskCard.test.tsx` with tests for all 5 ACs:
  - `it('should display title and tag label when task has both')`
  - `it('should not render tag element when task has no tag')`
  - `it('should show edit and delete buttons at all times without hover')`
  - `it('should display full 140-character title without truncation or layout overflow')`
  - `it('should have role="article" and announce title as accessible name')`

### Implementation

- [ ] T006 [US1] Create `src/components/TaskCard/index.tsx`: `TaskCardProps` interface with `task: Task`, `onEdit`, `onDelete` callbacks; render title, conditional tag pill, edit and delete buttons; `role="article"` on wrapper; JSX text nodes only (no `dangerouslySetInnerHTML`)
- [ ] T007 [P] [US1] Create `src/components/TaskCard/TaskCard.module.css` with layout styles for card, tag pill, and action buttons

---

## Phase 4: User Story 2 – Create New Task via Form (P1)

**Story goal**: A form component that creates a task, appends it to "To Do", persists to storage, and clears on cancel.
**Independent test**: Render `<TaskForm />` with board context; fill + submit → assert card in To Do; reload state from storage mock → assert persists.

**Prerequisite**: T006 (TaskCard) must be complete.

### Tests (write first — must be RED before T009)

- [ ] T008 [US2] Write `src/components/TaskForm/TaskForm.test.tsx` with tests for all 5 ACs:
  - `it('should add task card to To Do column within 500ms when valid title submitted')`
  - `it('should display both title and tag on new card when tag is provided')`
  - `it('should persist new task to localStorage on form submit')`
  - `it('should close form without creating task when Cancel is clicked')`
  - `it('should open form with focus on title input when Add task button clicked')`

### Implementation

- [ ] T009 [US2] Create `src/components/TaskForm/index.tsx`: title `<input>` + tag `<input>` with explicit `<label>` elements; Submit and Cancel buttons; on Submit call `saveTask()` via storage service and update board state; assign `crypto.randomUUID()` as task `id`; initial `status: 'todo'`
- [ ] T010 [P] [US2] Create `src/components/TaskForm/TaskForm.module.css`

---

## Phase 5: User Story 3 – Validate Task Form Inputs (P2)

**Story goal**: A pure validation utility and inline error display wired into the task form.
**Independent test**: Call `validateTaskInputs({...})` directly — no rendering required.

**Note**: Pure utility tests (T011–T012) can begin in parallel with Phase 3.

### Tests (write first — must be RED before T012)

- [ ] T011 [P] [US3] Write `src/utils/validateTaskInputs.test.ts` with tests for all 5 ACs:
  - `it('should return title error "Task title is required" when title is empty string')`
  - `it('should return title error "Task title must be 140 characters or fewer" when title has 141 chars')`
  - `it('should return tag error "Project tag must be 20 characters or fewer" when tag has 21 chars')`
  - `it('should return no title error when title has exactly 140 characters')`
  - `it('should return no errors when title is valid and tag is empty')`

### Implementation

- [ ] T012 [P] [US3] Create `src/utils/validateTaskInputs.ts`: pure function `validateTaskInputs(inputs: { title: string; tag: string }): { titleError?: string; tagError?: string }` with the three exact error strings mandated by the ACs
- [ ] T013 [US3] Wire `validateTaskInputs` into `TaskForm`: call on Submit; display errors as `<p role="alert" id="[field]-error">` below each field; link via `aria-describedby`; clear field error on that field's `onChange`

---

## Phase 6: User Story 4 – Edit Task Inline (P2)

**Story goal**: Clicking the edit button on a TaskCard replaces the card with a pre-filled inline form; save updates card and storage; cancel restores original.
**Independent test**: Render TaskCard, click edit → assert inline form with current values; save → assert updated card + localStorage; Escape → assert original card.

**Prerequisite**: T006 (TaskCard), T012 (validateTaskInputs) must be complete.

### Tests (write first — must be RED before T015)

- [ ] T014 [US4] Write `src/features/task-lifecycle/TaskLifecycle.test.tsx` with tests for all 5 ACs:
  - `it('should show inline edit form pre-filled with current title and tag when edit button clicked')`
  - `it('should update card display and localStorage when valid new title is saved')`
  - `it('should discard changes and show original title when Escape is pressed')`
  - `it('should persist updated title in localStorage after simulated page reload')`
  - `it('should show "Task title is required" error and keep form open when title is cleared and Save clicked')`

### Implementation

- [ ] T015 [US4] Extend `src/components/TaskCard/index.tsx` with inline edit mode: controlled `isEditing` state; when editing, render pre-filled title and tag inputs with Save/Cancel; on Save call `updateTask()` via storage service; on Cancel restore original values; reuse `validateTaskInputs` for Save validation; move focus to title input on open, back to card on close
- [ ] T016 [US4] Wire `updateTask(task)` in `src/services/storage.ts` if not yet present; verify unit test in `storage.test.ts` covers update path

---

## Phase 7: User Story 5 – Delete Task with Confirmation (P2)

**Story goal**: Clicking the delete button shows a reusable confirmation dialog; confirming removes the task from state and storage; cancelling or Escape leaves the task unchanged.
**Independent test**: Render TaskCard, click delete → assert dialog text; click Delete → assert card removed + localStorage updated; click Cancel → assert card still present.

**Prerequisite**: T006 (TaskCard) must be complete.

### Tests (write first — must be RED before T018)

- [ ] T017 [US5] Write `src/components/ConfirmDialog/ConfirmDialog.test.tsx` with tests for all 5 ACs:
  - `it('should display exact text "Delete this task? This cannot be undone." when delete button clicked')`
  - `it('should remove task card and update localStorage when Delete is confirmed')`
  - `it('should decrement column task count by 1 when Delete is confirmed')`
  - `it('should keep task in board and localStorage unchanged when Cancel is clicked')`
  - `it('should close dialog and leave task unchanged when Escape is pressed')`

### Implementation

- [ ] T018 [US5] Create `src/components/ConfirmDialog/index.tsx`: `ConfirmDialogProps` with `message`, `onConfirm`, `onCancel`; render `<dialog role="dialog" aria-modal="true">`; focus trap cycling between Confirm and Cancel buttons; Escape key calls `onCancel`; static message text matches AC exactly
- [ ] T019 [P] [US5] Create `src/components/ConfirmDialog/ConfirmDialog.module.css`
- [ ] T020 [US5] Wire delete button in `TaskCard` to open `ConfirmDialog`; on confirm call `deleteTask(task.id)` via storage service and remove task from board state; return focus to next card (or column header) on confirm, back to delete button on cancel

---

## Phase 8: User Story 6 – Project Tag Colour (P3)

**Story goal**: A pure deterministic colour-assignment utility; `TaskCard` renders the tag as a coloured pill using the utility's output.
**Independent test**: Call `getTagColour('ClientA')` twice → same result; different strings → different colours; empty string → null; all palette pairs pass WCAG 4.5:1 contrast.

**Note**: Pure utility tests (T021–T022) can begin in parallel with Phase 3.
**Prerequisite for T023**: T006 (TaskCard) must be complete.

### Tests (write first — must be RED before T022)

- [ ] T021 [P] [US6] Write `src/utils/tagColour.test.ts` with tests for all 5 ACs:
  - `it('should return the same colour object on repeated calls with the same tag string')`
  - `it('should return visually distinct colours for two different tag strings')`
  - `it('should return null or undefined when tag is empty string or undefined')`
  - `it('should be deterministic — same result when called in any order or session')`
  - `it('should have contrast ratio >= 4.5:1 between text and background for every palette entry')`

### Implementation

- [ ] T022 [P] [US6] Create `src/utils/tagColour.ts`: export `getTagColour(tag: string): { background: string; text: string } | null`; define a fixed palette of 8 WCAG-AA-compliant colour pairs (pre-validated); assign by `sum-of-char-codes % 8`; return `null` for empty/undefined input
- [ ] T023 [US6] Render tag colour pill in `src/components/TaskCard/index.tsx`: call `getTagColour(task.tag)`; if non-null apply `style={{ backgroundColor, color }}` to tag `<span>`; if null render nothing

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Enforce quality gates and update spec statuses. Run after all story phases complete.

- [ ] T024 [P] Run `npm run lint` (`eslint src --ext .ts,.tsx --max-warnings 0`) and fix all reported issues
- [ ] T025 [P] Run `npm run coverage` (`vitest run --coverage`) and verify line ≥ 80%, branch ≥ 75%; add missing tests to reach threshold
- [ ] T026 Run `tsc --noEmit` and fix all TypeScript strict-mode errors (zero tolerance)
- [ ] T027 Update status to `Done` in all 6 story files: `story-02-S01-render-task-card.md` through `story-02-S06-project-tag-colour.md`

---

## Implementation Strategy

**MVP scope (deliver first)**: Complete Phase 1 → Phase 2 → Phase 3 (US1).
A board with visible (though non-interactive) task cards is the smallest independently
testable deliverable that proves the render pipeline works.

**Increment 1** (MVP +): US2 (create) — first interactive write-path.
**Increment 2**: US3 (validation) — wired into US2 form.
**Increment 3**: US4 (edit) + US5 (delete) — can be developed in parallel.
**Increment 4**: US6 (tag colour) — pure utility + cosmetic; lowest risk.

**TDD reminder (Constitution §1, §5)**:
Every test task (T005, T008, T011, T014, T017, T021) MUST be committed and confirmed
RED (failing) before the paired implementation task begins. No exceptions.

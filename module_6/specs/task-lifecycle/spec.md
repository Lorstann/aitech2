# Feature Specification: Task Lifecycle (CRUD)

**Feature Branch**: `task-lifecycle`
**Created**: 2026-05-15
**Status**: Ready
**Source**: Derived from EPIC-02 stories (02-S01 – 02-S06)

## User Scenarios & Testing *(mandatory)*

<!--
  Six SDD stories mapped to speckit user stories.
  Priority order: foundational display first, then creation, then mutations, then visual polish.
  Each story is independently testable (see Independent Test below).
-->

### User Story 1 – Render Task Card (Priority: P1)

As Jordan, I want to see each task displayed as a card with its title and optional project tag,
so that I can scan the board at a glance and understand what each task is and which project it
belongs to.

**Why this priority**: Every other story in this Epic renders through or interacts with `TaskCard`.
Nothing else can be tested end-to-end until this component exists.

**Independent Test**: Render `<TaskCard task={...} />` in isolation with RTL. Pass a task with a
title + tag → assert both are visible. Pass a task with no tag → assert no tag element. No board,
no storage required.

**Acceptance Scenarios**:

1. **Given** a task with title "Write unit tests" and tag "ClientA" exists in state, **When** the
   board renders, **Then** the card shows "Write unit tests" and a label "ClientA".
2. **Given** a task with a title but no tag, **When** the card renders, **Then** no tag area or
   empty label is visible.
3. **Given** a task card is rendered, **When** the user views the card, **Then** both an edit
   button and a delete button are visible at all times (not hover-only).
4. **Given** a task title is exactly 140 characters, **When** the card renders, **Then** the full
   title is displayed without truncation or layout overflow.
5. **Given** a task card is rendered, **When** inspected for accessibility, **Then** the card has
   `role="article"` and its title is the accessible name.

---

### User Story 2 – Create New Task via Form (Priority: P1)

As Jordan, I want to add a new task by filling in a title and optional project tag in a form,
so that I can capture work items instantly without a page reload.

**Why this priority**: Creating tasks is the first active workflow users perform; it exercises
the storage write path and the form-to-board integration.

**Independent Test**: Render `<TaskForm />` with a mocked board context. Fill the title field,
click Submit → assert a `TaskCard` appears in the To Do column and `localStorage` was written.
Then reload state from storage → assert the task persists.

**Acceptance Scenarios**:

1. **Given** the form is open, **When** a non-empty title is submitted, **Then** a new task card
   appears at the bottom of "To Do" within 500 ms and the form closes.
2. **Given** the form is open with title "Fix login bug" and tag "ClientA", **When** submitted,
   **Then** the card shows both "Fix login bug" and label "ClientA".
3. **Given** a task was just created, **When** the page is hard-reloaded, **Then** the task is
   still present in "To Do".
4. **Given** the form is open with text typed, **When** Cancel is clicked, **Then** the form
   closes and no task is created.
5. **Given** the board is visible, **When** the "Add task" button is clicked, **Then** the form
   opens with focus on the title input.

---

### User Story 3 – Validate Task Form Inputs (Priority: P2)

As Jordan, I want the task form to show me inline errors immediately when my input is invalid,
so that I know exactly what to fix without guessing.

**Why this priority**: Validation is a quality layer over US2 and US4. Its pure utility function
is independently testable without rendering.

**Independent Test**: Call `validateTaskInputs({ title: '', tag: '' })` → assert error object
contains `"Task title is required"`. Call with 141-char title → assert title error. Call with
21-char tag → assert tag error. All assertions on the pure utility function alone.

**Acceptance Scenarios**:

1. **Given** the title field is empty, **When** Submit is clicked, **Then** the form stays open,
   no task is created, and "Task title is required" appears below the title field.
2. **Given** the title has 141 characters, **When** Submit is attempted, **Then**
   "Task title must be 140 characters or fewer" appears and no task is created.
3. **Given** the tag has 21 characters, **When** Submit is attempted, **Then**
   "Project tag must be 20 characters or fewer" appears and no task is created.
4. **Given** an error is visible, **When** the user types a valid value into that field,
   **Then** the error disappears before the next submit.
5. **Given** both fields have errors visible, **When** the user corrects both and submits,
   **Then** no errors remain after the form closes.

---

### User Story 4 – Edit Task Inline (Priority: P2)

As Alex, I want to edit a task's title and tag directly on the card,
so that I can keep the board accurate without navigating away.

**Why this priority**: Updates the same data layer as US2 (storage write path) and reuses the
same validation from US3. Independently testable once US1 (TaskCard) exists.

**Independent Test**: Render a `TaskCard` with a task. Click the edit button → assert an inline
form appears pre-filled with current title and tag. Change title, press Enter → assert card
displays new title and `localStorage` was updated. Press Escape on open form → assert card still
shows original title.

**Acceptance Scenarios**:

1. **Given** a card is visible, **When** the edit button is clicked, **Then** an inline edit form
   appears in place of the card, pre-filled with current title and tag.
2. **Given** the inline form has the title changed to "Refactor auth module", **When** Enter is
   pressed, **Then** the card updates immediately, the form closes, and localStorage is updated.
3. **Given** the inline form has unsaved changes, **When** Escape is pressed, **Then** the form
   closes and the card still displays the original title.
4. **Given** an edit was saved, **When** the page is reloaded, **Then** the updated title persists.
5. **Given** the inline form is open with the title cleared, **When** Save is clicked, **Then**
   "Task title is required" appears and the form does not close.

---

### User Story 5 – Delete Task with Confirmation (Priority: P2)

As Alex, I want to delete a task only after confirming my intent,
so that I never lose a task by accidentally clicking the wrong button.

**Why this priority**: Exercises the storage delete path. The confirmation dialog is reusable
and independently testable via a simple render + interaction test.

**Independent Test**: Render a `TaskCard`. Click the delete button → assert a dialog appears
containing exactly "Delete this task? This cannot be undone." Click Cancel → assert card still
present. Click Delete → assert card removed and `localStorage` was updated.

**Acceptance Scenarios**:

1. **Given** a task card is visible, **When** the delete button is clicked, **Then** a dialog
   appears with exactly "Delete this task? This cannot be undone." and "Delete"/"Cancel" buttons.
2. **Given** the dialog is open, **When** "Delete" is clicked, **Then** the dialog closes, the
   task card is removed, and the column count decrements by 1.
3. **Given** a task was deleted, **When** the page is reloaded, **Then** the task is not present
   in any column.
4. **Given** the dialog is open, **When** "Cancel" is clicked, **Then** the dialog closes and the
   task remains unchanged.
5. **Given** the dialog is open, **When** Escape is pressed, **Then** the dialog closes and the
   task remains unchanged.

---

### User Story 6 – Project Tag Colour (Priority: P3)

As Alex, I want each project tag to always appear in the same colour across all cards,
so that I can identify which project a task belongs to by colour at a glance.

**Why this priority**: Visual enhancement that depends only on `TaskCard` (US1). The colour
utility is a pure function — fully testable without rendering.

**Independent Test**: Call `getTagColour('ClientA')` twice → assert same result both times.
Call `getTagColour('SideProject')` → assert result is visually distinct from 'ClientA'. Call
`getTagColour('')` → assert returns null/undefined. Measure contrast ratio of any returned
colour pair → assert ≥ 4.5:1 (WCAG AA).

**Acceptance Scenarios**:

1. **Given** a task has tag "ClientA", **When** the card renders, **Then** a coloured pill label
   showing "ClientA" is visible.
2. **Given** two tasks share tag "ClientA" and a third has "SideProject", **When** all three
   cards are visible, **Then** the two "ClientA" cards have the same background colour and
   "SideProject" has a visually distinct colour.
3. **Given** a "ClientA" task has been assigned a colour, **When** the page is reloaded, **Then**
   "ClientA" still renders in the same colour.
4. **Given** a task has no tag, **When** the card renders, **Then** no tag label element exists
   in the DOM for that card.
5. **Given** any tag label is rendered, **When** its text and background colours are measured,
   **Then** the contrast ratio is ≥ 4.5:1 (WCAG 2.1 AA).

# Domain Glossary: Personal Task Board

This glossary defines the project-specific terms that appear in the PRD, specs, and implementation notes for the Personal Task Board.

---

## 1. Task

**Definition:** The smallest unit of work on the board. A task has a title, belongs to exactly one column, and may include one optional project tag.

**Context:** Most user-facing features operate on tasks: creating, editing, moving, deleting, and persisting them. Acceptance criteria should refer to tasks consistently rather than using generic terms like "item" or "card" when the meaning is business-level.

**Example usage:** "When the user presses `Enter`, the task is saved and added to the top of the To Do column."

---

## 2. Column

**Definition:** One of the three fixed workflow states in the board: **To Do**, **In Progress**, or **Done**.

**Context:** Columns define task status and board layout. They are central to drag-and-drop behavior, keyboard movement, counts, and empty-state messaging.

**Example usage:** "The task moves to the next column when the user presses the right arrow key."

---

## 3. Board State

**Definition:** The complete serialised representation of the board, including all tasks, their column assignments, and any associated tags.

**Context:** Board state is what must survive refreshes via `localStorage`. Stories and tests should use this term when describing save/load behavior instead of referring only to "data".

**Example usage:** "The application restores the full board state on page reload with zero data loss."

---

## 4. Project Tag

**Definition:** An optional, user-defined label attached to a task to identify which project or stream of work it belongs to.

**Context:** Project tags support visual grouping across multiple client projects. The PRD requires consistent tag colors and optional filtering, so this term should be used precisely in specs and UI copy.

**Example usage:** "Each task may display one project tag as a coloured label on the card."

---

## 5. Keyboard-First Interaction

**Definition:** A usage mode where primary task board actions can be completed without a mouse, using shortcuts such as `N`, `E`, `Delete`, `Esc`, `Tab`, and arrow keys.

**Context:** This is a core product goal and a major success metric. Any story that touches task creation, editing, movement, or deletion should consider whether the action is reachable from the keyboard.

**Example usage:** "Keyboard-first interaction means the user can create, edit, move, and delete tasks without leaving the keyboard."

---+

## 6. localStorage

**Definition:** The browser-native key-value storage used to persist the board locally on the user's device.

**Context:** The app has no backend, so `localStorage` is the only persistence mechanism. All save/load behavior, quota handling, and refresh recovery depend on it.

**Example usage:** "If a write to localStorage fails, the app shows a non-blocking error banner."

---+

## 7. Empty State

**Definition:** The UI shown when a column contains no tasks.

**Context:** Empty states help users understand that a column is intentionally blank rather than broken. The PRD includes a specific empty-state message, so this term should be used consistently in design and tests.

**Example usage:** "Show the empty state message when the To Do column has zero tasks."

---+

## Usage Guidance for AI Assistants

- Use these terms consistently in PRDs, Epics, Stories, ADRs, and implementation notes.
- Prefer project terms over generic synonyms when the meaning is specific to this app.
- If a new term appears repeatedly in specs or code, add it here before implementation begins.


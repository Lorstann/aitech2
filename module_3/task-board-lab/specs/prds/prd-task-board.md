# PRD: Personal Task Board

> **Status:** Draft
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05
> **Version:** 1.0

---

## 1. Overview

### 1.1 Purpose

Personal Task Board is a client-side Kanban application built with React and Vite that lets solo
developers organise work across multiple projects without installing or configuring a heavyweight
project-management tool. All data persists in the browser's `localStorage` — no account, no
server, no cost.

### 1.2 Problem Statement

**Current state:**
Solo developers and freelancers managing 2–3 concurrent projects rely on ad-hoc tools — sticky
notes, plain-text files, spreadsheets, or heavyweight SaaS platforms (Jira, Linear, Asana) — to
track their tasks. None of these options is optimised for a single user working locally.

**Specific pain points:**
- Setting up a Jira or Linear workspace for personal use takes 15–30 minutes and requires an
  account, a workspace, and ongoing subscription decisions — for a single developer.
- Switching between 3 projects in Jira requires navigating 3 separate boards across 3 browser
  tabs, adding ~2 minutes of context-switching overhead per session.
- Plain-text files and spreadsheets have no visual workflow state (To Do → In Progress → Done),
  making it impossible to see blocked work at a glance.
- 100% of data is lost when a sticky-note system is disrupted (desk cleared, laptop restarted)
  with no recovery mechanism.
- Keyboard-only task management is not possible in most SaaS tools without a paid plan.

**Impact:**
Developers spend an estimated 10–15 minutes per day on task-management friction instead of coding.
Missed tasks and unclear priorities result in at least 1 dropped deliverable per week for the
average solo freelancer.

### 1.3 Goals

**Qualitative Goals:**
- Provide a zero-setup, instant-on task board usable within 10 seconds of opening the app
- Give developers a clear visual map of work state across all active projects
- Support keyboard-first interaction so the board never requires a mouse

**Success Metrics** (see Section 6 for full detail):
- Board is interactive in < 1 second on a modern laptop (no network dependency)
- 100% of tasks survive a browser refresh (localStorage persistence)
- All primary interactions completable via keyboard in ≤ 3 keystrokes
- Zero data loss incidents during normal use (no accidental deletion without confirmation)

---

## 2. User Personas

### Persona 1: Alex

| Attribute | Detail |
|-----------|--------|
| **Role** | Freelance full-stack developer, managing 2–3 client projects simultaneously |
| **Usage frequency** | Daily — opens the board at the start of every work session |
| **Technical level** | High — comfortable with CLI tools, keyboard shortcuts, dev tooling |
| **Primary goal** | See all active tasks across projects at a glance and move them through a workflow without leaving the keyboard |
| **Key pain point** | Jira is overkill and slow; sticky notes get lost; plain text files have no visual state |

### Persona 2: Jordan

| Attribute | Detail |
|-----------|--------|
| **Role** | Junior developer at an agency, tracking personal learning goals and side-project tasks outside of work tooling |
| **Technical level** | Medium — comfortable with web apps, not a power user of keyboard shortcuts |
| **Usage frequency** | 3–4 times per week |
| **Primary goal** | Quickly add tasks, see what's in progress, and mark things done with minimal friction |
| **Key pain point** | Doesn't want to create another SaaS account; existing tools feel intimidating for personal use |

---

## 3. Use Cases

### UC-01: Start a new work session and triage tasks

- **Actor:** Alex
- **Precondition:** Alex has previously added tasks; the board has tasks in all three columns
- **Main flow:**
  1. Alex opens the app in the browser — board renders in < 1 second with all tasks from the last session
  2. Alex scans the "In Progress" column to confirm what was active yesterday
  3. Alex presses `N` to open the new-task form, types the task title and selects the project tag, presses `Enter`
  4. The new task appears at the top of the "To Do" column
  5. Alex presses `Tab` to focus the new task, then `→` to move it directly to "In Progress"
- **Postcondition:** New task is in "In Progress"; board state is saved to localStorage
- **Alternative flows:**
  - If Alex presses `Escape` during new-task entry, the form closes with no task created and no data is lost

### UC-02: Drag a task to Done

- **Actor:** Jordan
- **Precondition:** Jordan has at least one task in "In Progress"
- **Main flow:**
  1. Jordan drags the task card from "In Progress" and drops it into the "Done" column
  2. The task card moves; column task counts update immediately
  3. The updated board state is persisted to localStorage automatically
- **Postcondition:** Task is in "Done"; count badge on "Done" column incremented by 1
- **Alternative flows:**
  - If Jordan drops the card outside a valid column, the card snaps back to its original column with no state change

### UC-03: Edit an existing task

- **Actor:** Alex
- **Precondition:** A task with an outdated title exists on the board
- **Main flow:**
  1. Alex double-clicks the task card (or presses `E` with the card focused)
  2. An inline edit form appears pre-filled with the current task title and tag
  3. Alex updates the title and presses `Enter`
  4. The card updates in place; the change is persisted to localStorage
- **Postcondition:** Task card displays the new title; localStorage reflects the update
- **Alternative flows:**
  - If Alex presses `Escape` during edit, changes are discarded and the card reverts to its previous title

### UC-04: Delete a task

- **Actor:** Alex or Jordan
- **Precondition:** A completed or cancelled task exists on the board
- **Main flow:**
  1. User focuses the task card and presses `Delete` (or clicks the delete icon)
  2. A confirmation prompt appears: "Delete this task? This cannot be undone."
  3. User confirms; the card is removed from the board and from localStorage
- **Postcondition:** Task no longer appears on the board; localStorage entry removed
- **Alternative flows:**
  - If the user cancels the confirmation, no change is made

---

## 4. Functional Requirements

### 4.1 Board Display

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-01 | The system SHALL render three fixed columns labelled "To Do", "In Progress", and "Done" on initial load | Must Have |
| FR-02 | Each column SHALL display a count badge showing the number of tasks currently in that column | Must Have |
| FR-03 | The system SHALL load and display all persisted tasks from localStorage within 500 ms of page load | Must Have |
| FR-04 | The system SHALL display an empty-state message ("No tasks yet — press N to add one") when a column contains zero tasks | Should Have |

### 4.2 Task Management

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-05 | The system SHALL allow users to create a new task with a title (required, max 140 characters) and an optional project tag (max 20 characters) | Must Have |
| FR-06 | The system SHALL prevent task creation when the title field is empty and SHALL display the error "Task title is required" inline | Must Have |
| FR-07 | The system SHALL allow users to edit the title and project tag of any existing task | Must Have |
| FR-08 | The system SHALL require confirmation before deleting a task, displaying the message "Delete this task? This cannot be undone." | Must Have |
| FR-09 | The system SHALL allow users to move a task to any column via drag-and-drop | Must Have |
| FR-10 | The system SHALL allow users to move a focused task one column left or right using the `←` / `→` arrow keys | Must Have |

### 4.3 Persistence

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-11 | The system SHALL save the full board state to localStorage within 300 ms of any task create, edit, move, or delete operation | Must Have |
| FR-12 | The system SHALL restore the complete board state (all tasks, columns, and tags) on page reload with zero data loss | Must Have |
| FR-13 | The system SHALL display a non-blocking error banner "Could not save — localStorage may be full" if a write to localStorage fails | Should Have |

### 4.4 Keyboard Navigation

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-14 | Pressing `N` (when no input is focused) SHALL open the new-task form | Must Have |
| FR-15 | Pressing `Enter` in the new-task form SHALL submit the form if the title field is valid | Must Have |
| FR-16 | Pressing `Escape` in any open form or dialog SHALL close it without saving changes | Must Have |
| FR-17 | Pressing `E` on a focused task card SHALL open the inline edit form for that task | Should Have |
| FR-18 | Pressing `Delete` on a focused task card SHALL trigger the delete-confirmation dialog | Should Have |
| FR-19 | The system SHALL allow `Tab` / `Shift+Tab` to move focus between task cards in reading order | Should Have |

### 4.5 Project Tagging

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-20 | Each task MAY have one optional project tag displayed as a coloured label on the task card | Should Have |
| FR-21 | The system SHALL assign a consistent colour to each unique project tag string across all cards | Should Have |
| FR-22 | The system SHALL allow filtering the board to show only tasks matching a selected project tag | Nice to Have |

---

## 5. Non-Functional Requirements

### 5.1 Performance

| ID | Requirement | Threshold |
|----|-------------|-----------|
| NFR-01 | Initial board render time (from navigation to interactive) | < 1 000 ms on a laptop with ≥ 4 GB RAM and no throttling |
| NFR-02 | localStorage read/write round-trip (save + confirm) | < 300 ms for a board with up to 200 tasks |
| NFR-03 | Drag-and-drop frame rate during card movement | ≥ 60 fps on Chrome/Firefox latest on a mid-range laptop |

### 5.2 Security

| ID | Requirement | Detail |
|----|-------------|--------|
| NFR-04 | Input sanitisation | All task title and tag inputs SHALL be sanitised before rendering to prevent XSS (no raw innerHTML) |
| NFR-05 | Data scope | All data SHALL remain local to the browser — no task data SHALL be transmitted to any external server |
| NFR-06 | localStorage isolation | The app SHALL use a unique key namespace (`taskboard:*`) to avoid collisions with other apps on the same origin |

### 5.3 Data Volume

| ID | Requirement | Detail |
|----|-------------|--------|
| NFR-07 | Task capacity | The board SHALL support up to 200 tasks across all columns without performance degradation (see NFR-02) |
| NFR-08 | localStorage budget | Total serialised board state SHALL remain under 2 MB to avoid hitting browser storage quotas |

### 5.4 Accessibility

| ID | Requirement | Standard |
|----|-------------|----------|
| NFR-09 | Keyboard accessibility | All interactive elements (task cards, buttons, forms) SHALL be reachable and operable via keyboard alone |
| NFR-10 | Screen reader support | All task cards and column headers SHALL have appropriate ARIA labels; drag-and-drop SHALL have a keyboard-accessible alternative |
| NFR-11 | Colour contrast | All text SHALL meet WCAG 2.1 AA contrast ratio (≥ 4.5:1 for normal text, ≥ 3:1 for large text) |

### 5.5 Compatibility

| ID | Requirement | Detail |
|----|-------------|--------|
| NFR-12 | Browser support | Latest 2 versions of Chrome, Firefox, Safari, and Edge |
| NFR-13 | Viewport | Fully functional on viewports ≥ 768 px wide; readable (no overflow) at ≥ 375 px wide |
| NFR-14 | No server required | The built output (`dist/`) SHALL be openable as a static file with no web server (file:// protocol) OR served from any static host |

---

## 6. Success Metrics

| Metric | Baseline | Target | Timeline | Measurement Method |
|--------|----------|--------|----------|--------------------|
| Time-to-interactive on page load | N/A (new app) | < 1 000 ms | At launch | Lighthouse Performance score; manual timing on reference hardware |
| Board state survival across refresh | N/A | 100% of tasks present after hard reload | At launch | Automated test: seed board → reload → assert task count unchanged |
| New task creation time (keyboard path) | N/A | ≤ 15 seconds for a first-time user | 2 weeks post-launch | Usability session: 5 users timed from opening app to first task created |
| Task move via drag-and-drop success rate | N/A | ≥ 98% of drag attempts land in the intended column | At launch | Automated E2E test: 50 drag-and-drop operations, assert final column |
| Primary actions via keyboard (N, E, Delete, ←/→) | N/A | All 5 primary keyboard shortcuts functional | At launch | Automated test: assert each shortcut triggers correct action |
| localStorage write failure handling | N/A | Error banner displayed within 500 ms of quota-exceeded error | At launch | Unit test: mock `localStorage.setItem` to throw `QuotaExceededError`, assert banner |

---

## 7. Scope

### 7.1 In Scope (MVP)

- ✅ Three-column Kanban board (To Do / In Progress / Done) rendered from localStorage
- ✅ Create task with title (required, max 140 chars) and optional project tag (max 20 chars)
- ✅ Edit task title and project tag inline
- ✅ Delete task with confirmation dialog
- ✅ Move task between columns via drag-and-drop
- ✅ Move task between columns via `←` / `→` keyboard shortcuts
- ✅ Keyboard shortcuts: `N` (new task), `E` (edit), `Delete` (delete), `Escape` (cancel)
- ✅ Persist full board state to localStorage on every mutation
- ✅ Restore board state from localStorage on page load
- ✅ Per-task project tag with consistent colour per unique tag string
- ✅ Column task-count badge
- ✅ Error banner on localStorage write failure

### 7.2 Out of Scope

- ❌ User authentication or accounts — single-user local app by design
- ❌ Backend API or database — localStorage only; no server
- ❌ Multi-board support — one board per browser origin; deferred to v2
- ❌ Board sharing or collaboration — no network layer in v1
- ❌ Task filtering by project tag — deferred to v2 (FR-22 is Nice to Have)
- ❌ Due dates, priorities, or sub-tasks — out of MVP scope to keep the UI minimal
- ❌ Drag-and-drop reordering within a column — column order is append-only in v1
- ❌ Dark mode / theme switching — deferred to v2
- ❌ Data export (JSON, CSV) — deferred to v2
- ❌ Undo/redo — deferred to v2
- ❌ Mobile touch drag-and-drop — keyboard alternative covers accessibility; native mobile deferred

### 7.3 Future Considerations

- 🔮 Multi-board support with a board-switcher sidebar
- 🔮 Task filtering and search by project tag or keyword
- 🔮 Due dates with overdue highlighting
- 🔮 Drag-to-reorder within a column
- 🔮 JSON export / import for backup and migration
- 🔮 Undo/redo (Ctrl+Z / Ctrl+Y)
- 🔮 Dark mode toggle
- 🔮 Progressive Web App (PWA) packaging for offline desktop use

---

## 8. Assumptions

- [x] Users run a modern browser (Chrome, Firefox, Safari, or Edge, latest 2 versions)
- [x] localStorage is available and not disabled by browser privacy settings
- [x] The app is used by a single person on a single browser — no shared-state conflicts
- [x] 200 tasks is a sufficient upper bound for a personal board (average user has < 50 at any time)
- [x] A 2 MB localStorage budget is sufficient for 200 tasks with titles and tags (estimated ~10 KB actual)

---

## 9. Constraints

- **Technical:** No backend, no external API — all state must live in `localStorage`; the built
  output must be deployable as static files with zero server-side logic
- **Technology:** React 18 + Vite + TypeScript (strict) as mandated in AGENTS.md; no additional
  state management libraries (no Redux, no Zustand)
- **Styling:** CSS Modules only — no CSS-in-JS, no Tailwind
- **Testing:** Vitest + React Testing Library; minimum 80% line coverage on `services/` and `utils/`
- **Scope:** No features may be added that require a network request or server component

---

## 10. Dependencies

| Dependency | Owner | Status | Due Date |
|------------|-------|--------|----------|
| Vite + React 18 + TypeScript project scaffold | Developer | Done | — |
| Drag-and-drop library decision (ADR required before EPIC-02) | Developer | Pending | Before EPIC-02 start |
| AGENTS.md coding conventions agreed | Developer | Done | — |
| Spec templates (PRD, Epic, Story) created | Developer | Done | — |

---

## 11. Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| localStorage quota exceeded by users with large boards | Low | Medium | Cap board at 200 tasks (FR enforced); display error banner (FR-13); document 2 MB budget |
| Drag-and-drop library API changes break implementation | Medium | Medium | Pin library version in package.json; document choice in ADR |
| Keyboard shortcut conflicts with browser or OS shortcuts | Medium | Low | Use single-letter shortcuts only when no input is focused; test on all target browsers |
| Accessibility gaps in drag-and-drop implementation | Medium | High | Require keyboard alternative (arrow keys) as a co-equal path; include ARIA live regions; test with screen reader |
| Scope creep (e.g., request for due dates, filters mid-build) | High | Medium | All additions require a new Story in specs/; nothing ships without an AC-complete Story |

---

## Appendix

### Glossary

| Term | Definition |
|------|------------|
| Task | The atomic unit of work on the board; has a title, status (column), and optional project tag |
| Column | One of the three workflow states: "To Do", "In Progress", or "Done" |
| Project tag | A short user-defined label (max 20 chars) categorising a task by project; one tag per task |
| localStorage | Browser-native key-value storage, scoped to the origin, with ~5–10 MB quota |
| Board state | The complete serialised representation of all tasks and their column assignments |
| Drag-and-drop | The interaction of pressing and holding a task card, dragging it to a target column, and releasing |

### References

- [AGENTS.md](../../AGENTS.md) — coding conventions and project structure
- [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
- [WCAG 2.1 AA](https://www.w3.org/TR/WCAG21/)
- [React 18 docs](https://react.dev)
- [Vite docs](https://vitejs.dev)

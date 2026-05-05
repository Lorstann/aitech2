# Story: Create New Task via Form

> **Story ID:** 02-S02
> **Epic:** EPIC-02: Task Lifecycle (CRUD)
> **Status:** To Do
> **Sprint:** Backlog
> **Author:** SDD Masterclass
> **Last Updated:** 2026-05-05

---

## 1. User Story

> **As** Jordan,
> **I want** to add a new task by filling in a form with a title and optional project tag,
> **so that** I can capture work items instantly and see them appear on my board without any page reload.

---

## 2. Acceptance Criteria

- [ ] **AC-01 (Happy path):** Given the new-task form is open, when Jordan enters a non-empty title (e.g. "Write unit tests") and clicks Submit (or presses Enter), then a new task card with that title appears at the bottom of the "To Do" column within 500 ms and the form closes.
- [ ] **AC-02 (Happy path — with tag):** Given the new-task form is open, when Jordan enters a title of "Fix login bug" and a project tag of "ClientA" and submits, then the new task card displays both the title "Fix login bug" and a label "ClientA" in the "To Do" column.
- [ ] **AC-03 (Persistence):** Given Jordan has just created a task, when the browser page is hard-reloaded, then the newly created task is still present in the "To Do" column with the same title and tag.
- [ ] **AC-04 (Cancel):** Given the new-task form is open with text typed in the title field, when Jordan clicks Cancel, then the form closes, no task is created, and the board is unchanged.
- [ ] **AC-05 (Form open affordance):** Given the board is displayed, when Jordan clicks the "Add task" button (or equivalent CTA), then the new-task form opens with focus placed on the title input field.

---

## 3. Definition of Done

- [ ] All Acceptance Criteria verified via component and integration tests
- [ ] Unit tests cover: form submission with valid data, form close on cancel, localStorage write after creation
- [ ] No new linter errors or TypeScript errors introduced
- [ ] Code reviewed and approved
- [ ] Accessibility checked: form fields have associated `<label>` elements; Submit and Cancel are operable by keyboard
- [ ] `storage.ts` write path covered by unit test (mock localStorage, assert correct payload)

---

## 4. Technical Notes

### Relevant ADRs
- None yet — see Epic Q-02 (form placement: modal vs inline vs panel) — resolve before implementation

### Data Notes
- New task must be assigned a stable unique ID (e.g. `crypto.randomUUID()`) at creation time
- New task initial status is always `"todo"` — never `"inProgress"` or `"done"` at creation
- All writes go through `storage.ts` — do not call `localStorage` directly

### UI / UX Notes
- Form component lives at `src/components/TaskForm/index.tsx`
- The "Add task" trigger button should be visible in the board header or at the top of the "To Do" column
- Form must have title input (`<input type="text">`) and tag input (`<input type="text">`) with explicit `<label>` elements

### Performance Constraints
- Validation runs entirely client-side on submit — no debounce or async call needed

---

## 5. Estimation

| Field | Value |
|-------|-------|
| **Story Points** | 3 |
| **Estimated Days** | 2 |
| **Complexity** | Medium |
| **Risk** | Low |
| **Estimated by** | Team |
| **Estimation method** | Planning Poker |

**Notes:** Estimate assumes form placement decision (Q-02 in Epic) is resolved before sprint start. Add 1 pt if a modal with focus trap is chosen.

---

## 6. Dependencies

| ID | Depends On | Type | Status |
|----|-----------|------|--------|
| 02-S02 | 02-S01 — `TaskCard` component must exist to render the newly created task | Story | Pending |

---

## 8. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | Where does the new-task form appear — inline at the top of "To Do", as a modal, or as a slide-in panel? (Impacts focus management in EPIC-04) | Developer | Before sprint start | Pending |
| Q-02 | Should the tag field offer autocomplete suggestions from previously used tags? (If yes, adds ~1 pt) | Developer | Before sprint start | Pending |

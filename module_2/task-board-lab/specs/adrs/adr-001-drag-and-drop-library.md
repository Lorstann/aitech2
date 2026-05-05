# ADR-001: Drag-and-Drop Library Selection

> **Status:** Accepted
> **Author:** SDD Masterclass
> **Date:** 2026-05-05
> **Last Updated:** 2026-05-05 (Accepted)
> **Superseded by:** N/A
> **Supersedes:** N/A

---

## 1. Context

The PRD (FR-09) requires users to move tasks between the three Kanban columns ("To Do",
"In Progress", "Done") via drag-and-drop. UC-02 describes this as the primary interaction for
persona Jordan (medium technical level), where the card must snap back to its origin column if
dropped outside a valid target. NFR-03 mandates ≥ 60 fps during card movement. NFR-10 requires
a keyboard-accessible alternative, and NFR-09 requires all interactive elements to be operable
via keyboard alone.

The app currently has no drag-and-drop implementation. An implementation strategy must be chosen
before any work on Epic-02 begins (explicitly noted as a dependency in PRD Section 10).

Constraints that shape the decision space:
- React 18 + TypeScript (`strict: true`) — any library must export first-class TypeScript types
- CSS Modules only — library must not inject its own styles globally or require CSS-in-JS
- No backend — interaction is entirely client-side; no async concern with D&D events
- AGENTS.md prohibits adding new dependencies without a supporting ADR (this ADR is that record)
- Drag-and-drop reordering **within** a column is explicitly out of scope for v1 (PRD §7.2);
  only cross-column moves are required

### Forces

- **Accessibility requirement (NFR-09, NFR-10):** Screen reader support and ARIA live regions
  are mandatory; a naive HTML5 implementation does not provide these automatically
- **60 fps performance requirement (NFR-03):** The drag visual must stay on the GPU-composited
  layer; solutions that mutate DOM layout during drag risk frame drops on mid-range hardware
- **TypeScript strict mode:** Type inference gaps or `any` escapes in a library's typings would
  violate AGENTS.md and require workaround casts throughout the codebase
- **Dependency minimalism:** Each added package increases bundle size, maintenance surface, and
  risk of API-breaking updates; the cost must be justified by concrete capability gaps
- **React 18 Strict Mode compatibility:** React 18 double-invokes effects in development;
  libraries with impure setup logic fail visually in dev but silently in production
- **Scope boundary:** Only 3 drop zones (columns) and ~0–200 draggable items; the solution
  must not introduce complexity designed for sortable grids or file-uploader use cases

---

## 2. Decision

We will use **@dnd-kit/core v6** (with no additional @dnd-kit packages) as the sole drag-and-drop
engine for moving task cards between columns.

### Implementation Approach

1. Install `@dnd-kit/core` as a production dependency; pin to the minor version in `package.json`
   (`"@dnd-kit/core": "^6.x.x"`) and commit the lockfile.
2. Wrap the entire board in a single `<DndContext>` mounted in `src/features/board/index.tsx`;
   do **not** nest multiple `DndContext` instances.
3. Each task card (`src/components/TaskCard/index.tsx`) is wrapped with the `useDraggable` hook;
   the drag identifier is the task's `id` string (UUID from `storage.ts`).
4. Each column (`src/components/BoardColumn/index.tsx`) uses the `useDroppable` hook; the drop
   identifier is the column's `TaskStatus` value (`"todo" | "inProgress" | "done"`).
5. The `onDragEnd` handler in `DndContext` is the **only** place column reassignment logic runs;
   it calls the existing `storage.ts` service to persist the updated task — no direct
   `localStorage` access in the drag handler.
6. Visual drag overlay is rendered via `<DragOverlay>` (provided by @dnd-kit/core) to prevent
   layout shift during drag; the overlay renders an identical `TaskCard` clone at 95% opacity.
7. The keyboard alternative (FR-10: `←` / `→` arrow keys) is implemented independently of
   @dnd-kit via a `keydown` handler in `TaskCard` — the two paths share the same state-update
   function to avoid duplication.
8. ARIA attributes (`aria-grabbed`, `aria-dropeffect`, ARIA live region announcing column
   changes) are applied through @dnd-kit's built-in accessibility announcements; custom
   announcement strings are provided in English in `DndContext`'s `accessibility` prop.

### Scope

- **Applies to:** All task-card-to-column drag interactions throughout the board
- **Does NOT apply to:**
  - Drag-to-reorder within a column (out of scope, PRD §7.2 — if added in v2, revisit this ADR)
  - File drag-and-drop or any other D&D surface
  - The keyboard arrow-key move path (FR-10), which is a separate code path sharing the same
    update function

---

## 3. Consequences

### Positive

- ✅ **Accessibility built-in:** @dnd-kit/core was designed from the ground up for WCAG-compliant
  keyboard and screen-reader support, satisfying NFR-09 and NFR-10 without additional wiring.
- ✅ **React 18 & TypeScript strict compatibility:** The library ships its own TypeScript
  definitions with no `any` escapes and is tested against React 18 Strict Mode double-invocation
  — no workarounds needed in our codebase.
- ✅ **GPU-composited drag overlay:** `<DragOverlay>` renders outside the DOM flow, keeping drag
  movement on the compositor thread and meeting the ≥ 60 fps requirement (NFR-03).
- ✅ **Minimal API surface for our use case:** The `useDraggable` + `useDroppable` + `DndContext`
  trio covers exactly the cross-column move scenario; we do not import sortable utilities that
  would add unused code paths.

### Negative

- ⚠️ **New production dependency:** Adds ~10 KB gzipped to the bundle; must be monitored for
  major-version breaking changes (currently v6; v7 is in active development).
- ⚠️ **Touch drag-and-drop not supported out of the box:** The HTML5 backend used by @dnd-kit
  does not fire on iOS Safari touch events — mobile touch D&D is already out of scope (PRD §7.2)
  but this prevents a simple future upgrade without adding the pointer sensor.
- ⚠️ **`DragOverlay` requires portal rendering:** The overlay mounts outside the React tree root
  unless a portal is configured; mis-configuration causes z-index stacking issues with modals.

### Risks

- 🔴 **Library API breaking change (Medium likelihood, Medium impact):** @dnd-kit v7 (in
  development) may change the `DndContext` callback signature. **Mitigation:** Pin to
  `"@dnd-kit/core": "^6.x.x"` and add a Renovate/Dependabot config to require manual approval
  for major bumps; document the version pin in this ADR.
- 🔴 **Drop target mis-identification under rapid drag (Low likelihood, Low impact):** Fast drags
  that skip over a column's bounding box may not fire `onDragOver` for that column.
  **Mitigation:** Use @dnd-kit's `rectIntersection` collision detection strategy (default) and
  validate with the 50-drag E2E test required by the PRD success metric (≥ 98% success rate).

### Follow-up Actions

- [ ] Install `@dnd-kit/core` and commit the updated `package.json` and lockfile before any
      drag-and-drop story is started.
- [ ] Add a rule to `AGENTS.md` Tech Stack table: `@dnd-kit/core v6 | Drag-and-drop engine |
      useDraggable + useDroppable only; no @dnd-kit/sortable until reorder-within-column is
      in scope`.
- [ ] Implement the 50-drag-operation E2E test referenced in PRD Section 6 success metrics
      to validate the ≥ 98% drop-success-rate target.
- [ ] Provide custom ARIA announcement strings in `DndContext`'s `accessibility.announcements`
      prop (e.g., "Task moved to In Progress column") before the feature ships.

---

## 4. Alternatives Considered

### Option A: HTML5 Drag-and-Drop API (native browser) ❌ Rejected

**Description:** Use the browser's built-in `draggable` attribute and `dragstart` / `dragover` /
`drop` event listeners directly in React components, with no external library.

**Why considered:** Zero dependency cost; no bundle size increase; available in all target
browsers (NFR-12) without polyfills.

**Why rejected:** Three specific, objective reasons:
1. **Accessibility gap:** The HTML5 D&D API has no native ARIA integration. Announcing column
   changes to screen readers requires manually maintaining ARIA live regions and `aria-grabbed`
   states — an estimated 2–3 days of extra implementation and testing to reach NFR-10 compliance,
   versus near-zero with @dnd-kit.
2. **Visual jank during drag:** The browser's default drag ghost is a semi-transparent
   screenshot of the element with no style control. Achieving a custom overlay (needed for the
   95% opacity clone described in the implementation) requires the `setDragImage` hack, which
   behaves inconsistently across browsers (Chrome vs. Safari vs. Firefox) and has known 60 fps
   degradation when the dragged element contains box shadows or border-radius.
3. **Safari touch incompatibility:** Safari on iOS does not fire HTML5 drag events at all;
   while mobile is out of scope now, adopting the native API would make a v2 mobile upgrade
   require a full rewrite of the drag layer.

---

### Option B: react-beautiful-dnd (Atlassian) ❌ Rejected

**Description:** Use `react-beautiful-dnd` v13, the Atlassian-maintained drag-and-drop library
widely used in the React ecosystem.

**Why considered:** Highly polished UX with built-in spring animations; excellent documentation;
large community; familiar to many React developers.

**Why rejected:**
1. **Officially deprecated:** Atlassian announced in 2022 that `react-beautiful-dnd` is no longer
   actively maintained and will not receive new features or React 18 compatibility fixes.
2. **React 18 Strict Mode breakage:** Known issue — the library's internal `requestAnimationFrame`
   timing logic fails under React 18's double-invocation of effects in Strict Mode, causing
   drag handles to be unresponsive on first render in development. The workaround (wrapping in a
   non-Strict tree) violates React best practices.
3. **No TypeScript-first typings:** The `@types/react-beautiful-dnd` package is community
   maintained and lags behind the library; several prop types are typed as `any`, which would
   require suppression comments in a `strict: true` codebase.

---

### Option C: react-dnd ❌ Rejected

**Description:** Use `react-dnd` v16 with the `react-dnd-html5-backend`, the long-standing
drag-and-drop library originally created for React DnD use cases.

**Why considered:** Battle-tested, flexible, and decoupled from a specific backend (HTML5 or
touch backends can be swapped). Used in large production codebases.

**Why rejected:**
1. **Two-package setup required:** Every installation requires both `react-dnd` and a backend
   package (e.g., `react-dnd-html5-backend`), increasing dependency count for a problem that
   @dnd-kit solves in a single package.
2. **Higher API complexity for a simple use case:** `react-dnd` is designed for complex nested
   drag trees (e.g., IDE panel rearrangement, tree views). Its `useDrag` / `useDrop` pattern
   requires a `type` registry and an item-descriptor object even for the simplest card-to-column
   move. This adds ~30% more boilerplate compared to @dnd-kit for our 3-column scenario.
3. **Accessibility not included:** Like the HTML5 native API, `react-dnd` provides no built-in
   ARIA announcements; accessibility is entirely the implementer's responsibility, posing the
   same NFR-10 gap as Option A.

---

### Option D: @dnd-kit/core + @dnd-kit/sortable 🔄 Deferred

**Description:** Use both `@dnd-kit/core` (chosen) and `@dnd-kit/sortable` to enable drag-to-
reorder within a column in addition to cross-column moves.

**Why considered:** The `@dnd-kit/sortable` package adds minimal overhead and would enable the
"drag to reorder within column" feature flagged as a v2 future consideration (PRD §7.3).

**Why deferred:** Drag-to-reorder within a column is explicitly out of scope for v1 (PRD §7.2).
Adding `@dnd-kit/sortable` now would introduce unused code, increase bundle size unnecessarily,
and require extending the data model (tasks need an explicit `order` field in storage, requiring
a migration strategy). **Revisit this ADR if "drag-to-reorder within column" is promoted from
the Future Considerations list to In Scope.**

---

## 5. Compliance

### Related PRD Requirements

| Requirement ID | Requirement Summary | How This ADR Satisfies It |
|----------------|--------------------|-----------------------------|
| FR-09 | Allow users to move a task to any column via drag-and-drop | @dnd-kit/core `useDraggable` + `useDroppable` implements exactly this cross-column move |
| NFR-03 | Drag-and-drop frame rate ≥ 60 fps during card movement | `<DragOverlay>` renders on the compositor thread, decoupling drag visuals from layout reflow |
| NFR-09 | All interactive elements operable via keyboard alone | @dnd-kit ships keyboard sensor support; arrow-key path (FR-10) is a co-equal implementation |
| NFR-10 | Drag-and-drop SHALL have a keyboard-accessible alternative; ARIA labels required | @dnd-kit's built-in `accessibility.announcements` satisfies screen-reader requirement; FR-10 keyboard path is the required alternative |
| NFR-12 | Latest 2 versions of Chrome, Firefox, Safari, Edge | @dnd-kit/core v6 is tested against all four browsers; no polyfill required |

### Related ADRs

| ADR | Relationship |
|-----|-------------|
| *(none yet)* | This is the first ADR in the project. Future ADRs for state management or storage must respect the constraint that task `id` values are stable UUIDs (used as drag identifiers in this ADR). |

### Coding Standards Impact

- [x] AGENTS.md update required: **Yes**
  - Add to Tech Stack table: `@dnd-kit/core v6 | Drag-and-drop | Cross-column card moves only; useDraggable + useDroppable + DndContext + DragOverlay; do NOT import @dnd-kit/sortable until reorder-within-column is in scope`
  - Add to "What NOT to Do": `❌ Do not use the HTML5 draggable attribute or dragstart/drop event listeners directly — all drag behaviour goes through @dnd-kit/core`

---

## 6. Open Questions

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | Should `DragOverlay` render the actual `TaskCard` component or a simplified skeleton? | Developer | — | **Resolved:** Render the full `TaskCard` component for pixel-perfect fidelity; acceptable render cost given ≤ 200 tasks. |
| Q-02 | Should pointer sensor only, or both pointer and keyboard sensors, be registered in `DndContext`? | Developer | — | **Resolved:** Register pointer sensor only; the custom `←`/`→` handler (FR-10) is the keyboard path — do not register @dnd-kit's keyboard sensor to avoid conflicts. |

None — decision is final.

---

## Notes & References

- [@dnd-kit/core documentation](https://docs.dndkit.com)
- [@dnd-kit/core v6 GitHub](https://github.com/clauderic/dnd-kit)
- [MDN HTML Drag and Drop API](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API)
- [react-beautiful-dnd deprecation notice](https://github.com/atlassian/react-beautiful-dnd/issues/2672)
- [WCAG 2.1 — 2.1.1 Keyboard](https://www.w3.org/WAI/WCAG21/Understanding/keyboard.html)
- [PRD dependency: "Drag-and-drop library decision (ADR required before EPIC-02)"](../prds/prd-task-board.md#10-dependencies)
- [NFR-03 — 60 fps drag requirement](../prds/prd-task-board.md#51-performance)

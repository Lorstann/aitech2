# AGENTS.md — Task Board Lab

> This file configures AI coding assistants working on this project.
> Read this file **before** writing any code, creating any spec, or making any architectural decision.

---

## 1. Project Context

A client-side **task board** (Kanban-style) application. There is **no backend** — all state is
persisted in `localStorage`. The project follows **Spec-Driven Development (SDD)**: every feature
starts as a spec (PRD → Epic → Story) before any code is written.

---

## 2. Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| UI Framework | React 18 | Functional components only — no class components |
| Build Tool | Vite | Use `npm run dev` / `npm run build` |
| Language | TypeScript (strict) | `strict: true` in `tsconfig.json` — no `any` |
| Styling | CSS Modules | One `.module.css` file per component |
| State | React `useState` / `useReducer` + Context | No Redux, no Zustand |
| Persistence | `localStorage` | Wrap all access in a dedicated `storage` service |
| Drag-and-Drop | `@dnd-kit/core` v6 | Cross-column moves only — `useDraggable` + `useDroppable` + `DndContext` + `DragOverlay`; pointer sensor only; do **not** import `@dnd-kit/sortable` until reorder-within-column is in scope — see [ADR-001](specs/adrs/adr-001-drag-and-drop-library.md) |
| Testing | Vitest + React Testing Library | Co-located test files (`*.test.tsx`) |
| Linting | ESLint + Prettier | Run `npm run lint` before committing |

---

## 3. Specification Structure

All specs live under `specs/`. **No code is written without a corresponding spec.**

```
specs/
├── templates/          # Blank templates — do not edit these when filling in a spec
│   ├── prd-template.md
│   ├── epic-template.md
│   ├── story-template.md
│   └── adr-template.md
├── adrs/               # One file per Architecture Decision Record
│   └── adr-[NNN]-[slug].md
├── prds/               # One file per product area
│   └── prd-[slug].md
├── epics/              # One file per Epic
│   └── epic-[NUM]-[slug].md
└── stories/            # One file per Story
    └── story-[EPIC-NUM]-S[XX]-[slug].md
```

### Naming Rules

| Artifact | Pattern | Example |
|----------|---------|---------|
| ADR | `adr-[NNN]-[slug].md` | `adr-001-drag-and-drop-library.md` |
| PRD | `prd-[slug].md` | `prd-task-management.md` |
| Epic | `epic-[NUM]-[slug].md` | `epic-01-board-setup.md` |
| Story | `story-[EPIC-NUM]-S[XX]-[slug].md` | `story-01-S03-add-task.md` |

Rules:
- `[slug]` is lowercase kebab-case, max 4 words
- `[NNN]` is zero-padded three digits: `001`, `002`, …
- `[NUM]` is zero-padded two digits: `01`, `02`, …
- `[XX]` is zero-padded two digits: `S01`, `S02`, …
- Never use spaces or underscores in spec file names

### Active ADRs

| ADR | Title | Status | Scope |
|-----|-------|--------|-------|
| [ADR-001](specs/adrs/adr-001-drag-and-drop-library.md) | Drag-and-Drop Library Selection | ✅ Accepted | Use `@dnd-kit/core` v6 for cross-column card moves; pointer sensor only |

---

## 4. Source Code File Organization

```
src/
├── components/         # Reusable UI components
│   └── [ComponentName]/
│       ├── index.tsx
│       ├── [ComponentName].module.css
│       └── [ComponentName].test.tsx
├── features/           # Feature-level components (map 1:1 to Epics)
│   └── [feature-name]/
│       ├── index.tsx
│       └── *.tsx
├── hooks/              # Custom React hooks (use[Name].ts)
├── services/           # Non-UI logic: localStorage, data transforms
│   └── storage.ts      # ALL localStorage access goes through here
├── types/              # Shared TypeScript types and interfaces
│   └── index.ts
├── utils/              # Pure utility functions
└── App.tsx
```

---

## 5. Coding Conventions

### TypeScript
- `strict: true` — never use `any`; use `unknown` + type guard if needed
- Prefer `interface` for object shapes, `type` for unions and aliases
- Export types from `src/types/index.ts`; do not scatter type definitions

### React
- Functional components only with explicit return type: `const Foo = (): JSX.Element => {}`
- Props interface named `[ComponentName]Props`, defined in the same file
- No inline styles — use CSS Modules
- Use `React.FC` is **discouraged**; prefer explicit typing

### Naming
| Thing | Convention | Example |
|-------|-----------|---------|
| Components | PascalCase | `TaskCard`, `BoardColumn` |
| Hooks | camelCase with `use` prefix | `useLocalStorage`, `useTasks` |
| Services / utils | camelCase | `storageService`, `formatDate` |
| CSS class names | camelCase (CSS Modules) | `.taskCard`, `.columnHeader` |
| Constants | UPPER_SNAKE_CASE | `MAX_TASKS_PER_COLUMN` |
| Types / Interfaces | PascalCase | `Task`, `BoardColumn`, `TaskStatus` |

### localStorage
- **Never** call `localStorage` directly in a component or hook
- All reads/writes go through `src/services/storage.ts`
- Storage keys are constants defined in `storage.ts`, not inline strings

### Comments
- JSDoc for all exported functions and types
- Inline comments only when the *why* is non-obvious — never comment *what* the code does

---

## 6. Testing Requirements

- **Unit tests** for all functions in `services/` and `utils/` — minimum 80% line coverage
- **Component tests** for all user interactions (click, input, form submit)
- **No snapshot tests** — they add noise without catching real regressions
- Test file lives next to the file it tests: `TaskCard.test.tsx` beside `TaskCard/index.tsx`
- Test naming: `describe('[ComponentName]')` > `it('[does specific thing under specific condition]')`
- Mock `localStorage` in tests — never read/write real storage in a test

---

## 7. Implementing a Story — Workflow

When asked to implement a Story, follow these steps **in order**:

1. **Read the Story file** in `specs/stories/` — understand all Acceptance Criteria
2. **Check dependencies** — confirm all upstream Stories/Epics are done
3. **Check relevant ADRs** — honour existing technical decisions
4. **Write tests first** (TDD) — one test per Acceptance Criterion
5. **Implement** to make the tests pass — minimal code to satisfy ACs
6. **Refactor** for clarity — no behaviour change
7. **Run** `npm run lint && npm run test` — both must pass before the Story is done
8. **Update Story status** to `Done` in the spec file

---

## 8. What NOT to Do

- ❌ Do not write code for a feature that has no Story
- ❌ Do not use `any` in TypeScript
- ❌ Do not call `localStorage` outside `src/services/storage.ts`
- ❌ Do not add new dependencies without an ADR justifying the choice
- ❌ Do not create class components
- ❌ Do not add a backend, database, or external API — this is a client-only app
- ❌ Do not modify files in `specs/templates/` — copy them, never edit in place
- ❌ Do not use the HTML5 `draggable` attribute or `dragstart`/`dragover`/`drop` event listeners directly — all drag behaviour goes through `@dnd-kit/core` ([ADR-001](specs/adrs/adr-001-drag-and-drop-library.md))
- ❌ Do not import `@dnd-kit/sortable` — reorder-within-column is out of scope for v1; requires a new ADR if scope changes ([ADR-001](specs/adrs/adr-001-drag-and-drop-library.md))

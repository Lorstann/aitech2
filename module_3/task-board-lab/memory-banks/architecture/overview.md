# Architecture Overview: Task Board Lab

**Project Type:** Client-side Kanban task management application  
**Target Users:** Freelancers, solo developers, personal productivity  
**Deployment Model:** Static site (Vite SPA)

---

## 1. System Architecture

### Architecture Pattern: **Client-Side Monolith**

The Task Board is a **single-page application (SPA)** running entirely in the browser with no backend server. All state, persistence, and logic live on the client.

```
┌─────────────────────────────────────────┐
│          React 18 SPA (Vite)            │
├─────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐    │
│  │   UI Layer   │  │ State Layer  │    │
│  │ Components   │  │ (Context +   │    │
│  │ (Board,      │  │  useState)   │    │
│  │  Column,     │  └──────────────┘    │
│  │  Card)       │                       │
│  └──────────────┘                       │
│         │                               │
│         ▼                               │
│  ┌──────────────────────────────────┐  │
│  │   Service Layer                  │  │
│  │  ├─ StorageService (localStorage)│  │
│  │  ├─ TaskService (business logic) │  │
│  │  └─ DragDropService (@dnd-kit)   │  │
│  └──────────────────────────────────┘  │
│         │                               │
│         ▼                               │
│  ┌──────────────────────────────────┐  │
│  │   localStorage (Browser API)     │  │
│  │  - Tasks and columns persist     │  │
│  │  - 100% offline capability       │  │
│  └──────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### Key Components

| Component | Responsibility | Scope |
|-----------|-----------------|-------|
| **Board** | Main container, manages columns and tasks | Feature: Board Foundation |
| **Column** | Renders a Kanban column (To Do, In Progress, Done) | Feature: Board Foundation |
| **TaskCard** | Individual task display and user interactions | Feature: Task Lifecycle |
| **StorageService** | All localStorage read/write operations | Service Layer |
| **@dnd-kit/core** | Drag-and-drop handling for cross-column moves | Feature: Task Movement |
| **Context API** | Global task and board state management | State Layer |

### Data Flow

1. **User interaction** (click, type, drag) → UI component handler
2. **Component state update** → Context API broadcasts state change
3. **StorageService syncs** → localStorage persists updated state
4. **Component re-renders** → React renders new UI
5. **Next user interaction** → Cycle repeats

### State Management Strategy

- **React Context API** for global task/column state
- **useState hooks** within components for UI-only state (modals, forms, focus)
- **No Redux/Zustand** per project constraints — keep bundle small
- **Persistence layer** completely isolated in `StorageService`

---

## 2. Tech Stack

### Frontend

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| **UI Framework** | React | 18.x | Modern hooks, concurrent rendering, excellent TypeScript support |
| **Build Tool** | Vite | Latest | Lightning-fast dev server, minimal config, optimized production builds |
| **Language** | TypeScript | Latest (strict) | Type safety, better IDE support, fewer runtime errors |
| **Styling** | CSS Modules | Native | No runtime overhead, scoped styles, avoids global namespace pollution |
| **State** | Context API + useState | Built-in | Sufficient for single-user app, zero external dependencies |
| **Testing** | Vitest | Latest | Fast, Vite-native, Jest-compatible API, excellent TypeScript support |
| **Test UI** | React Testing Library | Latest | User-focused tests, encourages accessible component design |
| **Linting** | ESLint + Prettier | Latest | Code consistency, enforced standards |

### Browser APIs

| API | Purpose | Rationale |
|-----|---------|-----------|
| **localStorage** | Persistent task storage | Zero server cost, instant read/write, works offline |
| **DragEvent + @dnd-kit** | Drag-and-drop interactions | Accessible, performant, cross-browser support ([ADR-001](../../specs/adrs/adr-001-drag-and-drop-library.md)) |

### Development Tools

```json
{
  "runtime": "Node.js 18+ (dev only)",
  "packageManager": "npm",
  "buildTool": "Vite",
  "devServer": "Vite HMR",
  "testing": "Vitest + React Testing Library",
  "linting": "ESLint + Prettier"
}
```

### Constraints (What We Don't Use)

- ❌ **No Backend** — All logic runs on client; no Node.js/Express server
- ❌ **No Database** — localStorage is our only persistence layer
- ❌ **No Redux/Zustand** — Context API is sufficient
- ❌ **No External APIs** — Completely self-contained, works offline
- ❌ **No Third-Party UI Libs** — Write all components from scratch (except @dnd-kit)

---

## 3. Deployment

### Build Process

```
Source Code (TypeScript + React)
        │
        ▼
    npm run build (Vite)
        │
        ▼
    dist/ folder (optimized HTML, CSS, JS bundles)
        │
        ▼
    Static hosting (GitHub Pages, Netlify, Vercel, etc.)
```

### Deployment Strategy

| Phase | Approach | Target | Frequency |
|-------|----------|--------|-----------|
| **Development** | `npm run dev` (Vite HMR) | Localhost:5173 | Per developer session |
| **Staging** | Build output from `main` branch | GitHub Pages / Preview URL | Per merge to main |
| **Production** | Build output from tagged release | CDN / Static host | Manual tag + deploy |

### CI/CD Pipeline (Recommended)

```yaml
Trigger: Push to main / PR / Tag release
  ├─ npm install
  ├─ npm run lint (ESLint + Prettier)
  ├─ npm run test (Vitest)
  ├─ npm run build (Vite production build)
  ├─ Deploy to staging (if main branch)
  └─ Deploy to production (if tagged release)
```

### Hosting Options

| Option | Pros | Cons | Recommendation |
|--------|------|------|-----------------|
| **GitHub Pages** | Free, git-integrated, simple | Limited customization | ✅ Best for v1 MVP |
| **Netlify** | Free tier, excellent DX, build automation | Limited free tier for larger apps | Good alternative |
| **Vercel** | Fast CDN, one-click deploy, preview URLs | Overkill for static site | Overkill |
| **Self-hosted** | Full control | Operational overhead | Not needed |

### Performance Targets (per PRD)

- ✅ **Board becomes interactive in <1 second**
  - Vite produces minimal JS bundles (tree-shaking removes unused code)
  - No backend latency — instant localStorage reads
  - React 18 optimizations + code splitting on routes

- ✅ **100% task persistence after refresh**
  - All state written to localStorage synchronously
  - No network requests = no sync delays
  - Recovery on app restart = read from localStorage

---

## 4. Component Interaction Map

### Feature-to-Component Mapping

| Epic | Primary Components | Storage | Interaction |
|------|-------------------|---------|-------------|
| [Board Foundation](../../specs/epics/epic-01-board-foundation.md) | Board, Column, ColumnHeader | localStorage | Read columns on mount |
| [Task Lifecycle](../../specs/epics/epic-02-task-lifecycle.md) | TaskCard, CreateTaskForm, EditTaskForm | localStorage | Create/read/update tasks |
| [Task Movement](../../specs/epics/epic-03-task-movement.md) | Board (@dnd-kit context) | localStorage | Drag-drop, persist column change |
| [Keyboard Shortcuts](../../specs/epics/epic-04-keyboard-shortcuts.md) | KeyboardHandler (hook) | N/A | Listen to keydown, trigger actions |

### Data Persistence Flow

```
1. User performs action (create, update, delete, move task)
   │
   ├─→ Component state updates
   │
   ├─→ StorageService.save() called
   │
   ├─→ localStorage.setItem(KEY, JSON.stringify(data))
   │
   └─→ Component re-renders with new state

2. User refreshes browser
   │
   ├─→ App mounts
   │
   ├─→ useEffect calls StorageService.load()
   │
   ├─→ localStorage.getItem(KEY) returns saved JSON
   │
   └─→ State populates with previous data (zero setup)
```

---

## 5. Key Architectural Decisions

| Decision | Rationale | Trade-offs |
|----------|-----------|-----------|
| **Client-only (no backend)** | Zero infrastructure cost, instant interactivity, works offline | Single-device only, no cross-device sync, no collaborative features |
| **localStorage persistence** | Simple, no server setup, works offline | 5-10MB limit, sync across tabs requires workaround, no real-time updates |
| **React Context API** | No external state libs = smaller bundle | Limited performance optimizations for large apps (not a concern for this scope) |
| **CSS Modules** | Type-safe styles, no runtime overhead, avoids naming conflicts | Slight build complexity, requires tooling |
| **@dnd-kit/core (not Sortable)** | Optimized for cross-column moves, lower bundle size | No built-in reorder-within-column (future feature, see [ADR-001](../../specs/adrs/adr-001-drag-and-drop-library.md)) |
| **Vite** | Fast HMR, minimal config, optimized builds | Less mature than Webpack (not an issue in 2026) |

---

## 6. Future Scaling Considerations

### If Project Expands

| Scenario | Next Steps |
|----------|-----------|
| **Cross-device sync** | Add lightweight backend (Firebase, Supabase) + real-time listeners |
| **Collaborative editing** | Add backend + WebSocket or CRDT library (Yjs) |
| **Larger feature set** | Consider state management library (Redux, Zustand) |
| **Performance issues** | Profile with React DevTools, add code splitting per route |
| **Mobile app** | React Native (reuse business logic, rebuild UI) |

For now, **keep the architecture simple** — optimize when constraints dictate.

---

## 📚 Related Resources

- **Tech Stack Details:** See [AGENTS.md](../../AGENTS.md#2-tech-stack)
- **Drag-and-Drop Decision:** See [ADR-001](../../specs/adrs/adr-001-drag-and-drop-library.md)
- **Data Model:** See [Domain Glossary](../domain/glossary.md)
- **Development Process:** See [Workflows](../workflows/development-process.md)

---

**Last Updated:** May 2026  
**Architecture Owned By:** Tech Lead  
**Status:** Accepted ✅

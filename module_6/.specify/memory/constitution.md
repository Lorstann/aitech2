<!--
SYNC IMPACT REPORT
==================
Version change: 1.3.0 → 1.4.0
Modified principles: none
Added sections:
  - §8 Tools & Frameworks (static analysis, unit/integration tooling,
    E2E placeholder, coverage, mutation testing, all npm commands,
    pre-commit hook, CI/CD pipeline)
Templates reviewed:
  - .specify/templates/plan-template.md  ✅ compatible
  - .specify/templates/spec-template.md  ✅ compatible
  - .specify/templates/tasks-template.md ✅ compatible
Deferred TODOs:
  - E2E framework: no ADR yet; tests/e2e/ reserved (see §8)
  - Stryker: requires ADR-002 before install (see §8)
  - Pre-commit hook: requires Husky/lint-staged setup (no ADR yet; see §8)
-->

# Personal Task Board Constitution

## Core Principles

### I. Spec-First (NON-NEGOTIABLE)

Every feature MUST be specified before any code is written. The required
sequence is: PRD → Epic → Story (with acceptance criteria) → implementation.
No Story may be marked In-Progress until its spec file exists under `specs/stories/`
and all acceptance criteria are testable. ADRs MUST be created before adding any
new dependency or making any significant architectural decision.

### II. Test-First / TDD (NON-NEGOTIABLE)

Tests MUST be written before implementation code. The Red-Green-Refactor cycle is
strictly enforced: write a failing test for each acceptance criterion, implement the
minimum code to make it pass, then refactor for clarity. Story status MUST NOT
be set to Done until `npm run lint && npm run test` both pass without errors.
Minimum line coverage for `services/` and `utils/` is 80%. Snapshot tests are
prohibited — only behavioural tests are permitted.

### III. Strict TypeScript — No `any`

`strict: true` is enabled in `tsconfig.json` and MUST remain enabled. The `any`
type is prohibited; use `unknown` with a type guard where the shape is uncertain.
All shared types and interfaces MUST be exported from `src/types/index.ts`. Props
interfaces follow the `[ComponentName]Props` naming convention and are defined in
the same file as the component.

### IV. Client-Only, Storage-Isolated Architecture

This application has no backend, no external API, and no database. All data
persistence MUST go through `src/services/storage.ts` exclusively — direct calls
to `localStorage` in components, hooks, or utilities are prohibited. Storage keys
MUST be constants defined inside `storage.ts`. No new backend, server-side
rendering, or external service dependency may be introduced without superseding
this constitution.

### V. Simplicity & YAGNI

Code MUST solve the problem at hand — no speculative abstractions, no premature
optimisation, and no features beyond the current Story's acceptance criteria.
Inline styles are prohibited; use CSS Modules (one `.module.css` per component).
Class components are prohibited; use functional components with explicit return
types. No dependency may be added without a corresponding ADR justifying the
choice.

## Testing Principles

### §1 — Testing Philosophy

Testing MUST be treated as a first-class design activity, not an afterthought.
All tests MUST be generated from specifications (acceptance criteria in Story
files), never derived from implementation code. Tests describe desired
**behaviour**, not internal structure.

**RED-GREEN-REFACTOR cycle (NON-NEGOTIABLE)**:
1. **RED** — Write a failing test that captures exactly one acceptance criterion.
   The test MUST be run and confirmed to fail before any implementation begins.
2. **GREEN** — Write the minimum code required to make the test pass. No more.
3. **REFACTOR** — Improve code clarity and structure without changing behaviour.
   Run the full test suite after every refactor step.

Tests MUST be written **before** implementation. A pull request that adds
implementation code without a corresponding, pre-existing failing test violates
this constitution.

### §2 — Coverage Requirements

**Testing Pyramid distribution (targets):**

| Layer | Share | Scope |
|-------|-------|-------|
| Unit | ~70% | `services/`, `utils/`, business logic, pure functions |
| Integration | ~20% | Component-to-storage flows, Context providers, multi-component interactions |
| E2E | ~10% | Critical user workflows only (board load, task create/move/delete) |

**Quantitative coverage thresholds** (enforced in CI via Vitest coverage):

| Metric | Threshold |
|--------|-----------|
| Line coverage | ≥ 80% |
| Branch coverage | ≥ 75% |
| Mutation score | ≥ 75% |

**Static analysis gates** (MUST pass before any merge):
- TypeScript: `tsc --noEmit` with `strict: true` — zero errors permitted.
- Linting: `eslint` with project config — zero errors, zero warnings permitted.

Coverage thresholds apply to `src/services/` and `src/utils/` unconditionally.
Component coverage is measured across the full `src/` tree.

### §3 — Test Types & Organization

Tests are organised into three layers, each with a dedicated location and
file-extension convention:

```
src/                                  ← unit & integration tests (co-located)
├── components/
│   └── TaskCard/
│       ├── index.tsx
│       └── TaskCard.test.tsx         ← unit test (mirrors src/ structure)
├── features/
│   └── task-lifecycle/
│       └── TaskLifecycle.test.tsx    ← integration test (grouped by feature)
├── services/
│   ├── storage.ts
│   └── storage.test.ts              ← unit test
└── utils/
    ├── formatDate.ts
    └── formatDate.test.ts           ← unit test

tests/
└── e2e/
    └── [user-journey-name].spec.ts  ← E2E tests (grouped by user journey)
```

**Layer rules:**

| Layer | Location | Extension | Grouping |
|-------|----------|-----------|----------|
| Unit | co-located alongside `src/**` | `.test.tsx` / `.test.ts` | one file per source file |
| Integration | co-located in the relevant feature folder under `src/features/` | `.test.tsx` / `.test.ts` | grouped by feature |
| E2E | `tests/e2e/` | `.spec.ts` | one file per critical user journey |

**One test file per source file** (unit layer): every `.tsx` or `.ts` file
in `src/` that exports logic MUST have a corresponding `.test.tsx` / `.test.ts`
sibling. Components without testable logic are exempt only if they contain no
branching, no event handlers, and no derived state.

E2E tests have no framework defined in v1 — the `tests/e2e/` directory is
reserved; a new ADR is required before any E2E tooling is added.

### §4 — Naming Conventions

Consistent naming is mandatory across all test layers.

**File names:**

| Layer | Pattern | Example |
|-------|---------|----------|
| Unit / Integration | `[SourceName].test.tsx` (components) | `TaskCard.test.tsx` |
| Unit / Integration | `[sourceName].test.ts` (services, utils) | `storage.test.ts` |
| E2E | `[user-journey-name].spec.ts` | `create-and-move-task.spec.ts` |

File names MUST exactly match the name of the module or component they test.
`[user-journey-name]` MUST be lowercase kebab-case describing the journey,
not the component (e.g., `complete-task-flow.spec.ts`, not `board.spec.ts`).

**Test suite (`describe`) names:**
- Named after the component or function under test, using the exact export name.
- Example: `describe('TaskCard', ...)`, `describe('storage', ...)`
- Nested `describe` blocks MUST describe a specific state or condition:
  `describe('when the column is empty', ...)`

**Test case (`it` / `test`) names:**
- Use the `it('should [do X] when [Y condition]', ...)` form.
- Start with `'should'`; state the expected outcome before the condition.
- Examples:
  - `it('should display the task title when rendered')`
  - `it('should persist the task when saved')`
  - `it('should throw when the storage key is missing')`
- No numbered names (e.g., `'test 1'`) — every name MUST be self-describing.
- No vague names (e.g., `'works correctly'`, `'handles edge case'`).

### §5 — Test Anatomy

Every test MUST follow the **Arrange → Act → Assert (AAA)** pattern with a
clear blank-line separation between each phase:

```ts
it('should persist the task title when saved', () => {
  // Arrange
  const title = 'Write unit tests';
  storageMock.clear();

  // Act
  saveTask({ id: '1', title, status: 'todo' });

  // Assert
  expect(storageMock.getItem(TASKS_KEY)).toContain(title);
});
```

**Setup hooks:**
- Use `beforeEach` for test-specific setup that MUST be repeated for each test.
- `beforeAll` is **prohibited** — it introduces shared state that makes tests
  order-dependent and harder to debug.
- Use `afterEach` to tear down mocks and reset any module-level state.
- `afterAll` is permitted only for releasing external resources (e.g., closing
  a server); it MUST NOT be used to reset test data.

**Test independence (NON-NEGOTIABLE):**
- Every test MUST be runnable in isolation — passing when executed alone via
  `vitest --reporter=verbose` with a specific test name filter.
- No test may depend on the execution order of other tests.
- No shared mutable variables declared outside `beforeEach` scope.
  Exception: read-only constants and pure helper functions are permitted.

**Scope — one concept per test:**
- Each `it` block asserts one logical outcome. Multiple `expect` calls are
  allowed only when they collectively verify a single concept (e.g., checking
  both the visible text and the ARIA role of the same element).
- When a second distinct concept needs asserting, write a second `it` block.

### §6 — Mocking & Test Data

#### Test-Double Strategy

Choose the lightest double that makes the test deterministic:

| Double | When to use | Project example |
|--------|-------------|------------------|
| **Mock** | Replace a browser global or async side-effect you do not own | `vi.stubGlobal('localStorage', ...)`, `vi.stubGlobal('matchMedia', ...)` |
| **Stub** | Override a specific return value for a time- or environment-dependent call | `vi.spyOn(Date, 'now').mockReturnValue(1_000_000)`, `vi.useFakeTimers()` |
| **Fake** | Lightweight in-memory working implementation for the entire abstraction | In-memory `localStorage` (see canonical pattern below) |

**Canonical `localStorage` Fake** (MUST be used in every test that touches storage):
```ts
// src/test-utils/localStorageMock.ts
export const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem:    (key: string)              => store[key] ?? null,
    setItem:    (key: string, val: string) => { store[key] = val; },
    removeItem: (key: string)              => { delete store[key]; },
    clear:      ()                         => { store = {}; },
  };
})();

// In each test file:
beforeEach(() => {
  vi.stubGlobal('localStorage', localStorageMock);
  localStorageMock.clear();
});
```

#### What NOT to Mock

Mocking code you own defeats the purpose of testing it:

- ❌ Do **not** mock `src/services/storage.ts` in component or hook tests —
  test the real service with the Fake above.
- ❌ Do **not** mock `src/utils/` functions — they are pure and fast; call them directly.
- ❌ Do **not** mock React Context — wrap the component under test in the real provider.

#### Test Fixtures & Factory Helpers

For complex or repeated test data, extract factory helpers rather than
inlining raw objects:

```ts
// src/test-utils/factories.ts
export const createTestTask = (overrides: Partial<Task> = {}): Task => ({
  id:        crypto.randomUUID(),
  title:     'Test task',
  status:    'todo',
  createdAt: new Date('2026-01-01').toISOString(),
  ...overrides,
});

export const createTestBoard = (columnCount = 3): Board => ({ /* … */ });
```

Rules:
- Factory helpers live in `src/test-utils/factories.ts`.
- Every factory parameter that is not overridden MUST have a safe, deterministic default.
- Never inline raw object literals across more than one test — extract a factory instead.
- Copy-pasted setup code (more than two copies) MUST be refactored into a shared helper.

#### Custom-Hook Testing

- Use `renderHook` from `@testing-library/react` to test hooks in isolation.
- Wrap in the real provider when the hook consumes a React Context.
- Assert on returned values and state transitions, never on hook internals.

### §7 — Quality Criteria (CRITICAL)

#### What Makes a Good Test

A test is good if and only if it satisfies **all** of the following:

| Criterion | Rule |
|-----------|------|
| **Behavioural** | Tests observable output/side-effect — never internal state or private methods |
| **Meaningful assertion** | Expected value is not derived from the code under test (no tautologies: `expect(x).toBe(x)`) |
| **Single responsibility** | Each `it` block verifies exactly one logical outcome |
| **Fast** | Unit test < 1 s; integration test < 5 s; all tests together < 60 s locally |
| **Deterministic** | Same result on every run, on any machine, in any order |

All expected values (oracles) MUST be validated by a human before merging.
An assertion whose expected value was copy-pasted from the output of the
code under test is prohibited — it proves nothing.

#### Mutation Testing

Mutation testing verifies that tests actually catch defects.
The project uses **Stryker** (`@stryker-mutator/core` +
`@stryker-mutator/vitest-runner`) — the TypeScript/Vitest-native mutation
runner.

> **Dependency gate:** Stryker MUST NOT be installed until an ADR
> (`specs/adrs/adr-002-mutation-testing.md`) is accepted.
> Until then, the 75% mutation-score target is aspirational.

Once active, the minimum mutation score is **75%** (enforced in CI).
Scores below 75% MUST block merge.

#### Hard Quality Gates

A Story MUST NOT be marked Done until every gate passes:

- [ ] `npm run test` — all tests pass, zero failures.
- [ ] `npm run lint` — zero ESLint errors and zero warnings.
- [ ] `tsc --noEmit` — zero TypeScript type errors.
- [ ] Line coverage ≥ 80%, branch coverage ≥ 75% (Vitest coverage-v8).
- [ ] Mutation score ≥ 75% (Stryker, once ADR-002 is accepted).

#### Anti-Patterns (ALL PROHIBITED)

| Anti-pattern | Why it is harmful |
|--------------|-------------------|
| Testing private methods / internal state | Couples tests to implementation; breaks on valid refactors |
| Interdependent tests (order matters) | Makes individual failures misleading and debugging slow |
| Brittle tests (break on refactoring) | Sign that implementation details are being tested, not behaviour |
| Flaky tests (intermittent failures) | Destroys trust in the test suite; MUST be fixed or deleted immediately |
| Tests without assertions | Gives false green; always caught by mutation testing |
| Copy-pasted test logic | Maintenance burden; extract into a factory or helper (see §6) |
| `test.only` / `it.only` in committed code | Silently skips the full suite |
| `test.skip` / `xit` in committed code | Dead test debt; delete or fix |
| Snapshot assertions (`toMatchSnapshot`) | Noise with no regression value — prohibited |
| Tautological assertions (`expect(x).toBe(x)`) | Always passes; proves nothing |
| `console.log` in test files | Pollutes CI output |
| Direct `localStorage` access in tests | Use the Fake from §6 |
| `any` type in test code | TypeScript strict applies to tests too |

### §8 — Tools & Frameworks

#### Static Analysis

| Tool | Configuration | Purpose |
|------|---------------|---------|
| **TypeScript 5** (`tsc`) | `strict: true`, `noEmit: true` in `tsconfig.json` | Type checking — zero errors required |
| **ESLint** | Project `.eslintrc` (Airbnb / Vite-recommended base) | Style & correctness linting |
| **Prettier** | Project `.prettierrc` | Formatting — enforced via `eslint-plugin-prettier` |

#### Unit & Integration Testing

| Role | Package | Notes |
|------|---------|-------|
| **Test runner** | `vitest` (latest stable) | Vite-native; configured in `vite.config.ts` or `vitest.config.ts` |
| **Assertion** | `expect` built into Vitest (Chai-compatible) | No separate assertion library required |
| **Mocking** | `vi` built into Vitest | `vi.mock`, `vi.spyOn`, `vi.stubGlobal`, `vi.useFakeTimers` |
| **Component rendering** | `@testing-library/react` | `render`, `screen`, `within`, `renderHook` |
| **User interactions** | `@testing-library/user-event` | Prefer over `fireEvent` for realistic events |
| **DOM environment** | `jsdom` | Set via `environment: 'jsdom'` in Vitest config |

#### E2E Testing

No E2E framework is active in v1. The `tests/e2e/` directory is reserved.
An ADR MUST be accepted before any E2E tooling is installed.

Recommended options for the ADR decision:
- **Playwright** — the default choice for Vite/React projects.
- **Stagehand** (`@browserbasehq/stagehand`) — AI-native browser automation
  built on Playwright; enables natural-language step descriptions alongside
  standard locators. Suitable if AI-assisted test authoring is desired.

#### Coverage & Mutation

| Tool | Package | Threshold |
|------|---------|----------|
| **Coverage** | `@vitest/coverage-v8` | Line ≥ 80%, Branch ≥ 75% |
| **Mutation testing** | `@stryker-mutator/core` + `@stryker-mutator/vitest-runner` | Score ≥ 75% |

> **Dependency gate:** Both `@vitest/coverage-v8` and the Stryker packages
> require an accepted ADR before being added to `package.json`.
> Coverage reporting is available today via `vitest --coverage` if the
> package is already present; Stryker requires `adr-002-mutation-testing.md`.

#### Execution Commands (npm, package manager: npm)

```bash
# Static analysis
npm run typecheck          # npx tsc --noEmit
npm run lint               # npx eslint src --ext .ts,.tsx --max-warnings 0

# Tests
npm test                   # vitest run (all unit + integration tests)
npm run test:unit          # vitest run src/components src/services src/utils src/hooks
npm run test:integration   # vitest run src/features
npm run test:e2e           # vitest run tests/e2e  ← NOT active until E2E ADR accepted
npm run test:watch         # vitest  (interactive watch mode during development)

# Coverage
npm run coverage           # vitest run --coverage  (requires @vitest/coverage-v8)

# Mutation testing
npm run mutation           # npx stryker run  ← NOT active until ADR-002 accepted
```

Add these scripts to `package.json` `"scripts"` block. Commands marked
← NOT active MUST remain in `package.json` but MUST exit with an
explanatory error message until the required ADR is accepted.

#### Pre-Commit Hook

The pre-commit hook runs the fast gates only (must complete in < 30 s):

```
typecheck → lint → unit tests
```

Implementation: **Husky** + **lint-staged** (requires a dedicated ADR before
installation). Until the hook is active, developers MUST run
`npm run typecheck && npm run lint && npm run test:unit` manually before
every commit.

#### CI/CD Pipeline (main branch)

All of the following MUST pass before a PR is merged into `main`:

```
1. npm run typecheck       ← TypeScript strict check
2. npm run lint            ← ESLint zero-warning gate
3. npm test                ← All unit + integration tests
4. npm run test:e2e        ← E2E tests (once ADR accepted)
5. npm run coverage        ← Enforce line ≥ 80%, branch ≥ 75%
6. npm run mutation        ← Stryker score ≥ 75% (once ADR-002 accepted)
```

Steps 4 and 6 are gated behind their respective ADRs and MUST be skipped
(not failed) in CI until those ADRs are accepted.

## Technology Stack & Dependency Governance

The canonical tech stack is defined in `AGENTS.md` and MUST NOT be changed
without an ADR:

| Layer | Technology |
|-------|-----------|
| UI Framework | React 18 (functional components only) |
| Build Tool | Vite |
| Language | TypeScript (strict) |
| Styling | CSS Modules |
| State | `useState` / `useReducer` + Context |
| Persistence | `localStorage` via `src/services/storage.ts` |
| Drag-and-Drop | `@dnd-kit/core` v6 — see ADR-001 |
| Testing | Vitest + React Testing Library |
| Linting | ESLint + Prettier |

Adding, upgrading, or removing any dependency MUST be preceded by an accepted ADR
stored under `specs/adrs/`. The `@dnd-kit/sortable` package MUST NOT be imported
until reorder-within-column is in scope and covered by a new ADR (see ADR-001).

## Development Workflow

When implementing a Story, the following steps MUST be executed in order:

1. **Read the Story file** — understand all acceptance criteria before writing code.
2. **Check upstream dependencies** — confirm all prerequisite Stories/Epics are done.
3. **Check relevant ADRs** — honour all accepted technical decisions.
4. **Write tests first (TDD)** — one test per acceptance criterion; tests MUST fail initially.
5. **Implement** — minimum code to make the tests pass; no gold-plating.
6. **Refactor** — improve clarity without changing behaviour.
7. **Quality gate** — run `npm run lint && npm run test`; both MUST pass.
8. **Update Story status** — set to `Done` in the spec file.

All primary interactions with the board MUST be completable via keyboard in ≤ 3
keystrokes. The board MUST be interactive in < 1 second on a modern laptop (no
network dependency). Tasks MUST survive a full browser refresh with zero data loss.

## Governance

This constitution supersedes all other project practices. Any amendment MUST:

1. Be proposed as a pull request with a clear rationale.
2. Increment the version number following semantic versioning
   (MAJOR: principle removal/redefinition; MINOR: new principle or section;
   PATCH: clarifications or wording fixes).
3. Update `LAST_AMENDED_DATE` to the date of ratification.
4. Propagate any structural changes to the templates under `.specify/templates/`.

All code reviews MUST verify compliance with principles I–V before approval.
The `AGENTS.md` file serves as the runtime coding-standards reference for AI
assistants and MUST remain consistent with this constitution.

**Version**: 1.4.0 | **Ratified**: 2026-05-15 | **Last Amended**: 2026-05-15

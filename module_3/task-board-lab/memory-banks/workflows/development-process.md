# Development Workflow: Personal Task Board

This document defines the required development workflow for the Personal Task Board. It is written for AI assistants and developers who need a deterministic process from idea to production.

**Primary references:** [AGENTS.md](../../AGENTS.md), [PRD](../../specs/prds/prd-task-board.md), [Domain Glossary](../domain/glossary.md), [Coding Standards](../conventions/coding-standards.md)

---

## 1. Development Process From Idea to Production

### 1.1 Workflow Stages

| Stage | Entry Criteria | Required Actions | Exit Criteria |
|-------|----------------|------------------|---------------|
| Idea | A problem, enhancement, or bug is identified | Record the idea in spec language; describe the user outcome and constraints | Idea is written clearly enough to compare against the PRD |
| Spec | The idea needs implementation | Create or update PRD, Epic, and Story files; define acceptance criteria; identify dependencies | Story is unambiguous, testable, and within scope |
| Ready for Development | Story is approved and dependencies are complete | Read relevant specs, ADRs, and memory banks; confirm implementation constraints | Story can be implemented without further product clarification |
| Implementation | Story work starts | Write tests first, implement the smallest change that satisfies the acceptance criteria, keep code aligned with standards | All story acceptance criteria are met locally |
| Verification | Code is implemented | Run lint, tests, and any targeted checks; fix failures before review | Local checks pass and the branch is review-ready |
| Review | Pull request is open | Request review, address comments, avoid scope creep | PR is approved and checks are green |
| Merge | Review is complete | Merge via pull request only | Main branch contains the approved change |
| Production | Release is promoted | Deploy from main or a tagged release depending on release policy | Production deployment succeeds and is validated |

### 1.2 Mandatory Order of Work

1. Read the relevant Story in `specs/stories/`.
2. Confirm the Story acceptance criteria are complete and testable.
3. Check upstream dependencies and the active ADRs.
4. Write or update tests before implementation.
5. Implement the minimal code needed to satisfy the Story.
6. Run validation locally.
7. Open a pull request.
8. Merge only after approval and passing checks.
9. Deploy from the merged result.

### 1.3 Non-Negotiable Rules

- No implementation work starts without a Story.
- No story is complete until it is reflected in the spec status.
- No direct edits are made to main.
- No deployment occurs from an unreviewed branch.
- No new dependencies are added without an ADR.

---

## 2. Branching Strategy: Simple GitHub Flow

### 2.1 Branch Model

- `main` is the protected integration branch.
- Create one short-lived branch per Story, bug fix, or small refactor.
- Branch names should be descriptive and traceable to the work item.

**Recommended patterns:**
- `story/02-s03-validate-task-inputs`
- `fix/delete-confirmation-button`
- `chore/update-glossary`

### 2.2 GitHub Flow Rules

1. Branch from `main`.
2. Make focused commits that match the Story scope.
3. Keep the branch up to date with `main` only if needed to resolve conflicts.
4. Open a pull request early if feedback would help.
5. Merge only after CI passes and review is approved.
6. Delete the branch after merge.

### 2.3 Branch Scope Constraints

- One branch should normally map to one Story.
- Do not mix unrelated fixes into the same branch.
- Do not rebase or rewrite shared history after review has started unless the team explicitly agrees.

---

## 3. Pull Request Process and Code Review Checklist

### 3.1 Pull Request Requirements

Every pull request must include:

- A concise summary of the Story or task.
- Links to the related PRD, Epic, or Story.
- A description of what changed.
- A note about any non-obvious implementation decisions.
- Evidence that lint and tests passed.
- Screenshots or short videos if the change affects UI behavior.

### 3.2 Review Process

1. Author opens a PR only after local verification passes.
2. Reviewer checks the PR against the Story acceptance criteria and coding standards.
3. Reviewer comments on correctness, readability, test quality, and scope.
4. Author addresses feedback and pushes updates.
5. Reviewer rechecks the updated diff and approves when ready.
6. PR merges only after required checks are green.

### 3.3 Code Review Checklist

**Scope and Spec**
- [ ] The PR matches the Story scope.
- [ ] All acceptance criteria are implemented.
- [ ] No out-of-scope functionality was added.
- [ ] Spec files are updated if status or acceptance criteria changed.

**Code Quality**
- [ ] Code follows the naming and file structure rules in [Coding Standards](../conventions/coding-standards.md).
- [ ] No `any` types were introduced.
- [ ] React components use explicit return types.
- [ ] localStorage access goes only through the storage service.
- [ ] No class components, Redux, or backend code were added.

**Testing**
- [ ] Tests exist for every user-facing behavior changed by the PR.
- [ ] Service and utility changes have unit tests.
- [ ] Component interactions have RTL tests.
- [ ] localStorage is mocked in tests.
- [ ] No snapshot tests were added.

**Accessibility and UX**
- [ ] Keyboard interactions still work.
- [ ] Focus behavior is correct.
- [ ] Error states are visible and understandable.
- [ ] UI text matches the glossary and PRD terminology.

**Safety**
- [ ] No accidental data loss paths were introduced.
- [ ] Error handling is present for storage failures.
- [ ] No unreviewed dependencies were added.

---

## 4. Testing Strategy With Coverage Requirements

### 4.1 Test Pyramid

| Test Type | Purpose | Required Scope |
|-----------|---------|----------------|
| Unit tests | Verify pure logic and service behavior | All `services/` and `utils/` functions |
| Component tests | Verify user interactions and rendering | All interactive UI components |
| Integration-style UI tests | Verify cross-component workflows | Key board flows such as create, edit, delete, move |

### 4.2 Coverage Requirements

- `services/` must maintain at least 80% line coverage.
- `utils/` must maintain at least 80% line coverage.
- User interactions must be tested for every feature added or changed.
- Any bug fix should include a regression test that fails before the fix and passes after.

### 4.3 Test Requirements by Change Type

| Change Type | Minimum Test Requirement |
|-------------|--------------------------|
| Service logic | Unit tests for success and failure paths |
| Utility functions | Unit tests for normal, boundary, and invalid input |
| Component UI | RTL tests for click, input, submit, and keyboard behavior |
| localStorage behavior | Mocked storage tests for save, load, and quota failure |
| Drag-and-drop behavior | Interaction test covering drop success and invalid drop recovery |

### 4.4 Test Execution Order

1. Run the smallest targeted test relevant to the change.
2. Run the full test suite.
3. Run lint after tests or before merge if the change touches multiple files.
4. Fix failures before requesting review.

### 4.5 Test Data Rules

- Use explicit fixtures with meaningful task titles and column names.
- Avoid hidden coupling between tests.
- Reset mocked storage and DOM state between tests.
- Keep test names descriptive and behavior-focused.

---

## 5. Deployment Process and Rollback Procedure

### 5.1 Deployment Process

1. Merge the approved PR into `main`.
2. CI runs lint, tests, and build validation.
3. If CI passes, deploy the built static assets to the target hosting environment.
4. Verify the deployed app loads, renders the board, and preserves saved data.
5. Confirm the release against the Story acceptance criteria or release checklist.

### 5.2 Deployment Rules

- Deployment must use the output of a successful build.
- Deployment must not include unmerged branch changes.
- Deployment should be repeatable and reproducible from source control.
- Production deployment must preserve existing localStorage data in the browser.

### 5.3 Release Validation Checklist

- [ ] App loads without console errors.
- [ ] Board renders the expected columns.
- [ ] Existing tasks are restored correctly.
- [ ] Create, edit, move, and delete actions still work.
- [ ] Keyboard shortcuts still function.
- [ ] Storage errors are handled without crashing the app.

### 5.4 Rollback Procedure

If a deployment causes a production issue, follow this order:

1. Stop promoting the current release.
2. Revert the deployment to the last known good build or release tag.
3. Confirm the app is operational again.
4. Investigate the root cause in the failed release branch or commit.
5. Add or update a test that would have prevented the failure.
6. Re-deploy only after the fix is validated locally and in review.

### 5.5 Rollback Triggers

Rollback is required if any of the following occur:

- The app fails to load.
- Existing board state is lost or corrupted.
- Critical interactions such as create, edit, move, or delete break.
- Keyboard shortcuts stop working.
- A storage regression causes data loss or repeated errors.

---

## 6. AI Assistant Operating Rules

- Always locate the relevant Story before writing code.
- Always check the glossary for project-specific terms before drafting new copy.
- Always confirm test coverage expectations before implementation.
- Always keep branches narrow and reviewable.
- Always treat deployment as a controlled step with rollback readiness.

---

## 7. Summary of Required Gates

| Gate | Must Be True Before Proceeding |
|------|-------------------------------|
| Start implementation | Story exists, dependencies are clear, acceptance criteria are testable |
| Open PR | Tests pass locally, lint passes locally, implementation matches scope |
| Merge | Review approved, CI green, no unresolved comments |
| Deploy | Build succeeded, release validated, rollback path available |


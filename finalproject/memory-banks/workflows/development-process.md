# Development Process — InnovatEPAM Portal

**Purpose:** Authoritative reference for how work flows from a user story to production code. AI assistants and contributors must follow this process when implementing any feature, writing tests, or preparing code for review. Read this alongside `conventions/coding-standards.md` (how to write code) and `architecture/overview.md` (what the system looks like).

**Last updated:** 2026-05-15  
**Applies to:** All Phase 1 development (and subsequent phases until this document is updated)

---

## 1. Development Process — Idea to Production

Every unit of work originates from a User Story in `specs/stories/`. No code is written without a traceable story. The workflow is linear and sequential within a story; stories within the same sprint may be worked in parallel by different contributors.

```
User Story (specs/stories/US-###-*.md)
        │
        ▼
① Read & Understand
   - Read the story file: personas, ACs, Technical Notes, DoD
   - Read parent Epic (specs/epics/EPIC-###-*.md) for context
   - Read memory-banks/architecture/overview.md if the story touches
     a new component, endpoint, or data table
   - Read memory-banks/domain/glossary.md if the story uses domain terms
        │
        ▼
② Create Feature Branch
   - Branch from main: git checkout -b feat/US-###-<short-title>
   - See Section 2 for full branching rules
        │
        ▼
③ Implement — Backend First
   - Write Pydantic schema(s) in app/schemas/<domain>.py
   - Write SQLAlchemy model changes / migration in migrations/versions/
   - Write service function(s) in app/services/<domain>_service.py
   - Write FastAPI router function(s) in app/routers/<domain>.py
   - Wire router into app/main.py if new
   - Run: ruff check . (zero errors before moving to frontend)
        │
        ▼
④ Implement — Frontend
   - Write API client function(s) in src/api/<domain>.ts
   - Write React page or component in src/pages/ or src/components/
   - Wire route in src/App.tsx if new page
   - Run: eslint . --max-warnings 0 && prettier --check . (zero errors)
        │
        ▼
⑤ Write Tests (alongside or immediately after implementation)
   - Backend: tests/test_<module>.py — happy path + all AC unhappy paths
   - Frontend: tests/<subdirectory>/<Component>.test.tsx
   - Run full test suite locally before pushing:
       Backend:  pytest --cov=app --cov-report=term-missing
       Frontend: npx vitest run --coverage
   - Coverage must not drop below thresholds (80% backend / 70% frontend)
        │
        ▼
⑥ Self-Review (before opening PR)
   - Re-read every AC in the story file — verify each one passes
   - Run the quality checklist from coding-standards.md Section 7
   - Check for leftover TODO without username/reference
   - Check no secrets, tokens, or passwords are in the diff
        │
        ▼
⑦ Open Pull Request
   - See Section 3 for PR format and review process
        │
        ▼
⑧ Code Review & CI
   - Reviewer checks the code review checklist (coding-standards.md §7)
   - CI pipeline runs: lint → test → coverage threshold → build
   - All CI checks must be green before merge
        │
        ▼
⑨ Merge to main
   - Squash-merge (preferred) to keep main history readable
   - Commit message format: feat(US-###): <story title>
   - Delete the feature branch after merge
        │
        ▼
⑩ Deploy to Staging (automatic on merge to main)
   - Smoke-test the AC scenarios manually on staging
   - If staging smoke test fails: open a fix branch immediately (hotfix/US-###-<issue>)
        │
        ▼
⑪ Deploy to Production (manual approval gate)
   - See Section 5 for deployment and rollback procedure
```

---

## 2. Branching Strategy

### Branch Types

| Branch | Pattern | Purpose | Merges Into |
|--------|---------|---------|-------------|
| `main` | `main` | Production-ready code; always deployable | — |
| Feature | `feat/US-###-<short-title>` | One user story, one branch | `main` |
| Bug fix | `fix/US-###-<short-title>` | Fixing a broken AC after merge | `main` |
| Hotfix | `hotfix/<short-description>` | Critical production bug fix | `main` |
| Phase branch | `phase-##` | Integration branch for a full phase before it is production-ready | `main` (when phase complete) |

### Phase Branch Rules (from `00_PROJECT_OVERVIEW.md`)

The project is structured across 7 phases. Phase branches are used when a phase's stories are too interdependent to ship individually (e.g., Phase 5 multi-stage review requires all 4 stages to be coherent before any part is useful to users).

- **Phase 1 (Core Portal):** No phase branch needed — stories are independently shippable (each story delivers user-visible value). Merge feature branches directly to `main` as stories complete.
- **Phases 2–7:** Use a `phase-##` integration branch. Feature branches for that phase merge into `phase-##`. When all stories in the phase are complete and tested on the phase branch, `phase-##` merges to `main` as a single integration.

```
Phase 1 workflow (direct to main):
  feat/US-001-register → main
  feat/US-002-login    → main
  feat/US-003-logout   → main

Phase 2+ workflow (via phase branch):
  feat/US-021-dynamic-category-form → phase-02
  feat/US-022-conditional-fields    → phase-02
  phase-02 (all stories done + tested) → main
```

### Branch Naming Rules

- Use the US-### prefix from the story ID: `feat/US-011-evaluator-dashboard`
- No spaces; use hyphens only
- Short-title: 3–5 words maximum, kebab-case, no stop words
- Never commit directly to `main` — all changes via PR

### Commit Message Format

```
<type>(US-###): <imperative verb phrase>

Types:
  feat     — new feature for a user story
  fix      — bug fix
  test     — adding or fixing tests only
  refactor — code restructure with no behaviour change
  chore    — build config, dependency update, migration only
  docs     — documentation changes only

Examples:
  feat(US-011): add paginated evaluator dashboard endpoint
  fix(US-013): correct business day calculation at month boundary
  test(US-014): add unhappy path for missing evaluation comment
  chore(US-018): add is_active column migration
```

---

## 3. Pull Request Process and Code Review Checklist

### PR Format

Every PR must include the following sections in its description:

```markdown
## Story
US-### — [Story title] (link to specs/stories/US-###-*.md)

## Summary of Changes
[2–4 sentences describing what was built. What endpoints/components were added or changed?]

## AC Verification
- [ ] AC-1: [brief description of how it was tested]
- [ ] AC-2: [brief description]
- [ ] AC-3: [brief description]
... (one line per AC from the story)

## Test Coverage
- Backend: [current % — must be ≥ 80%]
- Frontend: [current % — must be ≥ 70%]

## Checklist
- [ ] ruff check . exits 0
- [ ] eslint . --max-warnings 0 exits 0
- [ ] prettier --check . exits 0
- [ ] pytest --cov exits 0, coverage ≥ 80%
- [ ] vitest --coverage exits 0, coverage ≥ 70%
- [ ] No hardcoded secrets or tokens in diff
- [ ] No [PLACEHOLDER] tokens in any committed spec file
```

### Code Review Checklist

Reviewers must verify all items in each category before approving.

#### Correctness
- [ ] Every AC from the story file is implemented and verifiable
- [ ] RBAC guard applied to every new protected endpoint (correct role)
- [ ] All input validated server-side via Pydantic — client-side validation is supplementary only
- [ ] Status transitions follow the state machine (Submitted → Under Review → Accepted/Rejected only)
- [ ] Response shapes match the documented Pydantic schema in `app/schemas/`

#### Security
- [ ] No raw f-string SQL — all DB queries use SQLAlchemy parameterised statements
- [ ] File uploads validate MIME type and file size server-side (`app/utils/file_validation.py`)
- [ ] User-supplied strings stored in the DB are sanitised (HTML-escaped on output)
- [ ] No passwords, JWT secrets, bcrypt hashes, or tokens appear in logs or error messages
- [ ] CORS configuration not widened beyond the approved origin list

#### Code Quality
- [ ] No function exceeds 40 lines (Python) or 50 lines (TypeScript/TSX)
- [ ] No logic duplicated — shared code lives in `app/utils/`, `src/utils/`, or `src/hooks/`
- [ ] Any TODO includes a `(username)` and a `US-###` reference
- [ ] New DB queries on filterable columns have corresponding index migrations

#### Test Quality
- [ ] Happy path tested for every new endpoint and service function
- [ ] At least one unhappy path (error, boundary, empty state) per AC
- [ ] No real HTTP requests in frontend component tests — all API calls mocked via `vi.mock`
- [ ] Test names are descriptive: `test_mark_idea_under_review_returns_422_for_terminal_status`

#### Spec Alignment
- [ ] Endpoint path and HTTP method match the story's Technical Notes exactly
- [ ] Field names in DB, API, and UI match those documented in `domain/glossary.md`
- [ ] Story file's Definition of Done checklist is fully ticked

### Review Turnaround

- Reviewer must respond within **1 business day** of PR opening.
- Author must address all review comments within **1 business day** of feedback.
- A PR with no response for 2 business days may be escalated to the team lead.
- Only one approving review is required to merge (Phase 1 team size).

---

## 4. Testing Strategy and Coverage Requirements

### Strategy Overview

Testing is **not an afterthought** — tests are written alongside implementation (steps ⑤ in Section 1), not after the PR is opened. The goal is to make the CI pipeline the authoritative quality gate.

### Test Layers

#### Layer 1 — Unit Tests (backend services and utilities)

**What:** Individual service functions and utility functions in isolation. No FastAPI, no DB.  
**Tools:** pytest + `unittest.mock` or `pytest-mock`  
**Coverage target:** Every public service function must have at minimum a happy-path test and one unhappy-path test.  
**Example:**
```python
# test_business_days.py
def test_idea_created_friday_checked_monday_is_zero_business_days():
    created = datetime(2026, 5, 15, 17, 0)  # Friday 17:00
    checked = datetime(2026, 5, 18, 9, 0)   # Monday 09:00
    assert calculate_business_days(created, checked) == 0
```

#### Layer 2 — Integration Tests (backend API endpoints)

**What:** Full HTTP request/response cycle using FastAPI's `TestClient`. Uses an in-memory SQLite test database — not the development database.  
**Tools:** pytest + `fastapi.testclient.TestClient` + `pytest-cov`  
**Setup:** `tests/conftest.py` provides: `test_db` (in-memory SQLite), `client` (TestClient), `submitter_token`, `evaluator_token`, `admin_token` fixtures.  
**Coverage target:** Every router endpoint must have at minimum: authenticated success (201/200), unauthenticated (401), wrong role (403), and at least one business rule violation (422/404).

```python
# test_evaluations.py
def test_mark_under_review_returns_422_for_accepted_idea(client, evaluator_token, accepted_idea):
    response = client.patch(
        f"/api/admin/ideas/{accepted_idea.id}/status",
        json={"status": "under_review"},
        headers={"Authorization": f"Bearer {evaluator_token}"}
    )
    assert response.status_code == 422
    assert "Invalid status transition" in response.json()["detail"]
```

#### Layer 3 — Component Tests (frontend)

**What:** React components rendered in isolation with mocked API responses.  
**Tools:** Vitest + React Testing Library + `vi.mock`  
**Coverage target:** Every page component and every reusable component that contains conditional logic must have: renders-correctly (snapshot or structural assertion), user interaction (click, type, submit), and error/empty state tests.

```typescript
// EvaluatorDashboard.test.tsx
it('shows overdue badge for ideas open more than 5 business days', () => {
  vi.mocked(fetchIdeas).mockResolvedValue([{ ...mockIdea, is_overdue: true }])
  render(<EvaluatorDashboard />)
  expect(screen.getByText('Overdue')).toBeInTheDocument()
})
```

### Coverage Requirements

| Layer | Tool | Minimum | CI Enforcement |
|-------|------|---------|----------------|
| Backend (all layers combined) | pytest-cov | **≥ 80%** | CI fails; PR cannot merge |
| Frontend (all components) | Vitest `--coverage` | **≥ 70%** | CI fails; PR cannot merge |

**Excluded from coverage measurement:**
- `migrations/` — Alembic-generated files
- `tests/conftest.py` — fixture setup only
- `src/main.tsx` — app entry point
- `src/components/ui/` — shadcn/ui generated files (do not edit or test manually)

### Running Tests Locally

```bash
# Backend — from backend/ directory
pytest --cov=app --cov-report=term-missing --cov-fail-under=80

# Frontend — from frontend/ directory
npx vitest run --coverage --reporter=verbose
```

Both commands must exit with code 0 before opening a PR.

---

## 5. Deployment Process and Rollback Procedure

### Environments

| Environment | Trigger | Purpose | Database |
|------------|---------|---------|----------|
| **Local** | Developer's machine | Active development, rapid iteration | SQLite local file (`dev.db`) |
| **Staging** | Automatic on merge to `main` | Integration testing, UAT, smoke tests | SQLite persistent volume |
| **Production** | Manual approval after staging smoke test passes | Live system | SQLite persistent volume + daily backup |

### Deployment Pipeline

```
Merge to main
      │
      ▼
CI pipeline (automatic)
  ├── ruff check .              → must exit 0
  ├── eslint . --max-warnings 0 → must exit 0
  ├── pytest --cov-fail-under=80 → must exit 0
  ├── vitest --coverage          → must exit 0
  └── vite build                 → must exit 0
      │
      ▼  (all checks green)
Deploy to STAGING (automatic)
  ├── Run Alembic migrations: alembic upgrade head
  ├── Start uvicorn (backend)
  └── Serve Vite build artefact (frontend static files)
      │
      ▼
Staging smoke tests (manual — 10–15 min)
  Run the smoke test checklist (see below)
      │
      ├── PASS → Request production deployment approval
      └── FAIL → Open hotfix/ branch immediately; do NOT promote to production
      │
      ▼  (approval granted)
Deploy to PRODUCTION
  ├── Take manual SQLite backup BEFORE applying migrations
  ├── Run Alembic migrations: alembic upgrade head
  ├── Restart uvicorn (zero-downtime: start new → health check → stop old)
  └── Serve updated Vite build artefact
      │
      ▼
Post-deployment verification (5 min)
  Run abbreviated smoke test checklist on production
```

### Staging Smoke Test Checklist

Run manually after every staging deployment. Each item must pass before production promotion.

| # | Scenario | Expected Result |
|---|----------|----------------|
| 1 | Register a new user with a unique email | Account created; redirected to dashboard |
| 2 | Log in with the new account | JWT issued; role-appropriate dashboard visible |
| 3 | Submit an idea with all required fields and one attachment | Idea created with status "Submitted" |
| 4 | Log in as an Evaluator account; view evaluator dashboard | New idea appears in list |
| 5 | Mark the idea as "Under Review" | Status badge updates; submitter notification queued |
| 6 | Accept the idea with an evaluation comment | Status changes to "Accepted"; comment visible |
| 7 | Log in as the submitter; open "My Ideas" | Idea shows "Accepted" status and evaluator comment |
| 8 | Log in as Admin; open User Management | User list loads; search by email returns correct user |
| 9 | Open Admin Metrics Dashboard | Counts display correctly (at least 1 submission visible) |
| 10 | Attempt to access `/admin/users` as a Submitter | Redirected to "Access Denied" page |

### Rollback Procedure

A rollback is triggered when: (a) the staging smoke test fails and a quick fix is not possible within 30 minutes, or (b) a production defect is detected that cannot be patched in under 1 hour.

#### Step 1 — Assess severity

| Severity | Condition | Action |
|----------|-----------|--------|
| **Critical** | Core user flow broken (login, submission, evaluation) | Immediate rollback |
| **High** | Feature regression but core flows work | Patch within 2 hours; rollback if patch fails |
| **Medium** | Visual or non-blocking issue | Patch in next deployment; no rollback |

#### Step 2 — Rollback production (for Critical / failed High patch)

```bash
# 1. Identify the last known-good git tag or commit SHA
git log --oneline main | head -20

# 2. Create a rollback branch from the known-good SHA
git checkout -b hotfix/rollback-to-<sha> <sha>

# 3. Deploy the rollback branch to production using the same pipeline
#    (CI must still pass on the rollback commit)

# 4. Roll back the database migration (if the new deployment added migrations)
alembic downgrade -1      # one step back
# OR to a specific revision:
alembic downgrade <revision-id>

# 5. Restore the pre-deployment SQLite backup if schema downgrade is insufficient
#    Backup location: /backups/sqlite/pre-deploy-<timestamp>.db
cp /backups/sqlite/pre-deploy-<timestamp>.db /data/app.db
systemctl restart innovatepam-backend
```

#### Step 3 — Restore from daily backup (for data corruption or catastrophic failure)

```bash
# Daily backups are stored at: /backups/sqlite/daily-<YYYY-MM-DD>.db
# Retention: 30 days (NFR-R2)
# RTO target: 4 hours | RPO target: 24 hours (NFR-R3)

# 1. Stop the application
systemctl stop innovatepam-backend

# 2. Replace the database with the most recent backup
cp /backups/sqlite/daily-$(date -d "yesterday" +%Y-%m-%d).db /data/app.db

# 3. Re-apply any Alembic migrations that were applied after the backup
alembic upgrade head

# 4. Restart the application
systemctl start innovatepam-backend

# 5. Run abbreviated smoke test to confirm recovery
```

#### Step 4 — Post-rollback actions (always required)

- [ ] Open a `hotfix/` branch to address the root cause
- [ ] Write a test that would have caught the defect before it reached production
- [ ] Add the failure scenario to the staging smoke test checklist if not already covered
- [ ] Document the incident: what broke, when, why, what the fix was

### Database Backup Schedule

| Backup type | Frequency | Retention | Location |
|-------------|-----------|-----------|----------|
| Pre-deployment snapshot | Every production deployment | 7 most recent | `/backups/sqlite/pre-deploy-<timestamp>.db` |
| Daily automated backup | 02:00 UTC (off-peak) | 30 days | `/backups/sqlite/daily-<YYYY-MM-DD>.db` |

Backups are verified automatically after creation (SQLite integrity check: `sqlite3 backup.db "PRAGMA integrity_check"`). If integrity check fails, an alert is raised and the backup is flagged as corrupted.

---

## Quick Reference

| Task | Command |
|------|---------|
| Create feature branch | `git checkout -b feat/US-###-<short-title>` |
| Run backend linter | `ruff check .` |
| Run frontend linter | `eslint . --max-warnings 0 && prettier --check .` |
| Run backend tests + coverage | `pytest --cov=app --cov-report=term-missing --cov-fail-under=80` |
| Run frontend tests + coverage | `npx vitest run --coverage` |
| Apply DB migrations | `alembic upgrade head` |
| Roll back one migration | `alembic downgrade -1` |
| Check DB integrity | `sqlite3 app.db "PRAGMA integrity_check"` |
| Squash-merge commit format | `feat(US-###): <imperative verb phrase>` |

---

## Revision History

| Version | Date       | Author                   | Changes       |
|---------|------------|--------------------------|---------------|
| 1.0     | 2026-05-15 | InnovatEPAM Product Team | Initial draft |

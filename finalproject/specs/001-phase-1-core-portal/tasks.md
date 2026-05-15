# Tasks: Phase 1 Core Portal — InnovatEPAM Portal

**Input**: Design documents from `specs/001-phase-1-core-portal/`  
**Prerequisites**: [plan.md](./plan.md) · [spec.md](./spec.md) · [research.md](./research.md) · [data-model.md](./data-model.md) · [contracts/rest-api.md](./contracts/rest-api.md) · [quickstart.md](./quickstart.md)

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Parallelisable — different files, no dependency on an incomplete task
- **[US#]**: Parent user story — required for all story-phase tasks
- All paths assume `backend/` + `frontend/` at repository root (see plan.md)

---

## Phase 1: Setup

**Purpose**: Project scaffolding and tooling. No story dependencies.

- [ ] T001 Create `backend/` and `frontend/` directories with the layout defined in plan.md
- [ ] T002 Initialise Python virtualenv, create `backend/requirements.txt` with all Phase 1 dependencies from quickstart.md, and create `backend/.env.example`
- [ ] T003 [P] Scaffold React 18 + Vite + TypeScript frontend with `npm create vite@latest frontend -- --template react-ts`; create `frontend/.env.example`
- [ ] T004 [P] Configure Ruff in `backend/pyproject.toml` (lint + format rules, line-length 100)
- [ ] T005 [P] Configure ESLint + Prettier in `frontend/` (`eslint.config.js`, `.prettierrc`)
- [ ] T006 [P] Configure Tailwind CSS in `frontend/` (`tailwind.config.ts`, import in `index.css`)
- [ ] T007 [P] Initialise shadcn/ui in `frontend/` (`npx shadcn-ui@latest init`); generated components go to `frontend/src/components/ui/`

**Checkpoint**: Repository has full directory skeleton; lint commands pass on empty project.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before any user story begins.  
**⚠️ CRITICAL**: All user story phases depend on this phase being complete.

- [ ] T008 Create `backend/app/config.py` — Pydantic `BaseSettings` loading `DATABASE_URL`, `JWT_SECRET_KEY`, `FILE_STORAGE_PATH`, `SMTP_*` from environment
- [ ] T009 Create `backend/app/database.py` — SQLAlchemy 2.x synchronous engine + `SessionLocal` factory + `get_db` dependency; `Base` declarative base
- [ ] T010 Create `backend/app/main.py` — FastAPI app factory; CORS middleware; assembles routers only (zero business logic)
- [ ] T011 Create `backend/app/deps.py` — `get_current_user` (reads `role` + `is_active` from DB using JWT `sub` claim) and `require_role(role)` dependency factory
- [ ] T012 [P] Create `backend/app/models/user.py` — `User` SQLAlchemy model (id, email UNIQUE, hashed_password, role, is_active, created_at)
- [ ] T013 [P] Create `backend/app/models/idea.py` — `Idea` model (id, submitter_id FK, title, description, category, expected_impact, status, created_at, status_changed_at); indexes on submitter_id, status, created_at
- [ ] T014 [P] Create `backend/app/models/attachment.py` — `Attachment` model (id, idea_id FK UNIQUE, display_filename, mime_type, file_size_bytes, storage_path, uploaded_at)
- [ ] T015 [P] Create `backend/app/models/evaluation.py` — `Evaluation` model (id, idea_id FK UNIQUE, evaluator_id FK, decision, comment, evaluated_at)
- [ ] T016 [P] Create `backend/app/models/notification.py` — `Notification` model (id, recipient_id FK, idea_id FK, notification_type, payload TEXT, is_read, created_at)
- [ ] T017 [P] Create `backend/app/models/refresh_token.py` — `RefreshToken` model (id, user_id FK, token_hash UNIQUE, expires_at, created_at)
- [ ] T018 [P] Create `backend/app/models/login_attempt.py` — `LoginAttempt` model (id, email, attempted_at); composite index on (email, attempted_at)
- [ ] T019 Configure Alembic in `backend/alembic/` (`alembic init`, update `env.py` to use `Base.metadata` + `DATABASE_URL` from config); generate and run initial migration creating all 7 tables
- [ ] T020 Create `frontend/src/api/client.ts` — axios instance pointing at `VITE_API_BASE_URL`; request interceptor attaches `Authorization: Bearer <access_token>`; response interceptor handles 401 → token refresh → retry once
- [ ] T021 Create `frontend/src/stores/authStore.ts` — Zustand store holding `accessToken`, `user` (id, email, role), `setAuth`, `clearAuth`
- [ ] T022 Create `frontend/src/App.tsx` — React Router v6 with protected route wrapper; role-based redirect after login (submitter → `/submitter`, admin → `/evaluator`); redirect unknown roles to login
- [ ] T069 Create `backend/app/services/utils.py` — `business_days_elapsed(start: date, end: date) → int` using stdlib `datetime`; Mon–Fri counting only; `> 5` threshold (not `≥ 5`). **Shared utility required by T034, T053, T057.**
- [ ] T060 [P] Create `backend/tests/conftest.py` — in-memory SQLite engine (`sqlite:///:​:memory:`), `create_all`, `TestClient`, per-test transaction rollback fixture, helper to mint test JWTs

**Checkpoint**: `alembic upgrade head` succeeds; backend starts with `uvicorn app.main:app --reload`; frontend compiles; `pytest tests/` runs against in-memory DB.

---

## Phase 3: User Story 1 — Authentication & Identity (Priority: P1) 🎯 MVP

**Goal**: Register, login, logout, role-appropriate dashboard, 403 guards, brute-force lockout.  
**FRs**: FR-001, FR-002, FR-003, FR-004, FR-005, FR-022  
**Stories**: US-001, US-002, US-003, US-004, US-005

**Independent Test**: Register → login → confirm role dashboard → attempt forbidden route → confirm 403 → logout → confirm session ended → attempt login with wrong password 5× in 15 min → confirm 429 with lockout message.

- [ ] T023 [P] [US-001] Create `backend/app/schemas/user.py` — Pydantic v2 schemas: `UserRegisterRequest`, `UserLoginRequest`, `TokenResponse`, `UserResponse`
- [ ] T024 [US-002] Implement `backend/app/services/lockout_service.py` — `record_failed_attempt(email, db)`, `is_locked_out(email, db) → (bool, unlock_at)`, `reset_attempts(email, db)`; queries `login_attempts` table with 15-min window
- [ ] T025 [US-001] Implement `backend/app/services/auth_service.py` — `register(email, password, db)` (bcrypt cost 12, default role submitter, 409 on duplicate); `login(email, password, db)` (lockout check first, then bcrypt verify, issue JWT access + opaque refresh token); `logout(refresh_token, db)` (delete token hash); `refresh(refresh_token, db)` (rotate: delete old, issue new pair)
- [ ] T026 [US-001] Implement `backend/app/routers/auth.py` — `POST /auth/register` (201), `POST /auth/login` (200/401/429), `POST /auth/refresh` (200/401), `POST /auth/logout` (204); wire `lockout_service` into login
- [ ] T027 [P] [US-001] Create `frontend/src/pages/auth/Register.tsx` — React Hook Form + Zod schema (email + password ≥ 8); calls `api/auth.ts#register`; redirects to login on success; shows 409 error inline
- [ ] T028 [P] [US-002] Create `frontend/src/pages/auth/Login.tsx` — React Hook Form + Zod; calls `api/auth.ts#login`; stores tokens in auth store; redirects by role; displays 429 lockout message with expiry time
- [ ] T029 [US-001] Implement `frontend/src/api/auth.ts` — `register(email, password)`, `login(email, password)`, `logout(refreshToken)`, `refreshToken(refreshToken)` using axios client
- [ ] T030 [US-005] Add 403-redirect guard in `frontend/src/App.tsx` protected route wrapper — submitter routes return 403 to admin and vice versa; unauthenticated requests redirect to login
- [ ] T061 [P] [US-001] Create `backend/tests/integration/test_auth_routes.py` — covers US1 ACs: register (201, 409), login (200, 401, 429), refresh (200, 401), logout (204), forbidden route (403); **depends on T060**

**Checkpoint**: Full auth flow works end-to-end; brute-force lockout returns 429 on 5th attempt; T061 suite passes.

---

## Phase 4: User Story 2 — Idea Submission (Priority: P2)

**Goal**: Submit structured idea with optional single file; view "My Ideas" list; view idea detail with evaluation feedback.  
**FRs**: FR-006, FR-007, FR-008, FR-009  
**Stories**: US-006, US-007, US-008, US-009

**Independent Test**: Login as Submitter → submit complete idea with 1 attachment → idea appears in "My Ideas" with status `submitted` → open detail → all fields + attachment visible → attempt to upload a second attachment → 400 → attempt oversized file → 422.

- [ ] T031 [P] [US-006] Create `backend/app/schemas/idea.py` — `IdeaCreateRequest`, `IdeaListItem`, `IdeaDetailResponse` (with nested `AttachmentResponse`, `EvaluationResponse`)
- [ ] T032 [P] [US-007] Create `backend/app/schemas/attachment.py` — `AttachmentResponse` (no `storage_path` field)
- [ ] T033 [US-007] Implement `backend/app/services/file_service.py` — `validate_and_store(idea_id, file_bytes, original_filename, db)`: read up to 512 bytes for magic-byte check via `filetype`; enforce 10 MB limit; sanitise filename (`[^A-Za-z0-9._-]` → `_`, max 100 chars); write to `{FILE_STORAGE_PATH}/{idea_id}/{uuid4}-{sanitised}`; insert `Attachment` row
- [ ] T034 [US-006] Implement `backend/app/services/idea_service.py` — `create_idea(submitter_id, data, db)`; `list_mine(submitter_id, page, page_size, db)`; `get_idea_detail(idea_id, requester, db)` (403 if submitter accessing another's idea); `compute_is_overdue(idea)` calling `business_days_elapsed` from `utils.py` (**depends on T069**)
- [ ] T035 [US-006] Implement `backend/app/routers/ideas.py` — `POST /ideas` (201, submitter only); `GET /ideas/mine` (200, paginated); `GET /ideas/{id}` (200/403/404)
- [ ] T036 [US-007] Implement `backend/app/routers/files.py` — `POST /ideas/{id}/attachment` (201, submitter only, 400 if already has attachment); `GET /ideas/{id}/attachment` (file stream with `Content-Disposition: attachment`)
- [ ] T037 [P] [US-006] Create `frontend/src/pages/submitter/IdeaForm.tsx` — React Hook Form + Zod; category `<Select>` with 6 fixed options; optional single file `<Input type="file">` (client-side 10 MB guard + type filter); calls `api/ideas.ts#submitIdea` then `api/ideas.ts#uploadAttachment`; redirects to dashboard on success
- [ ] T038 [P] [US-008] Create `frontend/src/pages/submitter/Dashboard.tsx` — TanStack Query paginated list of `GET /ideas/mine`; status badge per row; link to detail; "Submit New Idea" button
- [ ] T039 [P] [US-009] Create `frontend/src/pages/submitter/IdeaDetail.tsx` — loads `GET /ideas/{id}`; shows all fields, status badge, attachment download link, and (if evaluated) decision + comment in read-only form
- [ ] T040 [P] [US-006] Implement `frontend/src/api/ideas.ts` — `submitIdea`, `listMyIdeas(page, pageSize)`, `getIdeaDetail(id)`, `uploadAttachment(ideaId, file)`, `downloadAttachment(ideaId)`
- [ ] T062 [P] [US-006] Create `backend/tests/integration/test_idea_routes.py` — covers US2 ACs: submit idea (201, 422), upload attachment (201, 400 duplicate, 422 MIME, 422 size), list mine (200 paginated), get detail (200, 403); **depends on T060**

**Checkpoint**: Submitter can submit an idea with one attachment, view list, view detail; T062 suite passes.

---

## Phase 5: User Story 3 — Evaluation Workflow (Priority: P3)

**Goal**: Evaluator views all ideas (filtered/paginated), claims one, records decision with mandatory comment; Submitter receives email notification on every status change.  
**FRs**: FR-010, FR-011, FR-012, FR-013, FR-014, FR-015 *(FR-020/FR-021 `is_overdue` displayed here but implemented in Phase 7/T057–T058)*  
**Stories**: US-011, US-012, US-013, US-014, US-015 (partial)

**Independent Test**: Login as Admin → Evaluator dashboard shows all ideas → filter by status → open idea → click "Mark Under Review" → status changes → attempt decision without comment → 422 → submit accepted with comment → status is `accepted` → open submitter detail → decision + comment visible → (email captured by Mailpit).

- [ ] T041 [P] [US-014] Create `backend/app/schemas/evaluation.py` — `StatusPatchRequest` (status + optional comment), `EvaluationResponse`
- [ ] T042 [P] [US-010] Create `backend/app/schemas/notification.py` — `NotificationPayload` dataclass for JSON payload structure
- [ ] T043 [US-013] Implement `backend/app/services/evaluation_service.py` — `claim_idea(idea_id, evaluator, db)` using `with_for_update()` (409 if not `submitted`); `record_decision(idea_id, decision, comment, evaluator, db)` (422 if not `under_review`; enforce comment non-empty ≤ 2000 chars; insert `Evaluation` row; update idea status + `status_changed_at`); full state machine validation (all invalid transitions → 422)
- [ ] T044 [US-010] Implement `backend/app/services/notification_service.py` — `dispatch(idea, new_status, db, background_tasks)`: insert `Notification` record with JSON payload (title, new_status, comment if terminal); enqueue `smtplib` email send as `BackgroundTask` using `SMTP_*` env vars
- [ ] T045 [US-011] Extend `backend/app/routers/ideas.py` — add `GET /ideas` (admin only; filters: status, category; AND-combined; paginated default 20 max 100; ordered by created_at DESC; include `is_overdue` flag)
- [ ] T046 [US-013] Implement `backend/app/routers/evaluations.py` — `PATCH /ideas/{id}/status` (admin only; routes to `claim_idea` or `record_decision` based on target status; calls `notification_service.dispatch` after each transition)
- [ ] T047 [P] [US-011] Create `frontend/src/pages/evaluator/Dashboard.tsx` — TanStack Query paginated list `GET /ideas` with status + category filter controls (AND logic); overdue warning badge on rows where `is_overdue: true`; link to detail
- [ ] T048 [P] [US-012] Create `frontend/src/pages/evaluator/IdeaDetail.tsx` — shows full idea fields, attachment download link; "Mark Under Review" button (if `submitted`); decision form with `<Textarea>` comment + Accept/Reject buttons (if `under_review`); 409 conflict toast; 422 empty-comment validation
- [ ] T049 [P] [US-011] Implement `frontend/src/api/evaluations.ts` — `listAllIdeas(filters, page, pageSize)`, `patchIdeaStatus(ideaId, status, comment?)`
- [ ] T063 [P] [US-013] Create `backend/tests/integration/test_evaluation_routes.py` — covers US3 ACs: claim (200, 409 concurrent), decide (200, 422 no comment, 422 bad transition, 422 terminal), notification record created; **depends on T060**

**Checkpoint**: Full evaluation loop works; email notification dispatched (verify in Mailpit); T063 suite passes.

---

## Phase 6: User Story 4 — User & Admin Management (Priority: P4)

**Goal**: Admin searches users, changes roles, deactivates accounts; Admin dashboard shows total submissions + avg evaluation turnaround in business days.  
**FRs**: FR-016, FR-017, FR-018, FR-019  
**Stories**: US-016, US-017, US-018, US-019, US-020

**Independent Test**: Login as Admin → User Management → search by email → change role → login as that user and confirm new role applies immediately (no re-login) → deactivate user → attempt login as deactivated user → 401 → Admin Metrics shows correct total + avg turnaround.

- [ ] T050 [P] [US-016] Extend `backend/app/schemas/user.py` — add `UserListItem`, `UserPatchRequest` (optional role, optional is_active), `MetricsResponse`
- [ ] T051 [US-016] Implement `backend/app/services/user_service.py` — `search_users(q, page, page_size, db)` (ILIKE on email + display_name if present); `update_user(user_id, patch, db)` (role change + deactivation in single transaction)
- [ ] T052 [US-016] Implement `backend/app/routers/users.py` — `GET /users` (admin only; ?q=; paginated); `PATCH /users/{id}` (admin only; role change takes effect on next DB read via `get_current_user`)
- [ ] T053 [US-019] Implement `backend/app/routers/admin.py` — `GET /admin/metrics` (admin only): total idea count + average business-day turnaround across all evaluated ideas (NULL if none; uses `business_days_elapsed` from `utils.py`; **depends on T069**)
- [ ] T054 [P] [US-016] Create `frontend/src/pages/admin/Users.tsx` — search input (debounced); paginated user table (email, role badge, active status, actions); role change `<Select>` + deactivate toggle; calls `api/users.ts`; optimistic UI update
- [ ] T055 [P] [US-019] Create `frontend/src/pages/admin/Metrics.tsx` — `GET /admin/metrics`; displays total submissions card + avg turnaround card (shows "—" when null)
- [ ] T056 [P] [US-016] Implement `frontend/src/api/users.ts` + `frontend/src/api/admin.ts` — `searchUsers(q, page, pageSize)`, `updateUser(id, patch)`, `getMetrics()`
- [ ] T064 [P] [US-016] Create `backend/tests/integration/test_user_routes.py` + `test_admin_routes.py` — covers US4 ACs: search users, role change (immediate effect), deactivate (401 on next call), metrics endpoint; **depends on T060**

**Checkpoint**: Role changes take effect on next request; deactivated user gets 401; T064 suite passes.

---

## Phase 7: User Story 5 — Overdue Idea Surfacing (Priority: P5)

**Goal**: Ideas open > 5 business days (Mon–Fri) flagged as `is_overdue: true` in API responses; visually distinguished in Evaluator dashboard.  
**FRs**: FR-020, FR-021  
**Stories**: US-015

**Independent Test**: Create idea → simulate 6 business days elapsed → Evaluator dashboard shows overdue badge → same-age terminal-status idea not flagged → idea exactly 5 business days old not flagged.

- [ ] T057 [US-015] Wire `is_overdue` into `GET /ideas` and `GET /ideas/{id}` response serialisation in `idea_service.py` — calls `business_days_elapsed` from `utils.py` (T069); reference timestamp: `created_at` for `submitted`, `status_changed_at` for `under_review`; terminal ideas always `false` (**depends on T069**)
- [ ] T058 [US-015] Wire `is_overdue` into `GET /ideas` and `GET /ideas/{id}` responses in `backend/app/services/idea_service.py` — computed at query time (not persisted): `submitted` → reference `created_at`; `under_review` → reference `status_changed_at`; terminal ideas always `false`
- [ ] T059 [US-015] Add overdue visual indicator in `frontend/src/pages/evaluator/Dashboard.tsx` — warning badge or highlighted row for ideas where `is_overdue: true`; non-overdue ideas unaffected

**Checkpoint**: `is_overdue: true` appears correctly in API response; dashboard highlights overdue rows; terminal ideas never flagged.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final lint pass, coverage gates, cold-start validation, performance smoke test, and README.

- [ ] T065 Run `ruff check . && ruff format .` on `backend/`; fix all lint errors and warnings; run `npm run lint` on `frontend/`; fix all ESLint errors
- [ ] T066 Verify `backend/` pytest coverage ≥ 80% (`pytest --cov=app --cov-fail-under=80`); verify `frontend/` Vitest coverage ≥ 70% (`npm run test:coverage`)
- [ ] T067 Follow `quickstart.md` steps on a clean environment (fresh virtualenv, fresh `npm install`) to confirm cold-start works end-to-end
- [ ] T068 [P] Create `README.md` at repository root — project description, tech stack, quickstart link, test commands
- [ ] T070 Run a basic performance smoke test: `locust` or `wrk` against the running server targeting `POST /auth/login` and `GET /ideas` at 50 concurrent users; assert p95 < 500 ms and zero 5xx errors; addresses SC-008

---

## Dependencies & Execution Order

### Phase Dependencies

| Phase | Depends On | Can Parallelise With |
|-------|-----------|----------------------|
| Phase 1 — Setup | Nothing | — |
| Phase 2 — Foundational | Phase 1 | — |
| Phase 3 — US1 Auth | Phase 2 | — |
| Phase 4 — US2 Submission | Phase 2 (US1 for login in tests) | Phase 3 if separate developer |
| Phase 5 — US3 Evaluation | Phase 4 (needs ideas) | — |
| Phase 6 — US4 Admin | Phase 2 | Phase 3, 4 if separate developer |
| Phase 7 — US5 Overdue | Phase 4 (`idea_service.py` exists) | Phase 5, 6 |
| Phase 8 — Polish | All story phases | — |

### Within Each Phase

- **[P]-marked tasks**: launch together (different files, no shared dependency)
- **Unmarked tasks**: sequential — each depends on the previous

### Parallel Opportunities

```
# Phase 2 — all model files in parallel:
T012 backend/app/models/user.py
T013 backend/app/models/idea.py
T014 backend/app/models/attachment.py
T015 backend/app/models/evaluation.py
T016 backend/app/models/notification.py
T017 backend/app/models/refresh_token.py
T018 backend/app/models/login_attempt.py

# Phase 3 — frontend pages in parallel once backend is done:
T027 Register.tsx
T028 Login.tsx

# Phase 4 — frontend pages in parallel once backend is done:
T037 IdeaForm.tsx
T038 Dashboard.tsx (submitter)
T039 IdeaDetail.tsx (submitter)

# Tests per story phase — run in parallel within each phase:
# Phase 3: T061 test_auth_routes.py
# Phase 4: T062 test_idea_routes.py
# Phase 5: T063 test_evaluation_routes.py
# Phase 6: T064 test_user_routes.py + test_admin_routes.py
```

---

## Implementation Strategy

### MVP Scope (Phase 1–3 only — US1 Auth)

1. Complete **Phase 1**: Setup
2. Complete **Phase 2**: Foundational (CRITICAL — blocks everything)
3. Complete **Phase 3**: US1 Auth & Identity
4. **STOP AND VALIDATE**: Register → Login → Dashboard → Logout → Lockout
5. Proceed to Phase 4 (US2 Idea Submission)

### Full Phase 1 Portal (all 8 phases)

- Deliver stories in priority order: P1 → P2 → P3 → P4 → P5
- Each phase produces an independently testable increment
- Polish phase (Phase 8) runs after all desired stories are complete

### Story Count Summary

| Phase | Story | Tasks | Key Deliverable |
|-------|-------|-------|----------------|
| Setup | — | T001–T007 (7) | Project skeleton |
| Foundational | — | T008–T022 + T060, T069 (17) | DB, auth deps, router skeleton, test harness, utils |
| Phase 3 | US1 | T023–T030 + T061 (9) | Register, login, logout, RBAC + tests |
| Phase 4 | US2 | T031–T040 + T062 (11) | Idea form, file upload, My Ideas + tests |
| Phase 5 | US3 | T041–T049 + T063 (10) | Evaluation workflow + email + tests |
| Phase 6 | US4 | T050–T056 + T064 (8) | User management + metrics + tests |
| Phase 7 | US5 | T057–T059 (3) | Overdue flag |
| Phase 8 | Polish | T065–T068, T070 (5) | Lint, coverage, quickstart, README, perf smoke |
| **Total** | | **70** | |

# InnovatEPAM Portal - Project Summary

## Overview

InnovatEPAM Portal is a full-stack employee innovation management platform built with React + FastAPI. Employees submit structured ideas across six categories with dynamic, category-specific form fields; evaluators review submissions through a configurable 4-stage pipeline (Initial Screening → Technical Review → Business Impact Assessment → Final Selection); admins make final stage decisions and approve ideas; and submitters can track their idea's progress through the pipeline in real time. The portal includes role-based access control, JWT authentication, file attachment support, a draft management workflow, and an admin metrics dashboard.

## Phases Completed

### Phase 1: Core Portal
- [x] User registration with email/password
- [x] User login/logout
- [x] Role-based access (submitter/admin)
- [x] Idea submission form
- [x] Single file attachment
- [x] Idea listing page
- [x] Status tracking
- [x] Admin evaluation workflow

### Phase 2: Smart Submission Forms
- [x] Dynamic form fields by category
- [x] Category-specific guidance

### Phase 3: Multi-Media Support
- [x] Multiple file attachments (up to 5 per idea, PNG/JPG/PDF/DOCX, 10 MB each)
- [x] Drag-and-drop file upload with FileDropZone component
- [x] Attachment listing and download per idea
- [x] Pre-upload validation (type + size) before idea is created to prevent orphaned records

### Phase 4: Draft Management
- [x] Save ideas as drafts (title + category required; description/impact optional)
- [x] Drafts excluded from evaluator/admin queues at all times
- [x] Draft listing section on submitter dashboard with last-modified date
- [x] Delete draft with confirmation dialog (AlertDialog) and attachment cleanup
- [x] Edit draft — pre-populated form, add/remove attachments, dynamic attachment count cap
- [x] Submit draft — promotes to submitted and appears in evaluator queue

### Phase 5: Multi-Stage Review Pipeline
- [x] Configurable 4-stage evaluation pipeline: Initial Screening → Technical Review → Business Impact Assessment → Final Selection
- [x] `pipeline_stages` and `stage_reviews` tables with Alembic migration; `ideas.status` widened to VARCHAR(30)
- [x] Stage state machine (`stage_service.py`): expected-stage validation, valid-outcome enforcement, stage-4 admin-only gate, duplicate-review guard (409), rejection/needs_revision flows, comment-required validation
- [x] Three new endpoints: `GET /stages`, `POST /ideas/{id}/advance`, `GET /ideas/{id}/reviews`
- [x] `GET /ideas?stage=` filter parameter for evaluators to filter queue by pipeline status
- [x] `StageProgress` component — 4-dot visual indicator with filled/active/rejected/needs_revision/pending states
- [x] Evaluator idea detail: stage name + description, outcome `<select>`, comment textarea, stage review history, needs_revision disabled panel
- [x] Submitter idea detail: read-only pipeline progress bar, "Approved for implementation" banner, needs_revision info panel
- [x] Evaluator dashboard: pipeline status badges (technical_review, business_review, final_review, approved, needs_revision), stage filter `<select>`
- [x] 22 backend integration tests; 70 frontend Vitest tests; 94% backend coverage; ≥ 70% frontend coverage on feature files

### Phase 6: Blind Review
- [ ] Anonymous evaluation mode
- [ ] Identity reveal after decision

### Phase 7: Scoring System
- [ ] Multi-dimension scoring
- [ ] Score aggregation and ranking

## Technical Decisions

### Technology Stack
- **Framework:** React 18 + Vite 5 (frontend) / FastAPI 0.111 (backend)
- **UI:** Tailwind CSS 3 + shadcn/ui + Inter font
- **Language:** TypeScript (strict) + Python 3.11
- **Storage:** SQLite (dev) via SQLAlchemy 2.x + Alembic migrations
- **Auth:** Stateless JWT (HS256) with passlib/bcrypt password hashing
- **Key Libraries:** TanStack Query v5, React Hook Form, Zod, axios, Pydantic v2, python-jose

### Key Architecture Decisions

**Modular monolith (ADR-001):** Chose a single FastAPI application with clearly separated modules (`routers/`, `services/`, `models/`, `schemas/`) over microservices. At this project scale, microservices would add deployment and network complexity without meaningful benefit. The clear internal boundaries make a future split straightforward if needed.

**DB-authoritative RBAC (ADR-004):** User roles are stored in the database and fetched on every authenticated request (not embedded in the JWT payload). The JWT contains only `{sub: user_id, exp}`, and `get_current_user` performs a DB lookup on each request. This ensures role changes take effect immediately without requiring a re-login, at the cost of one extra DB query per request — acceptable for this scale.

## Challenges & Solutions

### Challenge 1: CORS mismatch after port change
The Vite dev server auto-bumped from port 5173 to 5174 when the port was already in use. The backend's CORS middleware only whitelisted `localhost:5173`, so all API calls from the frontend failed silently (requests hit a CORS preflight rejection before reaching FastAPI).

**Solution:** Replaced the fixed `allow_origins` list with `allow_origin_regex=r"http://localhost:\d+"` in `main.py`, allowing any localhost port in development without hardcoding a specific one.

### Challenge 2: Zod schema rejecting empty file inputs
The idea submission form used `z.instanceof(File).optional()` to validate the optional attachment field. React Hook Form registers `<input type="file">` and stores an empty string `""` when nothing is selected. `"" instanceof File` evaluates to `false`, and `""` is not `undefined`, so Zod rejected the entire form silently — no error was shown and the submit button appeared broken.

**Solution:** Removed the attachment field from the Zod schema entirely and managed it via a separate `useState<File | undefined>` hook, reading `e.target.files?.[0]` directly in the `onChange` handler. The file is then appended to the `FormData` object manually at submit time.

### Challenge 3: NOT NULL constraint on draft creation
The `Idea` model had `description` and `expected_impact` as non-nullable database columns, and the Pydantic schema enforced `min_length=1` on both. Drafts intentionally allow these fields to be empty, so POSTing a draft with only title and category triggered a Pydantic validation error before reaching the service layer.

**Solution:** Changed the router's `Form` parameters to `default=""` for both fields, resolved `intent` before validation, and applied the `min_length` check only for `intent="submit"` at the router level. The service stores an empty string for drafts, satisfying the NOT NULL constraint without exposing partial data to evaluators.

### Challenge 4: Attachment deletion ordering on PATCH
When editing a draft, the frontend can remove existing attachments and add new ones in the same request. An early implementation called `delete_attachments()` before `update_idea()`. If the save failed validation (e.g. submitting without a description), the files were already deleted from disk but the idea row was unchanged — leaving the DB referencing files that no longer existed.

**Solution:** Enforced strict ordering in the PATCH endpoint: `update_idea()` is called first; `delete_attachments()` is only called after a successful save. All validation errors raised during `update_idea()` now abort before any file deletion occurs.

## AI Collaboration

### Tools Used
- GitHub Copilot (Claude Sonnet 4.6) — used throughout the entire project for specification, architecture decisions, backend implementation, frontend implementation, testing, and UI polish.

### What Worked Well
Spec-first development with SpecKit meant every implementation step had clear acceptance criteria, so Copilot could generate code that was correct on the first attempt rather than requiring multiple correction cycles. The AI was particularly effective at generating Pydantic schemas, Zod validation logic, and consistent Tailwind styling from brief descriptions.

### What Could Be Improved
Complex multi-file edits occasionally produced duplicate content when the tool replaced only a portion of a file — requiring manual cleanup. Being more explicit about "replace the entire file" vs "replace this block" in prompts would reduce this friction.

### Challenge 5: SQLite returning JSON columns as strings
SQLAlchemy's `mapped_column(JSON)` stores JSON data correctly, but when reading from SQLite at runtime, `valid_outcomes` was returned as a raw JSON string instead of a parsed Python list. This caused a `TypeError: string indices must be integers` crash in the service layer and a Pydantic `ValidationError` in the schema layer when iterating over the outcomes.

**Solution:** Added `json.loads()` normalization in `stage_service.py` before accessing the outcomes list, and a `@field_validator("valid_outcomes", mode="before")` in `PipelineStageResponse` that calls `json.loads()` when the incoming value is a string. Integration tests use an in-memory SQLite DB that returns the parsed list natively, which is why the bug only appeared at runtime and not during testing.

## Time Breakdown

| Phase | Actual |
|-------|--------|
| Setup & SpecKit | [time] |
| Phase 1: Core Portal | [time] |
| Phase 2: Smart Submission Forms | [time] |
| Phase 3: Multi-Media Support | [time] |
| Phase 4: Draft Management | [time] |
| Phase 5: Multi-Stage Review Pipeline | [time] |
| Phase 6: Blind Review | — (not started) |
| Phase 7: Scoring System | — (not started) |
| Documentation | [time] |

## Reflection

### Key Learning
Writing specifications before touching code forces you to resolve ambiguity upfront — questions like "what happens if a user submits a form with no category?" are answered in the spec rather than discovered as bugs in production. This dramatically reduces the number of back-and-forth correction loops during implementation.

### What I'd Do Differently
I would define and enforce a strict shared component library (status badges, form field wrappers, loading spinners) from the very start of Phase 1. Several of these patterns were duplicated across pages before being unified into shared components in Phase 2, which meant touching the same logic multiple times.

### SDD vs Vibe Coding
SpecKit changed development from reactive ("build it and see what happens") to intentional ("what exactly should this do, and why?"). Each implementation task had a testable definition of done, which made AI-generated code easier to validate and significantly reduced the number of unexpected edge cases discovered during manual testing.

### AI Collaboration Insight
The most surprising aspect was how effective AI is at maintaining consistency across a large codebase — keeping Pydantic schemas, SQLAlchemy models, FastAPI routes, and TypeScript types all synchronized without losing track of what was already defined. Human developers commonly introduce type drift between layers; the AI rarely did.

---

*Submitted by: Mustafa Kurtar*  
*Date: May 15, 2026*  
*A201 Cohort: [Cohort Name/Date]*

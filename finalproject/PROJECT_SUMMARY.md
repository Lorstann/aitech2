# InnovatEPAM Portal - Project Summary

## Overview

InnovatEPAM Portal is a full-stack employee innovation management platform built with React + FastAPI. Employees submit structured ideas across six categories with dynamic, category-specific form fields; evaluators (admins) review, claim, and decide on submissions through a workflow dashboard. The portal includes role-based access control, JWT authentication, file attachment support, and an admin metrics dashboard.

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
- [ ] Multiple file attachments
- [ ] File preview capabilities

### Phase 4: Draft Management
- [ ] Save ideas as drafts
- [ ] Edit drafts before submission

### Phase 5: Multi-Stage Review
- [ ] Configurable evaluation stages
- [ ] Stage-specific actions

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

**DB-authoritative RBAC (ADR-004):** User roles are stored in the database and embedded in the JWT at login time. Rather than checking roles on every request against a live DB query, the JWT carries the role and the backend validates it statically. This keeps the auth layer stateless while still allowing role changes to take effect on the next login.

## Challenges & Solutions

### Challenge 1: CORS mismatch after port change
The Vite dev server auto-bumped from port 5173 to 5174 when the port was already in use. The backend's CORS middleware only whitelisted `localhost:5173`, so all API calls from the frontend failed silently (requests hit a CORS preflight rejection before reaching FastAPI).

**Solution:** Replaced the fixed `allow_origins` list with `allow_origin_regex=r"http://localhost:\d+"` in `main.py`, allowing any localhost port in development without hardcoding a specific one.

### Challenge 2: Zod schema rejecting empty file inputs
The idea submission form used `z.instanceof(File).optional()` to validate the optional attachment field. React Hook Form registers `<input type="file">` and stores an empty string `""` when nothing is selected. `"" instanceof File` evaluates to `false`, and `""` is not `undefined`, so Zod rejected the entire form silently — no error was shown and the submit button appeared broken.

**Solution:** Removed the attachment field from the Zod schema entirely and managed it via a separate `useState<File | undefined>` hook, reading `e.target.files?.[0]` directly in the `onChange` handler. The file is then appended to the `FormData` object manually at submit time.

## AI Collaboration

### Tools Used
- GitHub Copilot (Claude Sonnet 4.6) — used throughout the entire project for specification, architecture decisions, backend implementation, frontend implementation, testing, and UI polish.

### What Worked Well
Spec-first development with SpecKit meant every implementation step had clear acceptance criteria, so Copilot could generate code that was correct on the first attempt rather than requiring multiple correction cycles. The AI was particularly effective at generating Pydantic schemas, Zod validation logic, and consistent Tailwind styling from brief descriptions.

### What Could Be Improved
Complex multi-file edits occasionally produced duplicate content when the tool replaced only a portion of a file — requiring manual cleanup. Being more explicit about "replace the entire file" vs "replace this block" in prompts would reduce this friction.

## Time Breakdown

| Phase | Actual |
|-------|--------|
| Setup & SpecKit | [time] |
| Phase 1: Core Portal | [time] |
| Phase 2: Smart Submission Forms | [time] |
| Phase 3: Multi-Media Support | — (not started) |
| Phase 4: Draft Management | — (not started) |
| Phase 5: Multi-Stage Review | — (not started) |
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

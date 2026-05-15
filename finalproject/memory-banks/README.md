# Memory Banks — InnovatEPAM Portal

This directory is the persistent knowledge base for AI assistants, agents, and contributors working on the InnovatEPAM Portal project. Each subdirectory contains focused reference files on a specific knowledge domain.

**Read this file first.** Then navigate to the subdirectory most relevant to your current task.

---

## Directory Map

```
memory-banks/
├── architecture/        # System design, tech stack, component relationships, deployment
├── conventions/         # Coding standards, testing patterns, file/naming rules
├── domain/              # Business terminology, rules, personas, idea lifecycle
├── workflows/           # Step-by-step processes for development, review, deployment
└── roles/               # Role-specific context for developer, QA, and PM perspectives
```

---

## Navigation Guide

### `architecture/` — System Design & Tech Stack
Read these files when you need to understand **how the system is built** or make decisions about components, APIs, or deployment.

| File | Contents |
|------|----------|
| [architecture/overview.md](architecture/overview.md) | High-level system architecture, component diagram, tech stack rationale, deployment topology, and summary of all accepted ADRs |

**When to read:** before implementing a new feature, designing an API endpoint, choosing a library, or reasoning about data flow between frontend and backend.

**ADRs (`specs/adrs/`):** Before proposing any architectural or technology decision, check the relevant ADR first.

| ADR | Decision Summary |
|-----|-----------------|
| [ADR-001](../specs/adrs/adr-001-modular-monolith-architecture.md) | Modular monolith (single FastAPI process + React SPA) for Phase 1 |
| [ADR-002](../specs/adrs/adr-002-sqlite-phase1-database.md) | SQLite via SQLAlchemy ORM; Alembic migrations; PostgreSQL-portable DDL |
| [ADR-003](../specs/adrs/adr-003-stateless-jwt-authentication.md) | Stateless JWT access tokens (8 h) + rotating refresh tokens (7 d); bcrypt ≥ 12 |
| [ADR-004](../specs/adrs/adr-004-db-authoritative-rbac.md) | Role read from DB on every request; `role` never stored in JWT payload |
| [ADR-005](../specs/adrs/adr-005-local-disk-file-storage.md) | Local disk storage with `storage_path` abstraction; MIME validation via magic bytes |

---

### `conventions/` — Coding Standards & Patterns
Read these files when you need to understand **how code should be written** in this project.

| File | Contents |
|------|----------|
| [conventions/coding-standards.md](conventions/coding-standards.md) | Language-specific style rules (Python/TypeScript), linting configuration, naming conventions, file structure, and testing patterns |

**When to read:** before writing any source code, creating new files, writing tests, or reviewing a pull request for style compliance.

---

### `domain/` — Business Domain Knowledge
Read these files when you need to understand **what the system does** and the language used to describe it.

| File | Contents |
|------|----------|
| [domain/glossary.md](domain/glossary.md) | Canonical definitions for all domain terms (idea submission, evaluation, status lifecycle, roles, phases), user personas, and business rules |

**When to read:** before writing user stories, acceptance criteria, PRD content, API field names, UI copy, or any artefact that uses domain language. If unsure whether a term is used correctly, check here first.

---

### `workflows/` — Development & Operational Processes
Read these files when you need to understand **how work gets done** on this project.

| File | Contents |
|------|----------|
| [workflows/development-process.md](workflows/development-process.md) | End-to-end development workflow: branch strategy, commit conventions, PR process, code review checklist, and definition of done |

**When to read:** before starting a new task, creating a branch, writing a commit message, opening a PR, or checking whether a feature is ready to merge.

---

### `roles/` — Role-Specific Context
Read these files when you are operating in a specific contributor role and need tailored guidance.

| File | Contents |
|------|----------|
| *(files to be added)* | Developer, QA engineer, and product manager context including role-specific checklists, tooling, and decision authority |

**When to read:** when acting as a developer implementing a story, a QA engineer writing or running tests, or a product manager refining specifications. Role files provide a focused subset of conventions and workflows relevant to each perspective.

---

## Quick-Reference: Which file answers my question?

| Question | Go to |
|----------|-------|
| What tech stack does this project use? | `architecture/overview.md` |
| Why was SQLite chosen over PostgreSQL? | `specs/adrs/adr-002-sqlite-phase1-database.md` |
| How does authentication and JWT work? | `specs/adrs/adr-003-stateless-jwt-authentication.md` |
| How is RBAC enforced on every request? | `specs/adrs/adr-004-db-authoritative-rbac.md` |
| How are file attachments stored? | `specs/adrs/adr-005-local-disk-file-storage.md` |
| What is the overall architecture pattern? | `specs/adrs/adr-001-modular-monolith-architecture.md` |
| How should I name this Python function / TS variable? | `conventions/coding-standards.md` |
| What does "Under Review" mean in this system? | `domain/glossary.md` |
| Who is the primary persona for idea submission? | `domain/glossary.md` |
| How do I write a commit message? | `workflows/development-process.md` |
| What must be true before I open a PR? | `workflows/development-process.md` |
| What is the definition of done for a user story? | `workflows/development-process.md` |
| What tests do I need to write for this feature? | `conventions/coding-standards.md` |
| What phases exist in the product roadmap? | `domain/glossary.md` |

---

## Maintenance Rules

- **Do not place spec files here.** Specifications (PRDs, Epics, Stories) belong in `specs/`.
- **One topic per file.** If a file grows beyond ~150 lines, split it into focused sub-files.
- **Keep entries current.** When a convention changes or a new domain term is introduced, update the relevant file immediately — do not let memory banks drift from the codebase.
- **No placeholders.** Every file in this directory must contain real, accurate content. Placeholder text must be replaced before committing.

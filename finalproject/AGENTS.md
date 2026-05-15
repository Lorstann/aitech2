# AGENTS.md — InnovatEPAM Portal

Project conventions for AI assistants, agents, and contributors.
Follow these rules in every task unless explicitly overridden by the user.

---

## 1. Tech Stack

### Frontend
| Layer        | Technology                        |
|--------------|-----------------------------------|
| Framework    | React 18 (with Vite as build tool)|
| Styling      | Tailwind CSS                      |
| Component Library | shadcn/ui                    |
| Language     | TypeScript                        |

### Backend
| Layer        | Technology                        |
|--------------|-----------------------------------|
| Framework    | FastAPI                           |
| Validation   | Pydantic (v2)                     |
| Language     | Python 3.11+                      |

### Data
| Layer        | Technology                        |
|--------------|-----------------------------------|
| Primary Store| SQLite (dev) / JSON files (mocks) |

### Tooling
- Package manager: `npm` (frontend), `pip` / `uv` (backend)
- Linting: ESLint + Prettier (frontend), Ruff (backend)
- Testing: Vitest (frontend), pytest (backend)

---

## 2. Specification Structure

All specification artifacts live under `specs/`. Never place spec files outside this directory.

```
specs/
├── adrs/          # Architecture Decision Records — one file per architectural decision
├── prds/          # Product Requirements Documents — one file per product area
├── epics/         # Epic files — one file per large feature, linked to a PRD
├── stories/       # User story files — one file per story, linked to an epic
└── templates/     # Reusable blank templates (do not fill in directly)
    ├── adr-template.md
    ├── prd-template.md
    ├── epic-template.md
    └── story-template.md
```

### Template Usage
- Always copy a template from `specs/templates/` before filling it in.
- Never edit the template files themselves unless updating the template.

---

## 3. Naming Conventions

### ADRs
```
specs/adrs/adr-###-<short-title>.md
```
- `###` is a zero-padded three-digit number starting at `001`.
- `<short-title>` is a kebab-case summary of the decision.
- Examples: `adr-001-modular-monolith-architecture.md`, `adr-002-sqlite-phase1-database.md`

### PRDs
```
specs/prds/prd-<area>.md
```
- `<area>` is a short kebab-case descriptor of the product area.
- Examples: `prd-user-auth.md`, `prd-dashboard.md`, `prd-notifications.md`

### Epics
```
specs/epics/EPIC-###-<short-title>.md
```
- `###` is a zero-padded three-digit number starting at `001`.
- `<short-title>` is a kebab-case summary of the epic.
- Examples: `EPIC-001-user-authentication.md`, `EPIC-002-dashboard-widgets.md`

### User Stories
```
specs/stories/US-###-<short-title>.md
```
- `###` is a zero-padded three-digit number, unique across all stories.
- `<short-title>` is a kebab-case summary of the story.
- Examples: `US-001-login-with-email.md`, `US-002-reset-password.md`

### General Rules
- All filenames are **lowercase kebab-case**.
- No spaces or underscores in filenames.
- IDs are sequential and never reused, even if a file is deleted.

---

## 4. File Organization

### ID Sequencing
- ADRs are numbered `001`, `002`, … globally across the project.
- PRDs do not use numeric IDs — named by area only.
- Epics are numbered `EPIC-001`, `EPIC-002`, … globally across the project.
- Stories are numbered `US-001`, `US-002`, … globally across the project.
- When creating a new file, check existing files in the directory to determine the next available ID.

### Cross-References
- Each ADR must include a `Status` field (`Proposed`, `Accepted`, `Superseded`, `Deprecated`, or `Rejected`) and `Superseded by` / `Supersedes` links when applicable.
- Each Epic must reference its parent PRD in the frontmatter (`PRD Reference` field).
- Each Story must reference its parent Epic in the frontmatter (`Epic` field).
- Use relative paths when linking between spec files.

### Completed Specs
- Do not delete spec files. Set the `Status` field to `Done` when complete.
- Superseded specs should be marked `Deprecated` in their `Status` field.

---

## 5. Agent Behaviour Rules

- **Read before writing.** Always read the relevant template and any existing sibling files before creating a new spec.
- **Infer the next ID.** Before creating an ADR, Epic, or Story, list files in the target directory to determine the correct next sequence number.
- **Check ADRs before architectural decisions.** Before proposing a technical approach that touches database choice, authentication, architecture pattern, file storage, or RBAC, read the relevant ADR in `specs/adrs/` first.
- **Preserve placeholders.** When generating a spec, replace all `[PLACEHOLDER]` tokens. Do not leave unfilled placeholders in a saved file.
- **Do not modify templates.** Files in `specs/templates/` are read-only references.
- **Stay in scope.** Do not create source code, config files, or non-spec artifacts unless explicitly asked.
- **Confirm destructive actions.** Deleting or overwriting an existing spec file requires explicit user confirmation.
- **ADR status management.** When a decision is superseded, update the `Status` and `Superseded by` fields in the old ADR; create the new ADR with `Supersedes` pointing back to it.

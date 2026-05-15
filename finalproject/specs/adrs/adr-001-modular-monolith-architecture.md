# ADR-001: Modular Monolith as the Phase 1 Architecture Pattern

> **Status:** Accepted  
> **Author:** InnovatEPAM Product Team  
> **Date:** 2026-05-15  
> **Last Updated:** 2026-05-15  
> **Superseded by:** N/A  
> **Supersedes:** N/A

---

## 1. Context

The InnovatEPAM Portal must deliver a production-ready Core Portal (Phase 1) by Q3 2026 — a fixed, time-boxed deadline. The system covers 6 functional domains: authentication, idea submission, evaluation, file handling, notifications, and admin/metrics. Before implementation begins, the team must choose an architecture pattern that determines how these domains are packaged, deployed, and scaled.

The projected Phase 1 load is ≤ 500 registered users and ≤ 1,000 idea submissions (NFR-SC1). The backend must be stateless (NFR-SC2) to support horizontal scaling in future phases. The system must achieve 99.5% uptime during business hours (NFR-R1) and API response times ≤ 500 ms at p95 under 100 concurrent users (NFR-P1).

A microservices architecture was considered as the default "production-grade" pattern. However, the team is small (3–5 contributors), the Q3 2026 deadline is firm, and the load profile does not justify distributed-system overhead at Phase 1 scale.

### Forces

- **Time constraint:** Q3 2026 deadline requires fast, predictable delivery — distributed tracing, service mesh, and inter-service networking add weeks of overhead that cannot be absorbed.
- **Scale profile:** ≤ 500 concurrent users and ≤ 1,000 submissions is well within a single-process Python server's capacity; no horizontal service scaling is required in Phase 1.
- **Stateless requirement (NFR-SC2):** The backend must not hold in-memory session state, enabling horizontal scaling later without code changes — achievable in either a monolith or microservices.
- **Module coupling risk:** The 6 domains share a common SQLite database in Phase 1; tightly coupling them at the infrastructure layer while logically separating them in code is the lowest-risk starting point.
- **Future extractability:** Phases 2–7 may require specific domains (e.g., notifications, file storage) to scale independently; the architecture must not make extraction prohibitively expensive.

---

## 2. Decision

We will build the InnovatEPAM Portal Phase 1 backend as a **modular monolith**: a single FastAPI application process containing 6 independently structured domain modules (auth, ideas, evaluations, files, notifications, users), and a single React 18 SPA for the frontend.

### Implementation Approach

1. Each domain is implemented as a self-contained directory under `app/`: `app/routers/<domain>.py`, `app/services/<domain>_service.py`, `app/schemas/<domain>.py`, `app/models/<domain>.py`. No module may import directly from another module's service layer — cross-domain calls go through a defined service interface or are handled at the router layer.
2. The FastAPI application is assembled in `app/main.py`, which imports routers from each domain and registers them. `main.py` contains no business logic.
3. The React SPA is a separate Vite build artefact served as static files; it communicates with the FastAPI backend exclusively over the REST API. There is no server-side rendering or shared code between frontend and backend.
4. The shared database (`SQLite` in Phase 1) is accessed only through SQLAlchemy ORM models. No module may issue raw SQL outside of migration scripts.
5. To enable future extraction of a module into a microservice, each service module must not reference another domain's SQLAlchemy models directly — use IDs (foreign keys) and resolve cross-domain data at the router layer or via a dedicated service call.

### Scope

- **Applies to:** All Phase 1 backend Python code and the React SPA structure.
- **Does NOT apply to:** The SQLite database engine choice (covered by ADR-002), the authentication mechanism (covered by ADR-003), or deployment infrastructure details.

---

## 3. Consequences

### Positive

- ✅ **Single deployable artefact** — one uvicorn process and one Vite build; no container orchestration, service mesh, or inter-service networking required in Phase 1, reducing operational complexity to near-zero.
- ✅ **Full-stack debugging in one process** — all log output, stack traces, and database queries are visible in one place; no distributed tracing tooling required.
- ✅ **Fast iteration** — adding a new endpoint in any domain requires no API contract negotiation with other services; the Q3 2026 deadline is achievable.
- ✅ **Stateless by design** — the FastAPI application holds no in-memory session state (JWT-based auth, DB-backed roles); any number of identical uvicorn replicas can serve requests without coordination.

### Negative

- ⚠️ **Shared failure domain** — a crash in one domain (e.g., a bug in the notifications module) takes down all other domains. Mitigation: process supervisor restarts the service automatically; availability target is 99.5% uptime (NFR-R1), which is achievable with a single process and supervisor.
- ⚠️ **Database coupling** — all 6 domains share the same SQLite file. A migration error in one domain can block startup for all domains. Mitigation: Alembic migrations are run and tested in CI before deployment; rollback procedure is documented in `workflows/development-process.md`.
- ⚠️ **Extraction cost increases over time** — the longer the monolith runs, the more cross-domain coupling can accumulate if the module isolation rules (Implementation Approach rule 5) are not enforced in code review.

### Risks

- 🔴 **Module isolation drift:** Developers may import models or service functions across domain boundaries for convenience, making future microservice extraction expensive. **Mitigation:** Code review checklist includes a "no cross-domain model imports" rule. If violations accumulate, introduce an import-linting rule (e.g., `pylint` forbidden-import check) before Phase 3.
- 🔴 **Load spikes beyond Phase 1 estimates:** If actual usage significantly exceeds 500 concurrent users before Phase 2, a single uvicorn process may become a bottleneck. **Mitigation:** The stateless design (NFR-SC2) means horizontal scaling requires only adding a load balancer and additional replicas — no code changes needed.

### Follow-up Actions

- [ ] Add "no cross-domain service imports" to the code review checklist in `memory-banks/conventions/coding-standards.md` (Section 7, Spec Alignment).
- [ ] Document the module directory structure convention in `memory-banks/architecture/overview.md` (already done in initial draft; verify accuracy after first sprint).
- [ ] Evaluate whether Phase 3 (Multi-Media Support) requires extracting the file-handling module into a separate service; record the outcome as a new ADR or an amendment to this one.

---

## 4. Alternatives Considered

### Option A: Microservices (one service per domain) ❌ Rejected

**Description:** Deploy each of the 6 domains (auth, ideas, evaluations, files, notifications, users) as an independent service with its own process, database, and API contract.

**Why considered:** Microservices are the standard pattern for systems that need independent scalability per domain and fault isolation between services. They eliminate the shared failure domain and shared database problems of a monolith.

**Why rejected:** Phase 1 load (≤ 500 users, ≤ 1,000 submissions) does not justify the operational overhead of 6 independently deployed services. Setting up a service mesh, inter-service authentication, distributed tracing, and independent CI/CD pipelines for each service would consume 3–4 weeks of the available Q3 2026 timeline. The domains are also tightly coupled in Phase 1 (they share a SQLite database), making a clean service split architecturally premature.

---

### Option B: Backend-for-Frontend (BFF) + Microservices ❌ Rejected

**Description:** Create a thin BFF API gateway that routes frontend requests to purpose-built backend microservices.

**Why considered:** The BFF pattern reduces coupling between the React frontend and internal service contracts, and is a common pattern for teams planning microservice decomposition.

**Why rejected:** Adds a layer of indirection (the BFF itself) without providing value at Phase 1 scale. The BFF becomes a synchronisation bottleneck during rapid Phase 1 development. With a single frontend (React SPA) and a Q3 deadline, the BFF layer provides no concrete benefit over a direct frontend-to-FastAPI connection.

---

### Option C: Next.js Full-Stack (API Routes + React) 🔄 Deferred

**Description:** Replace the separate FastAPI backend and Vite React frontend with a single Next.js application that handles both API routes and server-side rendered React pages.

**Why considered:** Next.js eliminates the need for a separate backend process, simplifies deployment to a single Node.js server, and provides SSR for improved initial page load (LCP).

**Why deferred:** The chosen tech stack specifies Python/FastAPI for the backend (AGENTS.md). The team's Python expertise and the PRD's OpenAPI documentation requirement (NFR-M3) both favour FastAPI. Next.js would require abandoning FastAPI and Pydantic v2 validation, which are already established in the project constitution. This option is noted as a valid alternative for future greenfield phases that do not have a Python-first constraint.

---

## 5. Compliance

### Related PRD Requirements

| Requirement ID | Requirement Summary | How This ADR Satisfies It |
|----------------|--------------------|-----------------------------|
| NFR-SC1 | Support ≥ 500 users and 1,000 submissions without schema changes | Single-process FastAPI handles this load comfortably; no distributed system complexity required |
| NFR-SC2 | Stateless backend for horizontal scaling | Monolith holds no in-memory session state; replicas are identical and independently deployable |
| NFR-R1 | 99.5% uptime during business hours | Single process with supervisor restart achieves this target; documented in deployment procedure |
| NFR-P1 | API ≤ 500 ms p95 at 100 concurrent users | Achievable with uvicorn + SQLAlchemy at Phase 1 load; no inter-service latency overhead |
| NFR-M3 | FastAPI OpenAPI auto-documentation | Only possible with FastAPI as the backend framework; this ADR confirms FastAPI is the backend |

### Related ADRs

| ADR | Relationship |
|-----|-------------|
| ADR-002: SQLite as Phase 1 Database | Downstream — the shared database constraint is a direct consequence of the monolith decision; ADR-002 must be consistent with the single shared data store. |
| ADR-003: Stateless JWT Authentication | Downstream — the stateless requirement (NFR-SC2) reinforced by this ADR is implemented via JWT; ADR-003 documents how. |
| ADR-006: Vite + React SPA Frontend | Downstream — this ADR establishes the SPA + REST API separation; ADR-006 covers the specific frontend tooling choice. |

### Coding Standards Impact

- [x] AGENTS.md reflects this decision: The Tech Stack table already lists FastAPI (backend) and React 18 + Vite (frontend) as the correct stack. No additional rule needed.
- [ ] **New rule to add to AGENTS.md:** "Do not import across domain module boundaries (`app/services/X` must not import from `app/models/Y` where X ≠ Y). Cross-domain data is passed as IDs or resolved at the router layer."

---

## 6. Open Questions

None — decision is final.

---

## Notes & References

- `memory-banks/architecture/overview.md` — full component diagram and data flow for the modular monolith
- `memory-banks/workflows/development-process.md` — deployment and rollback procedure for the single-process deployment
- PRD Section 7.4 (Dependencies & Constraints): "Backend (FastAPI + SQLite) must be production-ready before frontend integration testing begins."

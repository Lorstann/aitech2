# ADR-002: SQLite as the Phase 1 Primary Database

> **Status:** Accepted  
> **Author:** InnovatEPAM Product Team  
> **Date:** 2026-05-15  
> **Last Updated:** 2026-05-15  
> **Superseded by:** N/A  
> **Supersedes:** N/A

---

## 1. Context

The InnovatEPAM Portal requires a relational data store for 5 Phase 1 tables: `users`, `ideas`, `attachments`, `evaluations`, and `notifications`. Phase 1 targets ≤ 500 registered users and ≤ 1,000 idea submissions (NFR-SC1). The deployment environment is a single server or container with a mounted persistent volume; no managed database service is assumed.

The PRD requires automatic daily database backups with 30-day retention (NFR-R2), a Recovery Time Objective of 4 hours, and a Recovery Point Objective of 24 hours (NFR-R3). The Phase 1 delivery deadline is Q3 2026. The PRD also states explicitly: "SQLite is sufficient for Phase 1 data volumes; migration to PostgreSQL will be evaluated before Phase 4" (Section 7.3 Assumptions).

A production-grade database server (PostgreSQL) was the obvious alternative. The decision is whether the operational overhead of provisioning and managing a database server is justified at Phase 1 scale.

### Forces

- **Phase 1 data volume is small:** 500 users × average 2 ideas each = ~1,000 rows in `ideas`; total DB size is estimated at < 50 MB including attachments metadata. This is trivially within SQLite's reliable operating range.
- **Zero-ops requirement:** The team has no dedicated DevOps resource for Phase 1. Running a PostgreSQL server (even in Docker) adds connection pooling, host provisioning, and backup tooling overhead that consumes delivery capacity.
- **Backup simplicity:** An SQLite database is a single file. Daily backup = a single `cp` command to a backup volume, verified with `sqlite3 db "PRAGMA integrity_check"`. NFR-R2 (daily backup, 30-day retention) is satisfiable with a cron job and zero additional tooling.
- **Future migration must be non-breaking:** Phase 4 (Draft Management) may require PostgreSQL for concurrent write patterns. The ORM abstraction layer must not bake in SQLite-specific SQL features so that migration is a connection-string change, not a code rewrite.
- **Stateless backend (NFR-SC2):** SQLite cannot be shared across multiple application processes (write locking). Phase 1 is single-process; if horizontal scaling becomes necessary before PostgreSQL migration, it would require switching databases sooner.

---

## 2. Decision

We will use **SQLite 3** (bundled with Python 3.11+, no separate installation required) as the sole persistent data store for Phase 1, accessed exclusively through **SQLAlchemy 2.x** ORM with the `sqlite+aiosqlite` or `sqlite` dialect. No raw SQL is permitted outside of Alembic migration scripts.

### Implementation Approach

1. The database file path is configured via an environment variable `DATABASE_URL` (default: `sqlite:///./app.db` for development, `sqlite:////data/app.db` for production). No hardcoded paths in application code.
2. All database access goes through SQLAlchemy ORM models in `app/models/`. No module may issue raw `SELECT` or `INSERT` statements — use SQLAlchemy `session.query()` or 2.x `select()` constructs exclusively.
3. Schema changes are managed exclusively through **Alembic** migration scripts in `migrations/versions/`. No `Base.metadata.create_all()` calls in production startup — only `alembic upgrade head`.
4. SQLite-specific features (e.g., `AUTOINCREMENT`, `STRICT` tables, JSON1 extension) must **not** be used. All column types, constraints, and indexes must be expressible in standard SQLAlchemy that generates valid PostgreSQL DDL.
5. The test suite uses an **in-memory SQLite database** (`sqlite:///:memory:`) provided via the `test_db` fixture in `tests/conftest.py`. Tests must never read from or write to the development `app.db` file.
6. Pre-deployment backups: before every production deployment, copy `app.db` to `/backups/sqlite/pre-deploy-<timestamp>.db`. Daily automated backup at 02:00 UTC to `/backups/sqlite/daily-<YYYY-MM-DD>.db`; retain 30 days.
7. After each backup, run `sqlite3 /backups/sqlite/daily-<date>.db "PRAGMA integrity_check"` and alert if the result is not `ok`.

### Scope

- **Applies to:** All persistent data storage for Phase 1 (users, ideas, attachments, evaluations, notifications tables).
- **Does NOT apply to:** In-memory caches, file binary storage (covered by ADR-005), or test database setup (in-memory SQLite is used; same engine, different database instance).

---

## 3. Consequences

### Positive

- ✅ **Zero infrastructure dependency:** SQLite is bundled with Python 3.11+. No database server, connection pool configuration, or managed service subscription is required. Developers can run the full stack with `uvicorn app.main:app` and no additional services.
- ✅ **Backup is a file copy:** NFR-R2 (daily backup, 30-day retention) is implemented with a single cron `cp` command and `PRAGMA integrity_check`. No `pg_dump`, WAL archiving, or managed backup service needed.
- ✅ **SQLAlchemy abstraction protects the migration path:** By avoiding SQLite-specific DDL and using only portable SQLAlchemy constructs, the Phase 4 migration to PostgreSQL is a connection-string change (`DATABASE_URL=postgresql://...`) plus `alembic upgrade head` — no application code changes required.
- ✅ **In-memory test database is identical to production engine:** The test suite runs against the same SQLite dialect as production, giving high confidence that test results reflect production behaviour.

### Negative

- ⚠️ **Single-writer limitation:** SQLite uses file-level write locking. Only one process can write at a time. If horizontal scaling (multiple uvicorn replicas) is required before the PostgreSQL migration, write throughput will be a bottleneck. At Phase 1 load (≤ 100 concurrent users, mostly reads), this is not a practical constraint.
- ⚠️ **No full-text search:** SQLite's FTS5 extension is not portable to PostgreSQL and must not be used (per Implementation Approach rule 4). Advanced search features (e.g., fuzzy idea text search) are deferred until after PostgreSQL migration.
- ⚠️ **No concurrent schema introspection:** Running `alembic upgrade head` while the application is serving traffic can cause brief lock contention. Mitigation: apply migrations during a maintenance window (the 4-hour RTO window per NFR-R3 is sufficient).

### Risks

- 🔴 **Premature horizontal scale demand:** If Phase 1 user adoption significantly exceeds projections (e.g., 2,000+ active users before Phase 4), SQLite write locking will cause request queuing. **Mitigation:** Monitor p95 API response times weekly via application logs. If response times approach 400 ms (80% of NFR-P1 budget), trigger the PostgreSQL migration ahead of the Phase 4 schedule. Document the migration runbook before Phase 2 completes.
- 🔴 **SQLite-specific SQL leaks into application code:** A developer may unknowingly use a SQLite-only type or function (e.g., `DATETIME('now')` in a raw query), silently breaking PostgreSQL compatibility. **Mitigation:** CI includes a lint step that runs `alembic revision --autogenerate` against a PostgreSQL test container (to be added before Phase 3) to verify migration portability.

### Follow-up Actions

- [ ] Write the PostgreSQL migration runbook in `memory-banks/workflows/` before Phase 3 begins — document the connection-string switch, Alembic migration replay, and data validation steps.
- [ ] Add a CI check (before Phase 3) that runs `alembic upgrade head` against a PostgreSQL container to verify all migrations are dialect-portable.
- [ ] Configure the daily backup cron job and integrity check script on the staging and production servers before Phase 1 go-live.

---

## 4. Alternatives Considered

### Option A: PostgreSQL 16 (self-hosted) ❌ Rejected

**Description:** Run a PostgreSQL 16 server alongside the FastAPI application, either in a separate Docker container or as a managed instance.

**Why considered:** PostgreSQL is the industry-standard production relational database. It supports concurrent writes, full-text search, row-level locking, and advanced indexing. It eliminates the single-writer limitation entirely.

**Why rejected:** At Phase 1 load (≤ 500 users, ≤ 1,000 submissions), PostgreSQL's additional capabilities are unused while its operational overhead is fully paid: connection pooling (pgBouncer or asyncpg pool configuration), a separate server process to provision and monitor, a more complex backup strategy (pg_dump or WAL archiving), and additional CI/CD complexity (PostgreSQL service in test pipelines). The PRD explicitly notes SQLite is sufficient for Phase 1 (Section 7.3). PostgreSQL is the planned Phase 4+ target; adopting it early provides no user-facing benefit before that phase.

---

### Option B: PostgreSQL 16 (managed cloud service — e.g., Supabase, Railway) ❌ Rejected

**Description:** Use a managed PostgreSQL provider to eliminate server administration overhead while gaining PostgreSQL's capabilities.

**Why considered:** Eliminates DBA overhead (backups, updates, monitoring) while providing a production-grade database. Free tiers exist on several platforms.

**Why rejected:** Introduces an external service dependency, adding network latency to every database query (estimated +5–20 ms per query vs. local SQLite), a potential cost factor at scale, and a vendor lock-in risk. At Phase 1 load, all of these downsides are present while none of PostgreSQL's advanced features are needed. Phase 1 data volumes do not require a hosted service.

---

### Option C: JSON flat-file storage ❌ Rejected

**Description:** Persist all application data as JSON files on disk, with one file per entity type (e.g., `ideas.json`, `users.json`).

**Why considered:** Zero dependencies, trivially simple backup (copy files), and no database engine required.

**Why rejected:** No referential integrity, no atomic transactions, and concurrent write safety would require application-level locking. With 5 related entity types and foreign-key relationships (ideas → users, attachments → ideas, evaluations → ideas), a JSON file store would require re-implementing database features (indexing, joins, transactions) in application code. This is higher complexity than SQLite, not lower.

---

### Option D: PostgreSQL (Phase 4+ target) 🔄 Deferred

**Description:** Use PostgreSQL from Phase 1 onwards to avoid the migration effort later.

**Why deferred:** The SQLAlchemy abstraction makes the Phase 4 migration low-risk (connection string + `alembic upgrade head`). Deferring PostgreSQL to Phase 4 avoids all Phase 1 operational overhead. The decision to migrate must be formally revisited and documented as a new ADR (which supersedes this one) before Phase 4 implementation begins.

---

## 5. Compliance

### Related PRD Requirements

| Requirement ID | Requirement Summary | How This ADR Satisfies It |
|----------------|--------------------|-----------------------------|
| NFR-SC1 | Support ≥ 500 users, 1,000 submissions without schema changes | SQLite handles this data volume comfortably; all growth is within rows, not schema |
| NFR-R2 | Automatic daily backups, 30-day retention | SQLite is a single file; `cp` + cron + 30-day retention directory achieves this |
| NFR-R3 | RTO 4 hours, RPO 24 hours | Daily backup guarantees RPO ≤ 24 hours; single-file restore achieves RTO ≪ 4 hours |
| NFR-S3 | OWASP Top 10 protections including SQL injection | SQLAlchemy parameterised queries prevent SQL injection at the ORM level |

### Related ADRs

| ADR | Relationship |
|-----|-------------|
| ADR-001: Modular Monolith Architecture | Upstream — the single-process monolith decision makes SQLite's single-writer limitation acceptable in Phase 1; a multi-process architecture would require PostgreSQL immediately. |
| ADR-004: DB-Authoritative RBAC | Downstream — role re-reads from the `users` table on every request (see ADR-004); this read pattern must remain fast; SQLite's indexed primary key lookup satisfies this. |

### Coding Standards Impact

- [x] AGENTS.md already lists "SQLite (dev) / JSON files (mocks)" under Data layer. Update required: change to "SQLite 3 (Phase 1 primary store); accessed exclusively via SQLAlchemy 2.x ORM; no SQLite-specific DDL features; Alembic for all migrations."
- [ ] **Rule to add to `memory-banks/conventions/coding-standards.md`:** "No `Base.metadata.create_all()` calls in production startup — use `alembic upgrade head` exclusively."

---

## 6. Open Questions

None — decision is final.

---

## Notes & References

- PRD Section 7.3: "SQLite is sufficient for Phase 1 data volumes (up to 1,000 submissions); migration to PostgreSQL will be evaluated before Phase 4."
- SQLite official documentation on WAL mode and concurrency: https://www.sqlite.org/wal.html
- SQLAlchemy 2.x migration guide: https://docs.sqlalchemy.org/en/20/changelog/migration_20.html
- `memory-banks/architecture/overview.md` — Key tables schema (Phase 1)

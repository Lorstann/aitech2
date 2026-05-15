# ADR-005: Local Disk File Storage with `storage_path` Migration Abstraction

> **Status:** Accepted  
> **Author:** InnovatEPAM Product Team  
> **Date:** 2026-05-15  
> **Last Updated:** 2026-05-15  
> **Superseded by:** N/A  
> **Supersedes:** N/A

---

## 1. Context

The InnovatEPAM Portal allows idea submitters to attach supporting files to their idea submissions (FR-05). The PRD specifies: maximum file size of 10 MB, allowed formats: PDF, DOCX, PNG, JPG, XLSX. Files must be served back to evaluators when they review an idea's detail page (FR-08).

Phase 1 is a zero-ops internal deployment on a single virtual machine or developer workstation. There are no cloud provider accounts, no S3 buckets, and no Azure Blob Storage containers in scope for Phase 1. The Phase 1 file volume is small: at most a few dozen submissions during the internal pilot, with ≤ 3 attachments per submission at ≤ 10 MB each — a total corpus of well under 1 GB.

The core tension is between **Phase 1 simplicity** (local disk is the simplest possible storage, zero additional infrastructure) and **Phase 3+ migration** (the PRD requires that the file storage backend be migratable to cloud blob storage in Phase 3 without breaking the API or requiring data migration beyond a one-time copy-and-re-point). The chosen solution must satisfy both.

### Forces

- **Phase 1 zero-ops:** No cloud provider dependencies, no object storage configuration, no network egress costs.
- **PRD upload constraints (FR-05):** Max 10 MB; allowed MIME types: `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `image/png`, `image/jpeg`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`. MIME type must be validated server-side by reading file magic bytes — the `Content-Type` header from the client is not trusted (NFR-S6).
- **Phase 3 migration path (PRD Section 7.1):** The architecture must not permanently couple to local disk. The `storage_path` column provides the abstraction layer.
- **Security — path traversal:** Stored file paths and server-side file serving must not expose the server filesystem structure or allow directory traversal (NFR-S3, OWASP Top 10 A01).
- **Upload performance (NFR-P3):** File upload p95 ≤ 10 seconds on a 10 Mbps connection. 10 MB at 10 Mbps = 8 seconds theoretical; FastAPI streaming upload with direct-to-disk write satisfies this without buffering the entire file in memory.
- **Filename sanitisation:** Client-supplied filenames must not be trusted; sanitised names must be used for storage to prevent path injection.

---

## 2. Decision

We will use **local disk file storage** for Phase 1, with a `storage_path` column in the `attachments` table that stores only the **relative path** from the configured storage root. This relative path is the abstraction layer that enables Phase 3 migration to cloud blob storage without an API change.

### Implementation Approach

**Storage root:** Configured via `FILE_STORAGE_PATH` environment variable (e.g., `/app/storage` in production, `./local-storage` in development). Default must not be inside the project source tree (prevent accidental inclusion in version control).

**File path structure:**  
```
{FILE_STORAGE_PATH}/{idea_id}/{uuid4}-{sanitised_filename}
```  
- `idea_id`: UUID of the idea; creates one subdirectory per idea, keeping directories manageable.
- `uuid4`: A freshly generated UUID4 prefix makes each stored filename globally unique, preventing filename collisions between attachments.
- `sanitised_filename`: The client-supplied filename with all characters outside `[A-Za-z0-9._-]` stripped, truncated to 100 characters. The sanitised name is stored for display only — it is never used directly as a filesystem path.

**`attachments` table schema:**

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID (PK) | |
| `idea_id` | UUID (FK → `ideas.id`) | |
| `storage_path` | VARCHAR(500) | Relative path from `FILE_STORAGE_PATH` root, e.g., `{idea_id}/{uuid4}-report.pdf` |
| `filename` | VARCHAR(255) | Sanitised original filename — for display to users |
| `mime_type` | VARCHAR(100) | Server-validated MIME type (from magic bytes) |
| `file_size` | INTEGER | Bytes |
| `created_at` | TIMESTAMP | |

**Upload flow (`POST /api/ideas/{id}/attachments`):**
1. Receive multipart form upload via `UploadFile` in FastAPI.
2. Validate file size: read the first `10 * 1024 * 1024 + 1` bytes; if the stream exceeds 10 MB, reject with `422`.
3. Read the first 512 bytes of the file content and use `python-magic` to determine the actual MIME type from magic bytes. Reject with `422` if the type is not on the allowlist — regardless of the `Content-Type` header.
4. Sanitise the original filename: strip non-alphanumeric characters (except `.`, `-`, `_`), truncate to 100 chars.
5. Generate a UUID4 prefix; construct the full storage path.
6. Create the `{FILE_STORAGE_PATH}/{idea_id}/` directory if it does not exist (use `os.makedirs(exist_ok=True)`).
7. Write the file to disk using a streaming write (do not buffer the full file in memory).
8. Insert an `attachments` row with the relative `storage_path` (relative to `FILE_STORAGE_PATH`).

**Download flow (`GET /api/ideas/{id}/attachments/{attachment_id}`):**
1. Look up the `attachments` row; verify the authenticated user has permission to view this idea.
2. Construct the absolute path: `os.path.join(FILE_STORAGE_PATH, attachment.storage_path)`.
3. Verify the resolved absolute path starts with `FILE_STORAGE_PATH` (path traversal check).
4. Return `FileResponse(path, media_type=attachment.mime_type, filename=attachment.filename)`.

**Phase 3 migration:** Replace steps 5–7 in the upload flow and steps 2–4 in the download flow with S3/Azure Blob equivalents. The `storage_path` column's value changes meaning (from a relative filesystem path to a blob object key or URL), but the column name and API contract remain unchanged. No API version change is required.

### Scope

- **Applies to:** All file attachment endpoints; the `attachments` table; `app/services/file_service.py`.
- **Does NOT apply to:** User avatar images (not in Phase 1 scope), export CSV downloads (generated in-memory, not stored on disk), or any other file type not explicitly listed in FR-05.

---

## 3. Consequences

### Positive

- ✅ **Zero additional infrastructure:** No cloud provider account, no object storage service, no network egress configuration. File uploads work on a developer laptop with a single environment variable set.
- ✅ **Phase 3 migration path preserved:** The `storage_path` abstraction means the migration to S3 or Azure Blob is a service-layer change only — no API changes, no database schema changes, no data migration beyond a one-time file copy.
- ✅ **No size inflation of the database:** Binary file data is not stored in the database. The `attachments` table stores only metadata. Database backups remain small and fast.
- ✅ **Path traversal prevented:** The download endpoint performs a path prefix check before opening any file. Client-supplied filenames are sanitised at upload time and never used as raw filesystem paths.
- ✅ **MIME type validated from magic bytes:** The actual file content is inspected, not the client-supplied Content-Type header. A `.jpg` file containing a PHP script would be rejected because its magic bytes indicate `application/octet-stream` or `text/x-php`, not `image/jpeg`.

### Negative

- ⚠️ **Local disk is not highly available:** If the server's disk fails, all uploaded files are lost. Phase 1 relies on the server backup procedure (documented in `memory-banks/workflows/development-process.md`) and the pre-deployment `PRAGMA integrity_check` in ADR-002. An automatic file backup (rsync to a second disk) should be configured before Phase 1 production launch.
- ⚠️ **File storage is not replicated:** If the application is horizontally scaled (e.g., two FastAPI instances), both instances would need access to the same `FILE_STORAGE_PATH`. A shared NFS mount or network storage would be required — this is out of Phase 1 scope (single-instance deployment only). Horizontal scaling requires the Phase 3 migration to blob storage.
- ⚠️ **Files are not served via CDN:** Large file downloads go through the FastAPI process, consuming server resources. At Phase 1 scale (a few dozen submissions), this is not a concern. At Phase 3+ scale, a CDN-backed blob storage URL would offload this entirely.

### Risks

- 🔴 **Disk fills up:** If users upload many large files, the local disk could fill up and cause write failures. **Mitigation:** Set an OS-level disk usage alert at 80% and a quota policy (not enforced in code for Phase 1 — enforced by monitoring). Document disk capacity requirements in the Phase 1 deployment checklist.
- 🔴 **`python-magic` library dependency:** Magic byte MIME detection requires `python-magic`, which depends on the `libmagic` C library. On some server environments, `libmagic` may need to be installed separately (`apt-get install libmagic1` on Debian/Ubuntu). **Mitigation:** Add `libmagic1` to the deployment checklist and document in the README. Alternatively, use `python-magic-bin` (includes the native library) — document the chosen approach in `requirements.txt` comments.
- 🟡 **`FILE_STORAGE_PATH` accidentally pointing inside the project directory:** If a developer sets `FILE_STORAGE_PATH=./uploads` inside the project root, Git may accidentally track uploaded files. **Mitigation:** Add `local-storage/` and `storage/` patterns to `.gitignore`. Validate at startup that `FILE_STORAGE_PATH` exists and is a directory — fail fast with a clear error if not configured.

### Follow-up Actions

- [ ] Add `FILE_STORAGE_PATH` to `.env.example` with a note: "Must be an absolute path outside the project source directory. Create the directory before starting the server."
- [ ] Add `local-storage/`, `storage/`, and `uploads/` to `.gitignore` to prevent accidental file tracking.
- [ ] Configure an OS-level disk usage alert (≥ 80%) and document in the Phase 1 deployment checklist before go-live.
- [ ] Verify `python-magic` or `python-magic-bin` dependency is captured in `requirements.txt` and that the deployment checklist includes any native library installation steps.
- [ ] Add a startup validation check in `app/main.py` that verifies `FILE_STORAGE_PATH` exists and is a writable directory; fail fast with a descriptive error if not.

---

## 4. Alternatives Considered

### Option A: Store files as base64 BLOB in the database ❌ Rejected

**Description:** Encode uploaded files as base64 strings and store them directly in the `attachments.content` column (TEXT or BLOB type in SQLite).

**Why considered:** Eliminates the file system dependency entirely. Database backup includes all files. No `FILE_STORAGE_PATH` configuration required.

**Why rejected:** A 10 MB file encoded as base64 becomes ~13.3 MB of text in the database. With 50 attachments at the pilot scale, the database would balloon by ~665 MB — far outside the expected database size for an idea management portal with a handful of rows. SQLite is not optimised for large BLOB storage; reads of idea records would be forced to handle multi-megabyte blobs even when only metadata is needed. Database backups would include all file content, making them slow and large. This pattern is strongly discouraged in all SQLite and SQL database performance literature.

---

### Option B: S3 / Azure Blob Storage from Phase 1 ❌ Rejected

**Description:** Use cloud object storage (AWS S3 or Azure Blob) from the first deployment, storing all files as blobs and generating pre-signed URLs for downloads.

**Why considered:** Highly available, infinitely scalable, CDN-integrable, no disk space concerns, works with horizontal scaling.

**Why rejected:** Phase 1 is a zero-ops internal pilot. Setting up an S3 bucket or Azure Storage account requires cloud provider credentials, IAM policy configuration, network egress costs, and ongoing storage costs — all inappropriate for an internal pilot with a few dozen submissions. The PRD explicitly places cloud blob storage in Phase 3 ("File storage migration to S3 or Azure Blob"). Introducing it in Phase 1 adds unnecessary vendor dependency and cost. The `storage_path` abstraction ensures Phase 3 migration is straightforward when the time comes.

---

### Option C: Serve files directly via Nginx (bypass FastAPI for downloads) ❌ Deferred

**Description:** Store files in a directory served directly by the Nginx reverse proxy; generate pre-computed download URLs that Nginx serves without going through FastAPI.

**Why considered:** Would offload file download bandwidth from the FastAPI process, reducing Python process load for large file downloads.

**Why rejected for Phase 1:** Bypassing FastAPI for file downloads means the download endpoint cannot verify authentication and authorization before serving the file — a significant security regression. Nginx X-Accel-Redirect pattern could address this, but adds configuration complexity inappropriate for Phase 1. At Phase 1 load (handful of evaluators), FastAPI-served file downloads via `FileResponse` are entirely adequate. This optimisation can be revisited in Phase 3 alongside the blob storage migration.

---

### Option D: Store `storage_path` as an absolute path ❌ Rejected

**Description:** Store the absolute path of the file (`/app/storage/abc123/xyz-report.pdf`) in the `storage_path` column.

**Why considered:** Simpler to construct the full file path at download time — no need to join with `FILE_STORAGE_PATH`.

**Why rejected:** If the server is migrated to a different machine, all `storage_path` values become invalid (the absolute path no longer exists). Relative paths, joined at runtime with the `FILE_STORAGE_PATH` configuration value, allow the storage root to be relocated simply by updating the environment variable. This is essential for the Phase 3 migration: the `storage_path` value will be reused as the blob object key after the storage root changes from a filesystem path to a cloud bucket name.

---

## 5. Compliance

### Related PRD Requirements

| Requirement ID | Requirement Summary | How This ADR Satisfies It |
|----------------|--------------------|-----------------------------|
| FR-05 | File attachments: max 10 MB, allowed types: PDF, DOCX, PNG, JPG, XLSX | Upload validation: size check (10 MB hard limit) + magic byte MIME check against allowlist |
| NFR-S3 | OWASP Top 10 including path traversal (A01) | Path traversal check: resolved absolute path must start with `FILE_STORAGE_PATH`; client filenames sanitised before storage |
| NFR-S6 | File MIME type validated server-side; Content-Type header not trusted | Magic byte MIME detection via `python-magic`; `Content-Type` header value is ignored for validation |
| NFR-P3 | File upload p95 ≤ 10 seconds on 10 Mbps connection | Streaming upload (no full-file buffering in memory); 10 MB at 10 Mbps is ~8 seconds theoretical |

### Related ADRs

| ADR | Relationship |
|-----|-------------|
| ADR-001: Modular Monolith Architecture | Context — file service is one of the 6 backend domain modules (`app/services/file_service.py`); follows the module boundary rules established in ADR-001 |
| ADR-002: SQLite as Phase 1 Database | Related — the `attachments` table metadata is stored in SQLite; this ADR explains why the binary file content is NOT stored in SQLite |

---

## 6. Open Questions

None — decision is final for Phase 1. Phase 3 migration approach (S3 vs Azure Blob) will be determined by hosting environment at that time.

---

## Notes & References

- PRD Section 7.1 (Future Phases): "Phase 3: File storage migration to S3 or Azure Blob"
- Python `python-magic` library: https://github.com/ahupp/python-magic
- OWASP Path Traversal: https://owasp.org/www-community/attacks/Path_Traversal
- OWASP File Upload Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html

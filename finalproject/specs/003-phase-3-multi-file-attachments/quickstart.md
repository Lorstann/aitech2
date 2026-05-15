# Quickstart: Phase 3 — Multiple File Attachments with Preview

**Date**: 2026-05-15
**Branch**: `feature/003-phase-3-multi-file-attachments`

---

## Prerequisites

- Phase 1 and Phase 2 fully implemented and passing
- `backend/.venv` active with all Phase 1+2 dependencies installed
- `frontend/node_modules` up to date (`npm install`)

---

## Backend Setup

### 1. Run the Alembic migration

```powershell
cd backend
.\.venv\Scripts\activate
alembic upgrade head
```

This drops the `UNIQUE(idea_id)` constraint on the `attachments` table via batch migration.

### 2. Start the backend with the raised body limit

```powershell
uvicorn app.main:app --reload --port 8000 --limit-max-size 30000000
```

> The `--limit-max-size 30000000` flag raises Uvicorn's default 16 MB body cap to 30 MB, accommodating the 25 MB maximum total upload size plus multipart envelope overhead.

---

## Frontend Setup

No new package installs required — `FileDropZone` and `AttachmentCard` use only React built-ins and existing shadcn/ui + Tailwind components.

```powershell
cd frontend
npm run dev
```

---

## Manual Smoke Test

1. Log in as a submitter (`mustafa@epam.com` or any registered user with submitter role).
2. Navigate to **Submit Idea**.
3. Fill in all required fields and select a category.
4. Drag two files onto the drop zone, or click it and select files from the file picker:
   - One PNG or JPG (thumbnail should appear)
   - One PDF (file-type icon should appear)
5. Verify the preview list shows both files with correct filenames and sizes.
6. Click the × on one file to remove it from the list.
7. Submit the form.
8. On the **My Ideas** list, click the newly created idea.
9. Verify the **Attachments** section shows the remaining file as a card with a Download button.
10. Click Download — the browser should save the file with the original filename.

---

## Running Tests

### Backend

```powershell
cd backend
.\.venv\Scripts\activate
pytest tests/ -v --cov=app --cov-report=term-missing
```

Expected: all existing tests pass; new `test_files.py` multi-upload tests pass.

### Frontend

```powershell
cd frontend
npm run test
```

Expected: all existing tests pass; new `FileDropZone.test.tsx` and `AttachmentCard.test.tsx` tests pass.

---

## Key Environment Variables

| Variable | Default | Notes |
|----------|---------|-------|
| `FILE_STORAGE_PATH` | `./uploads` | Root directory for stored files; relative to `backend/` |
| `DATABASE_URL` | `sqlite:///./app.db` | Dev SQLite database |

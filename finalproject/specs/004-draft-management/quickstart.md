# Developer Quickstart: Phase 4 — Draft Management

**Date**: 2026-05-15

---

## Prerequisites

Phase 3 must be fully deployed (migration `c219b930bd67` at HEAD).

---

## 1. Apply the Migration

```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
# Expected output: Running upgrade ... → <rev>_add_updated_at_to_ideas
```

Verify:
```powershell
.\.venv\Scripts\python.exe -c "
import sqlite3; c = sqlite3.connect('app.db').cursor()
c.execute('PRAGMA table_info(ideas)')
print([r[1] for r in c.fetchall()])
"
# Must include 'updated_at' in the list
```

---

## 2. Start the Backend

```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

---

## 3. Start the Frontend

```powershell
cd frontend
npm run dev
```

---

## 4. Manual Smoke Test — Save as Draft

1. Log in as a submitter at `http://localhost:5173`
2. Navigate to **Submit Idea**
3. Fill in **Title** and select any **Category** (leave all other fields blank)
4. Click **Save Draft**
5. Confirm you are redirected to **My Ideas** and see a **Drafts** section with your draft listed

---

## 5. Manual Smoke Test — Edit and Submit

1. From the Drafts section, click **Edit** on the draft from step 4
2. The form opens with the title pre-populated; fill in **Description**, **Expected Impact**, and any required category fields
3. Optionally add an attachment file
4. Click **Submit**
5. Confirm the idea moves to the Submitted Ideas section and appears in the evaluator queue (log in as evaluator to verify)

---

## 6. Manual Smoke Test — Delete Draft

1. Create a new draft (steps 1–4 above)
2. Click **Delete** on the draft row
3. Confirm a dialog appears asking you to confirm deletion
4. Click **Confirm** (or equivalent)
5. Confirm the draft is permanently removed from the list

---

## 7. Manual Smoke Test — Draft Hidden from Evaluator

1. Create a draft (do not submit)
2. Log in as an evaluator
3. Navigate to the evaluator dashboard
4. Confirm the draft does **not** appear in the idea list

---

## 8. Run Tests

```powershell
# Backend
cd backend
.\.venv\Scripts\python.exe -m pytest tests/ -q

# Frontend
cd frontend
npx vitest run
```

Both suites must pass with zero failures.

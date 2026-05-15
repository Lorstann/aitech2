# Quickstart: Multi-Stage Review Pipeline

**Feature**: 005-multistage-review | **Date**: 2026-05-15  
**Prerequisites**: backend venv activated, `npm` available, SQLite `app.db` present

---

## 1. Apply the Database Migration

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m alembic upgrade head
```

Verify the new tables exist:

```powershell
python -c "
from app.database import engine
from sqlalchemy import inspect
insp = inspect(engine)
print(insp.get_table_names())
# Expected to include: pipeline_stages, stage_reviews
"
```

Verify the 4 stages are seeded:

```powershell
python -c "
from app.database import SessionLocal
from app.models.pipeline_stage import PipelineStage
db = SessionLocal()
stages = db.query(PipelineStage).order_by(PipelineStage.display_order).all()
for s in stages:
    print(s.display_order, s.name, s.advances_to_status)
db.close()
"
```

Expected output:
```
1 Initial Screening technical_review
2 Technical Review business_review
3 Business Impact Assessment final_review
4 Final Selection approved
```

---

## 2. Run the Backend

```powershell
uvicorn app.main:app --reload --port 8000
```

Confirm the new routes are registered:

```powershell
curl http://localhost:8000/openapi.json | python -m json.tool | Select-String "/stages"
```

Expected: `/stages`, `/ideas/{idea_id}/advance`, `/ideas/{idea_id}/reviews`

---

## 3. Run Backend Tests

```powershell
python -m pytest tests/integration/test_pipeline.py -v
```

All acceptance criteria must pass. Run the full suite to confirm no regressions:

```powershell
python -m pytest tests/ -q --cov=app --cov-report=term-missing
```

Coverage target: ≥ 80%.

---

## 4. Run the Frontend

```powershell
cd ..\frontend
npm run dev
```

Open `http://localhost:5173` and sign in as an evaluator account.

---

## 5. End-to-End Happy Path (manual verification)

### Step 1 — Submit an idea (submitter)

1. Sign in as a submitter.
2. Go to `/submitter/ideas/new` and submit a new idea (all fields filled).
3. Confirm status is `submitted` on the dashboard.

### Step 2 — Initial Screening (evaluator, stage 1)

1. Sign in as an evaluator.
2. Navigate to the evaluator dashboard. The new idea appears with status `Submitted`.
3. Open the idea detail. The **Stage Progress** indicator shows Stage 1 as active.
4. In the **Review Panel**, select outcome `pass` and submit.
5. Confirm idea status changes to `Technical Review` in the dashboard.

### Step 3 — Technical Review (evaluator, stage 2)

1. Open the same idea. Stage 2 is now active.
2. Select outcome `feasible`, add an optional comment, submit.
3. Confirm status `business_review`.

### Step 4 — Business Impact Assessment (evaluator, stage 3)

1. Open the idea. Stage 3 is active.
2. Select outcome `low_impact`, submit.
3. Confirm status `final_review`. The idea shows an amber **Low Impact** badge.

### Step 5 — Final Selection (admin only, stage 4)

1. Sign in as an admin.
2. Open the idea. Stage 4 is active; evaluators see this panel as disabled.
3. Select outcome `accepted`, submit.
4. Confirm status `approved`.

### Verify submitter progress view

1. Sign in as the original submitter.
2. Open the idea detail. The stage progress dots show all 4 stages complete (indigo filled).
3. Status reads `approved`.

---

## 6. Unhappy Path Verification (manual spot-checks)

| Scenario | Steps | Expected |
|----------|-------|----------|
| Duplicate review | Submit two stage-1 reviews with the same evaluator | Second returns `409 Conflict` |
| Skip stage | Try to submit a stage-3 review on a `technical_review` idea | Returns `422 Unprocessable Entity` |
| Evaluator on stage 4 | Sign in as evaluator, try to advance a `final_review` idea | Returns `403 Forbidden` |
| Advance terminal state | Try to advance an `approved` idea | Returns `422 Unprocessable Entity` |
| `needs_revision` advance | Submit `needs_revision` at stage 2, then try to advance | Returns `422 Unprocessable Entity` |

---

## 7. Run Frontend Tests

```powershell
npm run test
```

Focus tests: `StageProgress.test.tsx`, `evaluator-pipeline.test.tsx`

---

## 8. Lint Checks

```powershell
# Backend
cd backend
python -m ruff check app/

# Frontend
cd ..\frontend
npm run lint
```

Both must exit with 0 errors before merging.

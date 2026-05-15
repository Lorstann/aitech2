# Quickstart: Phase 2 Smart Submission Forms

**Generated**: 2026-05-15
**Builds on**: [Phase 1 quickstart](../001-phase-1-core-portal/quickstart.md)

This document describes the incremental steps to run the Phase 2 changes on top of a working
Phase 1 installation. Complete Phase 1 setup first.

---

## Prerequisites

- Phase 1 fully installed and passing (`pytest` green, `npm run dev` running)
- Backend virtual environment active (`backend/.venv`)

---

## 1. Apply the Database Migration

```bash
cd backend
alembic upgrade head
```

This runs the new migration that adds the `extra_fields` column to the `ideas` table.
Existing Phase 1 rows are unaffected (`extra_fields` defaults to `NULL`).

Verify:
```bash
python -c "
import sqlite3, os
conn = sqlite3.connect('app.db')
cols = [r[1] for r in conn.execute('PRAGMA table_info(ideas)').fetchall()]
print('extra_fields' in cols)   # expect: True
conn.close()
"
```

---

## 2. Restart the Backend

```bash
uvicorn app.main:app --reload --port 8000
```

No new environment variables are required for Phase 2.

---

## 3. Smoke-Test the Backend Changes

### Submit an idea with extra fields

```bash
# 1. Login to get a token (replace with real credentials)
TOKEN=$(curl -s -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"submitter@example.com","password":"password123"}' \
  | python -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# 2. Submit a Technology & Innovation idea
curl -s -X POST http://localhost:8000/ideas \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Migrate to event-driven architecture",
    "description": "Replace polling with Kafka-based events",
    "category": "Technology & Innovation",
    "expected_impact": "Reduce latency by 60%",
    "extra_fields": {
      "technology_stack": "Kafka, Python, React",
      "complexity": "high",
      "requires_external_expertise": false
    }
  }' | python -m json.tool
```

Expected: `201 Created` with `extra_fields` in the response body.

### Trigger a validation error

```bash
curl -s -X POST http://localhost:8000/ideas \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test missing required field",
    "description": "Should fail",
    "category": "Technology & Innovation",
    "expected_impact": "N/A",
    "extra_fields": {
      "complexity": "low"
    }
  }' | python -m json.tool
```

Expected: `422 Unprocessable Entity` identifying `technology_stack` as missing.

### Verify Phase 1 backward compatibility

```bash
# GET any Phase 1 idea (no extra_fields stored)
curl -s http://localhost:8000/ideas/1 \
  -H "Authorization: Bearer $TOKEN" | python -m json.tool
```

Expected: response contains `"extra_fields": {}` with no error.

---

## 4. Run the Backend Tests

```bash
cd backend
pytest tests/ -v --cov=app --cov-report=term-missing
```

All existing Phase 1 tests must still pass. New Phase 2 tests cover the acceptance criteria
in `tests/integration/test_idea_routes.py` (extended).

Coverage threshold: ≥ 80% line coverage.

---

## 5. Run the Frontend

```bash
cd frontend
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) and:

1. Log in as a Submitter.
2. Navigate to "Submit Idea".
3. Select "Technology & Innovation" from the category dropdown.
4. Confirm the guidance blurb and three extra fields appear instantly (no page reload).
5. Leave `technology_stack` empty and click Submit — confirm inline error.
6. Fill all required fields and submit — confirm redirect to "My Ideas".
7. Open the submitted idea — confirm extra-field values are displayed.
8. Log in as an Evaluator and open the same idea — confirm generic key–value list appears
   in the idea detail.

---

## 6. Run the Frontend Tests

```bash
cd frontend
npm run test
```

Coverage threshold: ≥ 70% line coverage.

---

## 7. Run Linters

```bash
# Backend
cd backend && ruff check .

# Frontend
cd frontend && npm run lint
```

Both must return zero errors before opening a pull request.

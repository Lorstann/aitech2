# Data Model: Multi-Stage Review Pipeline

**Phase**: 1 (Design) | **Feature**: 005-multistage-review | **Date**: 2026-05-15

---

## Entity Overview

| Entity        | Table              | Type    | Action   |
|---------------|--------------------|---------|----------|
| PipelineStage | `pipeline_stages`  | New     | CREATE   |
| StageReview   | `stage_reviews`    | New     | CREATE   |
| Idea          | `ideas`            | Existing| MODIFY   |

---

## 1. `PipelineStage` (New)

**Purpose**: Stores the 4 fixed pipeline stages, their display order, and the valid outcomes for each stage. Seeded by migration — not user-editable.

### SQLAlchemy Model

```python
# backend/app/models/pipeline_stage.py
from sqlalchemy import Integer, String, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base

class PipelineStage(Base):
    __tablename__ = "pipeline_stages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    # JSON: list of {"outcome": str, "is_rejection": bool}
    valid_outcomes: Mapped[list] = mapped_column(JSON, nullable=False)
    # Status value that ideas enter when they pass this stage
    advances_to_status: Mapped[str] = mapped_column(String(30), nullable=False)
```

### Seed Data (inserted by migration)

| id | name                         | display_order | advances_to_status  | valid_outcomes                                                                                   |
|----|------------------------------|---------------|---------------------|--------------------------------------------------------------------------------------------------|
| 1  | Initial Screening            | 1             | `technical_review`  | `[{"outcome":"pass","is_rejection":false},{"outcome":"reject_early","is_rejection":true}]`       |
| 2  | Technical Review             | 2             | `business_review`   | `[{"outcome":"feasible","is_rejection":false},{"outcome":"needs_revision","is_rejection":false},{"outcome":"reject","is_rejection":true}]` |
| 3  | Business Impact Assessment   | 3             | `final_review`      | `[{"outcome":"high_impact","is_rejection":false},{"outcome":"low_impact","is_rejection":false},{"outcome":"reject","is_rejection":true}]` |
| 4  | Final Selection              | 4             | `approved`          | `[{"outcome":"accepted","is_rejection":false},{"outcome":"reject","is_rejection":true}]`         |

### Notes
- `is_rejection: true` → idea transitions to `rejected` (overrides `advances_to_status`)
- `needs_revision` at stage 2 → idea transitions to `needs_revision` (special case — not a rejection, not an advance)
- Stage 4 requires `role == "admin"` (enforced in `stage_service.advance()`, not in `valid_outcomes`)

---

## 2. `StageReview` (New)

**Purpose**: Records a single evaluator's decision at a single pipeline stage for a single idea. One row per (evaluator, stage, idea) triplet — enforced by unique constraint (FR-016).

### SQLAlchemy Model

```python
# backend/app/models/stage_review.py
from datetime import UTC, datetime
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base

class StageReview(Base):
    __tablename__ = "stage_reviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    idea_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("ideas.id", ondelete="CASCADE"), nullable=False, index=True
    )
    stage_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("pipeline_stages.id"), nullable=False
    )
    reviewer_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )
    outcome: Mapped[str] = mapped_column(String(30), nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewed_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=lambda: datetime.now(UTC)
    )

    __table_args__ = (
        UniqueConstraint("idea_id", "stage_id", "reviewer_id",
                         name="uq_stage_review_evaluator"),
    )
```

### Fields

| Field         | Type        | Nullable | Notes                                         |
|---------------|-------------|----------|-----------------------------------------------|
| `id`          | Integer PK  | No       | Auto-increment                                |
| `idea_id`     | Integer FK  | No       | `→ ideas.id ON DELETE CASCADE`                |
| `stage_id`    | Integer FK  | No       | `→ pipeline_stages.id`                        |
| `reviewer_id` | Integer FK  | No       | `→ users.id`                                  |
| `outcome`     | String(30)  | No       | Must be in stage's `valid_outcomes` list      |
| `comment`     | Text        | Yes      | Required when outcome is `needs_revision` or `reject*` |
| `reviewed_at` | DateTime    | No       | UTC, auto-set on insert                       |

### Constraints & Indexes

| Constraint / Index                    | Columns                              | Purpose                              |
|---------------------------------------|--------------------------------------|--------------------------------------|
| `PK`                                  | `id`                                 | —                                    |
| `uq_stage_review_evaluator` (UNIQUE)  | `idea_id`, `stage_id`, `reviewer_id` | FR-016 — one review per evaluator    |
| `IX ix_stage_reviews_idea_id`         | `idea_id`                            | Fast lookup of all reviews for idea  |

---

## 3. `Idea` (Modified)

**Purpose**: Widen `status` column from `VARCHAR(20)` to `VARCHAR(30)` to accommodate new pipeline status values.

### Column Change

```sql
-- Current
status VARCHAR(20) NOT NULL DEFAULT 'submitted'

-- After migration
status VARCHAR(30) NOT NULL DEFAULT 'submitted'
```

### New Valid Status Values

| Value              | Entered when…                                    | Terminal? |
|--------------------|--------------------------------------------------|-----------|
| `draft`            | (unchanged) idea saved as draft                  | No        |
| `submitted`        | (unchanged) idea submitted / draft promoted      | No        |
| `technical_review` | stage-1 passes (outcome `pass`)                  | No        |
| `business_review`  | stage-2 passes (outcome `feasible`)              | No        |
| `final_review`     | stage-3 passes (outcome `high_impact`/`low_impact`) | No     |
| `approved`         | stage-4 passes (outcome `accepted`)              | **Yes**   |
| `rejected`         | any stage with a rejection outcome               | **Yes**   |
| `needs_revision`   | stage-2 returns `needs_revision` outcome         | No†       |
| `under_review`     | (unchanged) claimed by legacy evaluation flow    | No        |

> † Re-entry from `needs_revision` is out of scope for Phase 5.

### Alembic Migration Pseudocode

```python
# alembic/versions/XXXX_add_pipeline_stages_and_reviews.py
def upgrade():
    # 1. Widen ideas.status (SQLite: recreate table; PostgreSQL: ALTER TYPE)
    with op.batch_alter_table("ideas") as batch_op:
        batch_op.alter_column("status", type_=sa.String(30), existing_nullable=False)

    # 2. Create pipeline_stages
    op.create_table("pipeline_stages", ...)

    # 3. Seed 4 stages
    op.bulk_insert(pipeline_stages_table, [...])

    # 4. Create stage_reviews
    op.create_table("stage_reviews", ...)

def downgrade():
    op.drop_table("stage_reviews")
    op.drop_table("pipeline_stages")
    with op.batch_alter_table("ideas") as batch_op:
        batch_op.alter_column("status", type_=sa.String(20), existing_nullable=False)
```

---

## 4. State Transitions (State Machine)

```
                    ┌─────────────────────────────────────────────────────┐
                    │                   PIPELINE                          │
submitted ──[stage1:pass]──▶ technical_review ──[stage2:feasible]──▶ business_review
    │                              │                                      │
    │                         [stage2:reject]                   [stage3:high_impact]
    │                              │                             [stage3:low_impact]──▶ final_review
    │                              ▼                                      │                  │
    │                          rejected ◀──[stage3:reject]────────────────┘         [stage4:accepted]──▶ approved
    │                              ▲                                                         │
    └──[stage1:reject_early]───────┘                                          [stage4:reject]──▶ rejected
                                   ▲
         [stage2:needs_revision]───┘ (needs_revision → rejected on any further advance attempt,
                                      re-entry deferred to future phase)
         needs_revision ←─────────────────────────────────────────────────────────────────────┘
```

### STATUS_TO_STAGE Mapping (used by `stage_service.advance()`)

```python
STATUS_TO_STAGE: dict[str, int] = {
    "submitted": 1,
    "technical_review": 2,
    "business_review": 3,
    "final_review": 4,
}
# Any status not in this dict → HTTP 422 (terminal or invalid state)
```

---

## 5. Pydantic Schemas

```python
# backend/app/schemas/stage.py

class PipelineStageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    display_order: int
    description: str
    valid_outcomes: list[dict]   # [{"outcome": str, "is_rejection": bool}]
    advances_to_status: str

class AdvanceRequest(BaseModel):
    stage_id: int
    outcome: str
    comment: str | None = None

class StageReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    idea_id: int
    stage_id: int
    reviewer_id: int
    outcome: str
    comment: str | None
    reviewed_at: datetime
    stage_name: str | None = None   # joined from pipeline_stages, populated by service
```

---

## 6. Frontend TypeScript Types

```typescript
// frontend/src/types/index.ts (additions)

export interface PipelineStage {
  id: number;
  name: string;
  display_order: number;
  description: string;
  valid_outcomes: Array<{ outcome: string; is_rejection: boolean }>;
  advances_to_status: string;
}

export interface StageReview {
  id: number;
  idea_id: number;
  stage_id: number;
  reviewer_id: number;
  outcome: string;
  comment: string | null;
  reviewed_at: string;
  stage_name: string | null;
}

export interface AdvancePayload {
  stage_id: number;
  outcome: string;
  comment?: string;
}
```

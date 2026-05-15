"""add pipeline_stages and stage_reviews

Revision ID: a1b2c3d4e5f6
Revises: 516d126809bd
Create Date: 2026-05-15 00:00:00.000000

"""

from __future__ import annotations

import json
from typing import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a1b2c3d4e5f6"
down_revision: str | None = "516d126809bd"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# Seed data for the 4 pipeline stages
STAGE_SEED = [
    {
        "id": 1,
        "name": "Initial Screening",
        "display_order": 1,
        "description": "First-pass triage to confirm the idea is coherent and on-topic.",
        "valid_outcomes": json.dumps([
            {"outcome": "pass", "is_rejection": False},
            {"outcome": "reject_early", "is_rejection": True},
        ]),
        "advances_to_status": "technical_review",
    },
    {
        "id": 2,
        "name": "Technical Review",
        "display_order": 2,
        "description": "Evaluator assesses technical feasibility.",
        "valid_outcomes": json.dumps([
            {"outcome": "feasible", "is_rejection": False},
            {"outcome": "needs_revision", "is_rejection": False},
            {"outcome": "reject", "is_rejection": True},
        ]),
        "advances_to_status": "business_review",
    },
    {
        "id": 3,
        "name": "Business Impact Assessment",
        "display_order": 3,
        "description": "Evaluator rates the potential business impact.",
        "valid_outcomes": json.dumps([
            {"outcome": "high_impact", "is_rejection": False},
            {"outcome": "low_impact", "is_rejection": False},
            {"outcome": "reject", "is_rejection": True},
        ]),
        "advances_to_status": "final_review",
    },
    {
        "id": 4,
        "name": "Final Selection",
        "display_order": 4,
        "description": "Admin makes the final approval or rejection decision.",
        "valid_outcomes": json.dumps([
            {"outcome": "accepted", "is_rejection": False},
            {"outcome": "reject", "is_rejection": True},
        ]),
        "advances_to_status": "approved",
    },
]


def upgrade() -> None:
    # 1. Widen ideas.status to VARCHAR(30)
    with op.batch_alter_table("ideas") as batch_op:
        batch_op.alter_column(
            "status",
            existing_type=sa.String(20),
            type_=sa.String(30),
            existing_nullable=False,
        )

    # 2. Create pipeline_stages table
    pipeline_stages = op.create_table(
        "pipeline_stages",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("name", sa.String(100), nullable=False, unique=True),
        sa.Column("display_order", sa.Integer(), nullable=False, unique=True),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("valid_outcomes", sa.JSON(), nullable=False),
        sa.Column("advances_to_status", sa.String(30), nullable=False),
    )

    # 3. Seed the 4 stages
    op.bulk_insert(pipeline_stages, STAGE_SEED)

    # 4. Create stage_reviews table
    op.create_table(
        "stage_reviews",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "idea_id",
            sa.Integer(),
            sa.ForeignKey("ideas.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "stage_id",
            sa.Integer(),
            sa.ForeignKey("pipeline_stages.id"),
            nullable=False,
        ),
        sa.Column(
            "reviewer_id",
            sa.Integer(),
            sa.ForeignKey("users.id"),
            nullable=False,
        ),
        sa.Column("outcome", sa.String(30), nullable=False),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint(
            "idea_id", "stage_id", "reviewer_id",
            name="uq_stage_review_evaluator",
        ),
    )
    op.create_index(
        "ix_stage_reviews_idea_id", "stage_reviews", ["idea_id"], unique=False
    )


def downgrade() -> None:
    op.drop_index("ix_stage_reviews_idea_id", table_name="stage_reviews")
    op.drop_table("stage_reviews")
    op.drop_table("pipeline_stages")
    with op.batch_alter_table("ideas") as batch_op:
        batch_op.alter_column(
            "status",
            existing_type=sa.String(30),
            type_=sa.String(20),
            existing_nullable=False,
        )

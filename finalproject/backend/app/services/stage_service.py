import json
from datetime import UTC, datetime

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.idea import Idea
from app.models.pipeline_stage import PipelineStage
from app.models.stage_review import StageReview
from app.models.user import User

# Maps idea.status → expected next stage_id for /advance
STATUS_TO_STAGE: dict[str, int] = {
    "submitted": 1,
    "technical_review": 2,
    "business_review": 3,
    "final_review": 4,
}

# Special-case outcome that sets a non-advance, non-rejection status
_NEEDS_REVISION_OUTCOME = "needs_revision"


def get_all_stages(db: Session) -> list[PipelineStage]:
    return (
        db.query(PipelineStage)
        .order_by(PipelineStage.display_order)
        .all()
    )


def get_idea_reviews(idea_id: int, db: Session) -> list[dict]:
    """Return stage reviews for an idea, enriched with stage name."""
    rows = (
        db.query(StageReview, PipelineStage.name)
        .join(PipelineStage, StageReview.stage_id == PipelineStage.id)
        .filter(StageReview.idea_id == idea_id)
        .order_by(StageReview.reviewed_at)
        .all()
    )
    result = []
    for review, stage_name in rows:
        result.append(
            {
                "id": review.id,
                "idea_id": review.idea_id,
                "stage_id": review.stage_id,
                "reviewer_id": review.reviewer_id,
                "outcome": review.outcome,
                "comment": review.comment,
                "reviewed_at": review.reviewed_at,
                "stage_name": stage_name,
            }
        )
    return result


def advance(
    idea_id: int,
    stage_id: int,
    outcome: str,
    comment: str | None,
    current_user: User,
    db: Session,
) -> Idea:
    """
    Validate and apply a stage review, transitioning the idea's status.

    Raises:
        404 — idea not found
        422 — wrong stage, invalid outcome, missing required comment, or terminal state
        403 — stage-4 attempted by non-admin
        409 — duplicate review by same evaluator at same stage
    """
    # Load idea
    idea = db.get(Idea, idea_id)
    if idea is None:
        raise HTTPException(status_code=404, detail="Idea not found")

    # Validate current status is a pipeline-eligible state
    expected_stage_id = STATUS_TO_STAGE.get(idea.status)
    if expected_stage_id is None:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Idea status '{idea.status}' is not eligible for pipeline advancement. "
                "Only ideas in the active pipeline states can be advanced."
            ),
        )

    # Validate stage_id matches the expected next stage
    if stage_id != expected_stage_id:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Expected stage {expected_stage_id} for an idea in "
                f"'{idea.status}' status, but received stage {stage_id}. "
                "Stages must be completed in order."
            ),
        )

    # Load the stage record
    stage = db.get(PipelineStage, stage_id)
    if stage is None:
        raise HTTPException(status_code=422, detail=f"Stage {stage_id} does not exist.")

    # Stage-4 is admin-only
    if stage.display_order == 4 and current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Final Selection (stage 4) reviews may only be submitted by admins.",
        )

    # SQLite may return valid_outcomes as a JSON string — normalise to list[dict]
    raw_outcomes = stage.valid_outcomes
    if isinstance(raw_outcomes, str):
        raw_outcomes = json.loads(raw_outcomes)

    # Validate outcome is in the stage's valid_outcomes list
    valid_outcome_names = {entry["outcome"] for entry in raw_outcomes}
    if outcome not in valid_outcome_names:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Outcome '{outcome}' is not valid for stage '{stage.name}'. "
                f"Valid outcomes: {sorted(valid_outcome_names)}"
            ),
        )

    # Comment is required for rejection outcomes and needs_revision
    outcome_entry = next(e for e in raw_outcomes if e["outcome"] == outcome)
    is_rejection = outcome_entry["is_rejection"]
    if (is_rejection or outcome == _NEEDS_REVISION_OUTCOME) and not comment:
        raise HTTPException(
            status_code=422,
            detail="A comment is required for rejection and needs_revision outcomes.",
        )

    # Determine the new status for the idea
    if is_rejection:
        new_status = "rejected"
    elif outcome == _NEEDS_REVISION_OUTCOME:
        new_status = "needs_revision"
    else:
        new_status = stage.advances_to_status

    # Write the stage review
    review = StageReview(
        idea_id=idea_id,
        stage_id=stage_id,
        reviewer_id=current_user.id,
        outcome=outcome,
        comment=comment,
        reviewed_at=datetime.now(UTC),
    )
    db.add(review)

    try:
        db.flush()  # trigger unique constraint check before status update
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="You have already submitted a review for this stage on this idea.",
        ) from exc

    # Update idea status atomically after successful review write
    idea.status = new_status
    idea.status_changed_at = datetime.now(UTC)
    db.commit()
    db.refresh(idea)
    return idea

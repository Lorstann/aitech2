"""Evaluation service: claim idea and record decision with state machine enforcement."""

from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.evaluation import Evaluation
from app.models.idea import Idea
from app.models.user import User

# State machine: allowed transitions
VALID_TRANSITIONS = {
    "submitted": {"under_review"},
    "under_review": {"accepted", "rejected"},
    "accepted": set(),
    "rejected": set(),
}

TERMINAL_STATUSES = frozenset(["accepted", "rejected"])


def claim_idea(idea_id: int, evaluator: User, db: Session) -> Idea:
    """Transition idea from submitted → under_review using SELECT FOR UPDATE."""
    idea = db.query(Idea).filter(Idea.id == idea_id).with_for_update().first()
    if not idea:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Idea not found")
    if idea.status != "submitted":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot claim idea with status '{idea.status}'. "
                "Only 'submitted' ideas can be claimed."
            ),
        )
    now = datetime.now(UTC)
    idea.status = "under_review"
    idea.status_changed_at = now
    db.commit()
    db.refresh(idea)
    return idea


def record_decision(
    idea_id: int, decision: str, comment: str | None, evaluator: User, db: Session
) -> tuple[Idea, Evaluation]:
    """Transition idea from under_review → accepted/rejected; insert Evaluation row."""
    if decision not in {"accepted", "rejected"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Decision must be 'accepted' or 'rejected'",
        )
    if not comment or not comment.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A non-empty comment is required when accepting or rejecting an idea",
        )
    if len(comment) > 2000:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Comment must be 2000 characters or fewer",
        )

    idea = db.query(Idea).filter(Idea.id == idea_id).with_for_update().first()
    if not idea:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Idea not found")
    if idea.status != "under_review":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Cannot record decision for idea with status '{idea.status}'. "
                "Idea must be 'under_review'."
            ),
        )

    now = datetime.now(UTC)
    idea.status = decision
    idea.status_changed_at = now

    evaluation = Evaluation(
        idea_id=idea_id,
        evaluator_id=evaluator.id,
        decision=decision,
        comment=comment,
        evaluated_at=now,
    )
    db.add(evaluation)
    db.commit()
    db.refresh(idea)
    db.refresh(evaluation)
    return idea, evaluation

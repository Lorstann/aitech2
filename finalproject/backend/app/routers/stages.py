from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_role
from app.models.user import User
from app.schemas.idea import IdeaDetailResponse
from app.schemas.stage import AdvanceRequest, PipelineStageResponse, StageReviewResponse
from app.services import stage_service

router = APIRouter()


@router.get("/stages", response_model=list[PipelineStageResponse])
def list_stages(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[PipelineStageResponse]:
    """Return all 4 pipeline stages ordered by display_order."""
    stages = stage_service.get_all_stages(db)
    return [PipelineStageResponse.model_validate(s) for s in stages]


@router.post("/ideas/{idea_id}/advance", response_model=IdeaDetailResponse)
def advance_idea(
    idea_id: int,
    body: AdvanceRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("evaluator", "admin")),
) -> IdeaDetailResponse:
    """
    Submit a stage review and advance (or terminate) the idea's pipeline position.
    Returns the updated idea detail.
    """
    from app.services import idea_service

    stage_service.advance(
        idea_id=idea_id,
        stage_id=body.stage_id,
        outcome=body.outcome,
        comment=body.comment,
        current_user=current_user,
        db=db,
    )
    return idea_service.get_idea_detail(idea_id, current_user, db)


@router.get("/ideas/{idea_id}/reviews", response_model=list[StageReviewResponse])
def list_idea_reviews(
    idea_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_role("evaluator", "admin")),
) -> list[StageReviewResponse]:
    """Return all stage reviews for an idea, ordered by reviewed_at."""
    from app.models.idea import Idea

    idea = db.get(Idea, idea_id)
    if idea is None:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Idea not found")

    rows = stage_service.get_idea_reviews(idea_id, db)
    return [StageReviewResponse(**row) for row in rows]

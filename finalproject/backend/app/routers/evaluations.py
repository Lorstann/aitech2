from fastapi import APIRouter, BackgroundTasks, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_role
from app.models.user import User
from app.schemas.evaluation import StatusPatchRequest
from app.schemas.idea import IdeaDetailResponse
from app.services import evaluation_service, idea_service, notification_service

router = APIRouter()


@router.patch("/ideas/{idea_id}/status", response_model=IdeaDetailResponse)
def patch_idea_status(
    idea_id: int,
    body: StatusPatchRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
) -> IdeaDetailResponse:
    from app.models.user import User as UserModel

    if body.status == "under_review":
        idea = evaluation_service.claim_idea(idea_id, current_user, db)
    else:
        idea, _eval = evaluation_service.record_decision(
            idea_id, body.status, body.comment, current_user, db
        )

    # Look up submitter for notification
    submitter = db.get(UserModel, idea.submitter_id)
    if submitter:
        notification_service.dispatch(
            idea, body.status, submitter, db, background_tasks, body.comment
        )

    return idea_service.get_idea_detail(idea_id, current_user, db)

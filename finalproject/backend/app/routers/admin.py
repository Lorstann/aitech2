
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_role
from app.models.evaluation import Evaluation
from app.models.idea import Idea
from app.models.user import User
from app.schemas.user import MetricsResponse
from app.services.utils import business_days_elapsed

router = APIRouter()


@router.get("/metrics", response_model=MetricsResponse)
def get_metrics(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
) -> MetricsResponse:
    from sqlalchemy import func

    total = db.scalar(select(func.count(Idea.id))) or 0

    # Average evaluation turnaround in business days
    evaluated_ideas = db.execute(
        select(Idea.created_at, Evaluation.evaluated_at)
        .join(Evaluation, Evaluation.idea_id == Idea.id)
    ).all()

    avg_turnaround: float | None = None
    if evaluated_ideas:
        durations = [
            business_days_elapsed(row.created_at.date(), row.evaluated_at.date())
            for row in evaluated_ideas
        ]
        avg_turnaround = sum(durations) / len(durations)

    return MetricsResponse(
        total_submissions=total,
        avg_turnaround_business_days=avg_turnaround,
    )

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_role
from app.models.idea import Idea
from app.models.user import User
from app.schemas.idea import IdeaCreateRequest, IdeaDetailResponse, IdeaListItem, PaginatedIdeas
from app.services import idea_service

router = APIRouter()


@router.get("", response_model=PaginatedIdeas)
def list_all_ideas(
    status_filter: str | None = Query(None, alias="status"),
    category: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
) -> PaginatedIdeas:
    from sqlalchemy import func

    base = select(Idea).join(User, Idea.submitter_id == User.id)
    count_q = select(func.count(Idea.id))
    if status_filter:
        base = base.where(Idea.status == status_filter)
        count_q = count_q.where(Idea.status == status_filter)
    if category:
        base = base.where(Idea.category == category)
        count_q = count_q.where(Idea.category == category)

    total = db.scalar(count_q) or 0
    offset = (page - 1) * page_size
    rows = db.execute(
        select(Idea, User.email.label("submitter_email"))
        .join(User, Idea.submitter_id == User.id)
        .where(*([Idea.status == status_filter] if status_filter else []))
        .where(*([Idea.category == category] if category else []))
        .order_by(Idea.created_at.desc())
        .offset(offset)
        .limit(page_size)
    ).all()

    items = [
        IdeaListItem(
            id=idea.id,
            title=idea.title,
            category=idea.category,
            status=idea.status,
            created_at=idea.created_at,
            is_overdue=idea_service.compute_is_overdue(idea),
            extra_fields=idea.extra_fields or {},
            submitter_email=email,
        )
        for idea, email in rows
    ]
    return PaginatedIdeas(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=IdeaDetailResponse, status_code=status.HTTP_201_CREATED)
def create_idea(
    body: IdeaCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("submitter")),
) -> IdeaDetailResponse:
    idea = idea_service.create_idea(current_user.id, body, db)
    return idea_service.get_idea_detail(idea.id, current_user, db)


@router.get("/mine", response_model=PaginatedIdeas)
def list_my_ideas(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("submitter")),
) -> PaginatedIdeas:
    return idea_service.list_mine(current_user.id, current_user.email, page, page_size, db)


@router.get("/{idea_id}", response_model=IdeaDetailResponse)
def get_idea(
    idea_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> IdeaDetailResponse:
    return idea_service.get_idea_detail(idea_id, current_user, db)

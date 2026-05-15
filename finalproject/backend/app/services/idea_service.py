"""Idea service: create, list, retrieve, overdue computation."""

from datetime import UTC, date, datetime
from typing import Literal

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.attachment import Attachment
from app.models.evaluation import Evaluation
from app.models.idea import Idea
from app.models.user import User
from app.schemas.extra_fields import validate_extra_fields
from app.schemas.idea import (
    VALID_CATEGORIES,
    AttachmentResponse,
    EvaluationSummary,
    IdeaCreateRequest,
    IdeaDetailResponse,
    IdeaListItem,
    IdeaSaveRequest,
    PaginatedIdeas,
)
from app.services.utils import business_days_elapsed

TERMINAL_STATUSES = frozenset(["accepted", "rejected"])


def compute_is_overdue(idea: Idea) -> bool:
    """True if idea has been open > 5 business days (Mon-Fri)."""
    if idea.status in TERMINAL_STATUSES:
        return False
    reference: datetime = (
        idea.created_at if idea.status == "submitted" else idea.status_changed_at
    )
    today = date.today()
    ref_date = reference.date() if isinstance(reference, datetime) else reference
    return business_days_elapsed(ref_date, today) > 5


def create_idea(
    submitter_id: int,
    data: IdeaCreateRequest,
    db: Session,
    intent: Literal["draft", "submit"] = "submit",
) -> Idea:
    if data.category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid category. Must be one of: {', '.join(sorted(VALID_CATEGORIES))}",
        )
    now = datetime.now(UTC)
    if intent == "submit":
        from pydantic import ValidationError

        try:
            clean_extra = validate_extra_fields(data.category, data.extra_fields or {})
        except ValidationError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=exc.errors(),
            ) from None
        idea = Idea(
            submitter_id=submitter_id,
            title=data.title,
            description=data.description,
            category=data.category,
            expected_impact=data.expected_impact,
            status="submitted",
            extra_fields=clean_extra if clean_extra else None,
            created_at=now,
            status_changed_at=now,
            updated_at=now,
        )
    else:
        # Draft: only title + category required; other fields may be empty strings
        idea = Idea(
            submitter_id=submitter_id,
            title=data.title,
            description=data.description or "",
            category=data.category,
            expected_impact=data.expected_impact or "",
            status="draft",
            extra_fields=data.extra_fields if data.extra_fields else None,
            created_at=now,
            status_changed_at=now,
            updated_at=now,
        )
    db.add(idea)
    db.commit()
    db.refresh(idea)
    return idea


def list_mine(
    submitter_id: int, submitter_email: str, page: int, page_size: int, db: Session
) -> PaginatedIdeas:
    offset = (page - 1) * page_size
    total = db.scalar(
        select(func.count(Idea.id)).where(Idea.submitter_id == submitter_id)
    ) or 0
    ideas = db.scalars(
        select(Idea)
        .where(Idea.submitter_id == submitter_id)
        .order_by(Idea.created_at.desc())
        .offset(offset)
        .limit(page_size)
    ).all()

    items = [
        IdeaListItem(
            id=i.id,
            title=i.title,
            category=i.category,
            status=i.status,
            created_at=i.created_at,
            updated_at=i.updated_at,
            is_overdue=compute_is_overdue(i),
            extra_fields=i.extra_fields or {},
            submitter_email=submitter_email,
        )
        for i in ideas
    ]
    return PaginatedIdeas(items=items, total=total, page=page, page_size=page_size)


def get_idea_detail(idea_id: int, requester: User, db: Session) -> IdeaDetailResponse:
    idea = db.get(Idea, idea_id)
    if not idea:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Idea not found")
    if requester.role == "submitter" and idea.submitter_id != requester.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your idea")

    attachment = db.scalar(select(Attachment).where(Attachment.idea_id == idea_id))
    evaluation = db.scalar(select(Evaluation).where(Evaluation.idea_id == idea_id))

    return IdeaDetailResponse(
        id=idea.id,
        submitter_id=idea.submitter_id,
        title=idea.title,
        description=idea.description,
        category=idea.category,
        expected_impact=idea.expected_impact,
        status=idea.status,
        created_at=idea.created_at,
        status_changed_at=idea.status_changed_at,
        updated_at=idea.updated_at,
        is_overdue=compute_is_overdue(idea),
        extra_fields=idea.extra_fields or {},
        attachment=AttachmentResponse.model_validate(attachment) if attachment else None,
        evaluation=EvaluationSummary.model_validate(evaluation) if evaluation else None,
    )


def update_idea(
    db: Session,
    idea: Idea,
    payload: IdeaSaveRequest,
) -> Idea:
    """Re-save or submit a draft.  Validates required fields when intent='submit'."""
    if payload.category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid category. Must be one of: {', '.join(sorted(VALID_CATEGORIES))}",
        )
    now = datetime.now(UTC)
    if payload.intent == "submit":
        if not payload.description:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Description is required when submitting",
            )
        if not payload.expected_impact:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Expected impact is required when submitting",
            )
        from pydantic import ValidationError

        try:
            clean_extra = validate_extra_fields(payload.category, payload.extra_fields or {})
        except ValidationError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=exc.errors(),
            ) from None
        idea.description = payload.description
        idea.expected_impact = payload.expected_impact
        idea.extra_fields = clean_extra if clean_extra else None
        idea.status = "submitted"
        idea.status_changed_at = now
    else:
        idea.description = payload.description or idea.description
        idea.expected_impact = payload.expected_impact or idea.expected_impact
        idea.extra_fields = payload.extra_fields if payload.extra_fields is not None else idea.extra_fields

    idea.title = payload.title
    idea.category = payload.category
    idea.updated_at = now
    db.commit()
    db.refresh(idea)
    return idea


def delete_idea(db: Session, idea: Idea) -> None:
    """Permanently delete a draft and all its attachment files."""
    from app.models.attachment import Attachment as AttachmentModel
    from app.services import file_service

    attachment_ids = list(
        db.scalars(select(AttachmentModel.id).where(AttachmentModel.idea_id == idea.id))
    )
    if attachment_ids:
        file_service.delete_attachments(attachment_ids, db)
    db.delete(idea)
    db.commit()

import json

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_role
from app.models.attachment import Attachment
from app.models.idea import Idea
from app.models.user import User
from app.schemas.idea import IdeaCreateRequest, IdeaDetailResponse, IdeaListItem, PaginatedIdeas
from app.schemas.idea import IdeaSaveRequest
from app.services import file_service, idea_service

router = APIRouter()


@router.get("", response_model=PaginatedIdeas)
def list_all_ideas(
    status_filter: str | None = Query(None, alias="status"),
    stage: str | None = Query(None),
    category: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("evaluator", "admin")),
) -> PaginatedIdeas:
    # `stage` is a semantic alias for the pipeline-status filter
    effective_status = status_filter or stage
    base = select(Idea).join(User, Idea.submitter_id == User.id)
    count_q = select(func.count(Idea.id))
    # FR-003: drafts are always excluded from the admin queue regardless of status filter
    base = base.where(Idea.status != "draft")
    count_q = count_q.where(Idea.status != "draft")
    if effective_status:
        base = base.where(Idea.status == effective_status)
        count_q = count_q.where(Idea.status == effective_status)
    if category:
        base = base.where(Idea.category == category)
        count_q = count_q.where(Idea.category == category)

    total = db.scalar(count_q) or 0
    offset = (page - 1) * page_size
    rows = db.execute(
        select(Idea, User.email.label("submitter_email"))
        .join(User, Idea.submitter_id == User.id)
        .where(Idea.status != "draft")
        .where(*([Idea.status == effective_status] if effective_status else []))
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
            updated_at=idea.updated_at,
            is_overdue=idea_service.compute_is_overdue(idea),
            extra_fields=idea.extra_fields or {},
            submitter_email=email,
        )
        for idea, email in rows
    ]
    return PaginatedIdeas(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=IdeaDetailResponse, status_code=status.HTTP_201_CREATED)
async def create_idea(
    # US-021: switched from JSON body to multipart/form-data to support file attachments
    title: str = Form(..., min_length=1, max_length=255),
    description: str = Form(default=""),
    category: str = Form(...),
    expected_impact: str = Form(default=""),
    extra_fields_json: str = Form(default="{}"),
    intent: str = Form(default="submit"),
    attachments: list[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("submitter")),
) -> IdeaDetailResponse:
    try:
        extra_fields = json.loads(extra_fields_json)
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="extra_fields_json must be valid JSON",
        )

    resolved_intent = "draft" if intent == "draft" else "submit"

    # For submit intent, enforce description and expected_impact at router level
    if resolved_intent == "submit":
        if not description:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Description is required",
            )
        if not expected_impact:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Expected impact is required",
            )

    body = IdeaCreateRequest(
        title=title,
        description=description or " ",  # placeholder to satisfy non-null; service will blank for drafts
        category=category,
        expected_impact=expected_impact or " ",
        extra_fields=extra_fields if extra_fields else None,
    )

    # Validate all attachments BEFORE creating the idea to prevent orphaned ideas (AC-7)
    validated_files = await file_service.validate_all(attachments)

    idea = idea_service.create_idea(current_user.id, body, db, intent=resolved_intent)

    if validated_files:
        file_service.store_all(idea.id, validated_files, db)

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


@router.patch("/{idea_id}", response_model=IdeaDetailResponse)
async def patch_idea(
    idea_id: int,
    title: str = Form(..., min_length=1, max_length=255),
    category: str = Form(...),
    description: str = Form(default=""),
    expected_impact: str = Form(default=""),
    extra_fields_json: str = Form(default="{}"),
    intent: str = Form(default="draft"),
    attachments_to_remove_json: str = Form(default="[]"),
    attachments: list[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("submitter")),
) -> IdeaDetailResponse:
    """US-026: update/re-save a draft idea, optionally promoting it to submitted."""
    idea = db.get(Idea, idea_id)
    if not idea:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Idea not found")
    if idea.submitter_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    if idea.status != "draft":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only draft ideas can be edited",
        )

    try:
        extra_fields = json.loads(extra_fields_json)
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="extra_fields_json must be valid JSON",
        )

    try:
        attachment_ids_to_remove: list[int] = json.loads(attachments_to_remove_json)
    except (json.JSONDecodeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="attachments_to_remove_json must be a JSON array of integers",
        )

    resolved_intent = "draft" if intent == "draft" else "submit"

    # For submit intent, validate required fields before touching any files (I2)
    if resolved_intent == "submit":
        if not description:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Description is required",
            )
        if not expected_impact:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Expected impact is required",
            )

    # Validate file count: existing - to_remove + new uploads ≤ 5
    existing_count = db.scalar(
        select(func.count(Attachment.id)).where(Attachment.idea_id == idea_id)
    ) or 0
    remove_count = len([i for i in attachment_ids_to_remove if isinstance(i, int)])
    new_count = len(attachments)
    if (existing_count - remove_count + new_count) > 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Attachment limit exceeded. Max 5 attachments. "
                   f"Current: {existing_count}, removing: {remove_count}, adding: {new_count}.",
        )

    payload = IdeaSaveRequest(
        title=title,
        category=category,
        description=description or None,
        expected_impact=expected_impact or None,
        extra_fields=extra_fields if extra_fields else None,
        intent=resolved_intent,  # type: ignore[arg-type]
    )

    # I2: call update_idea FIRST (may raise 422); only delete attachments after success
    updated_idea = idea_service.update_idea(db, idea, payload)

    # Delete removed attachments AFTER save succeeded
    if attachment_ids_to_remove:
        file_service.delete_attachments(attachment_ids_to_remove, db)

    # Store new attachments
    if attachments:
        validated = await file_service.validate_attachments(attachments)
        file_service.save_attachments(validated, updated_idea.id, db)

    return idea_service.get_idea_detail(idea_id, current_user, db)


@router.delete("/{idea_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_idea(
    idea_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("submitter")),
) -> None:
    """US-025: permanently delete a draft and all its attachments."""
    idea = db.get(Idea, idea_id)
    if not idea:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Idea not found")
    if idea.submitter_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    if idea.status != "draft":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only draft ideas can be deleted",
        )
    idea_service.delete_idea(db, idea)

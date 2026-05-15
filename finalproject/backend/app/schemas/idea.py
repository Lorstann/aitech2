from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

VALID_CATEGORIES = frozenset(
    [
        "Process Improvement",
        "Cost Reduction",
        "Customer Experience",
        "Technology & Innovation",
        "People & Culture",
        "Other",
    ]
)


class AttachmentResponse(BaseModel):
    id: int
    display_filename: str
    mime_type: str
    file_size_bytes: int
    uploaded_at: datetime

    model_config = {"from_attributes": True}


class EvaluationSummary(BaseModel):
    decision: str
    comment: str
    evaluated_at: datetime

    model_config = {"from_attributes": True}


class IdeaCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1)
    category: str
    expected_impact: str = Field(min_length=1)
    extra_fields: dict[str, Any] | None = None

    def validate_category(self) -> None:
        from fastapi import HTTPException, status

        if self.category not in VALID_CATEGORIES:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Invalid category. Must be one of: {', '.join(sorted(VALID_CATEGORIES))}",
            )


class IdeaListItem(BaseModel):
    id: int
    title: str
    category: str
    status: str
    created_at: datetime
    updated_at: datetime | None = None
    is_overdue: bool = False
    extra_fields: dict[str, Any] = Field(default_factory=dict)
    submitter_email: str = ""

    model_config = {"from_attributes": True}


class IdeaDetailResponse(BaseModel):
    id: int
    submitter_id: int
    title: str
    description: str
    category: str
    expected_impact: str
    status: str
    created_at: datetime
    status_changed_at: datetime
    updated_at: datetime | None = None
    is_overdue: bool = False
    extra_fields: dict[str, Any] = Field(default_factory=dict)
    attachment: AttachmentResponse | None = None
    evaluation: EvaluationSummary | None = None

    model_config = {"from_attributes": True}


class PaginatedIdeas(BaseModel):
    items: list[IdeaListItem]
    total: int
    page: int
    page_size: int


class IdeaSaveRequest(BaseModel):
    """Lenient schema used by PATCH /ideas/{id} for draft re-saves and submissions."""

    title: str = Field(..., min_length=1, max_length=255)
    category: str
    description: str | None = None
    expected_impact: str | None = None
    extra_fields: dict[str, Any] | None = None
    intent: Literal["draft", "submit"] = "draft"

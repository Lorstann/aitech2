from datetime import datetime

from pydantic import BaseModel, field_validator


class StatusPatchRequest(BaseModel):
    status: str
    comment: str | None = None

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        allowed = {"under_review", "accepted", "rejected"}
        if v not in allowed:
            raise ValueError(f"status must be one of: {', '.join(sorted(allowed))}")
        return v

    @field_validator("comment")
    @classmethod
    def validate_comment(cls, v: str | None) -> str | None:
        if v is not None and len(v) > 2000:
            raise ValueError("comment must be 2000 characters or fewer")
        return v


class EvaluationResponse(BaseModel):
    id: int
    idea_id: int
    evaluator_id: int
    decision: str
    comment: str | None
    evaluated_at: datetime

    model_config = {"from_attributes": True}

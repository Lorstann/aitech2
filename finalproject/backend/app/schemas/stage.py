import json
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, field_validator


class OutcomeEntry(BaseModel):
    outcome: str
    is_rejection: bool


class PipelineStageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    display_order: int
    description: str
    valid_outcomes: list[OutcomeEntry]
    advances_to_status: str

    @field_validator("valid_outcomes", mode="before")
    @classmethod
    def parse_valid_outcomes(cls, v: Any) -> Any:
        if isinstance(v, str):
            return json.loads(v)
        return v


class AdvanceRequest(BaseModel):
    stage_id: int
    outcome: str
    comment: str | None = None


class StageReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    idea_id: int
    stage_id: int
    reviewer_id: int
    outcome: str
    comment: str | None
    reviewed_at: datetime
    stage_name: str | None = None

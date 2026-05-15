"""Per-category Pydantic v2 validation models for idea extra_fields.

Each model uses ``model_config = {"extra": "ignore"}`` so that unknown keys
are stripped silently (FR-P2-008). The dispatcher ``validate_extra_fields``
instantiates the correct model for the given category, raises ValidationError
on any constraint violation, and returns a clean dict with None values excluded.
"""

from typing import Literal

from pydantic import BaseModel, Field


class CostReductionExtra(BaseModel):
    model_config = {"extra": "ignore"}

    estimated_savings_usd: float | None = Field(default=None, ge=0, le=999_999_999)
    payback_period_months: int | None = Field(default=None, ge=1, le=120)
    implementation_cost_usd: float | None = Field(default=None, ge=0, le=999_999_999)


class ProcessImprovementExtra(BaseModel):
    model_config = {"extra": "ignore"}

    affected_team: str = Field(min_length=1, max_length=100)
    time_saved_hours_per_week: float | None = Field(default=None, ge=0)
    involves_automation: bool | None = None


class CustomerExperienceExtra(BaseModel):
    model_config = {"extra": "ignore"}

    customer_segment: str = Field(min_length=1, max_length=100)
    satisfaction_metric: str | None = Field(default=None, max_length=100)
    urgency: Literal["low", "medium", "high"] = "medium"


class TechnologyInnovationExtra(BaseModel):
    model_config = {"extra": "ignore"}

    technology_stack: str = Field(min_length=1, max_length=255)
    complexity: Literal["low", "medium", "high"]
    requires_external_expertise: bool


class PeopleCultureExtra(BaseModel):
    model_config = {"extra": "ignore"}

    affected_employee_group: str = Field(min_length=1, max_length=100)
    hr_sub_category: Literal["wellbeing", "learning", "diversity", "recognition", "other"]
    scope: Literal["team", "department", "company-wide"]


class OtherExtra(BaseModel):
    model_config = {"extra": "ignore"}

    additional_context: str | None = None


_CATEGORY_MODEL_MAP: dict[str, type[BaseModel]] = {
    "Cost Reduction": CostReductionExtra,
    "Process Improvement": ProcessImprovementExtra,
    "Customer Experience": CustomerExperienceExtra,
    "Technology & Innovation": TechnologyInnovationExtra,
    "People & Culture": PeopleCultureExtra,
    "Other": OtherExtra,
}


def validate_extra_fields(category: str, raw: dict) -> dict:
    """Validate *raw* against the per-category schema and return a clean dict.

    Unknown keys are stripped (``extra="ignore"``). Required fields missing
    or values out of range raise ``pydantic.ValidationError``, which the
    caller must convert into an HTTP 422 response.

    Returns an empty dict for categories not in the map (should not happen in
    practice because category is validated upstream).
    """
    model_class = _CATEGORY_MODEL_MAP.get(category)
    if model_class is None:
        return {}
    instance = model_class.model_validate(raw)
    return instance.model_dump(exclude_none=True)

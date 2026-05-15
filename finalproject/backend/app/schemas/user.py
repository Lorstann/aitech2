from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class UserRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"  # noqa: S105


class RefreshRequest(BaseModel):
    refresh_token: str


class UserResponse(BaseModel):
    id: int
    email: str
    role: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class UserListItem(BaseModel):
    id: int
    email: str
    role: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class UserPatchRequest(BaseModel):
    role: str | None = None
    is_active: bool | None = None

    def model_post_init(self, __context) -> None:
        if self.role is not None:
            allowed = {"submitter", "admin"}
            if self.role not in allowed:
                raise ValueError(f"role must be one of: {', '.join(sorted(allowed))}")


class PaginatedUsers(BaseModel):
    items: list[UserListItem]
    total: int
    page: int
    page_size: int


class MetricsResponse(BaseModel):
    total_submissions: int
    avg_turnaround_business_days: float | None

    model_config = {"from_attributes": True}

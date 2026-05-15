from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_role
from app.models.user import User
from app.schemas.user import PaginatedUsers, UserPatchRequest, UserResponse
from app.services import user_service

router = APIRouter()


@router.get("", response_model=PaginatedUsers)
def list_users(
    q: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
) -> PaginatedUsers:
    return user_service.search_users(q, page, page_size, db)


@router.patch("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    body: UserPatchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
) -> UserResponse:
    user = user_service.update_user(user_id, body, db)
    return UserResponse.model_validate(user)

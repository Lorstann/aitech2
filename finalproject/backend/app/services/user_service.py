"""User management service: search users, update role/active status."""

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.user import PaginatedUsers, UserListItem, UserPatchRequest

ALLOWED_ROLES = frozenset(["submitter", "admin"])


def search_users(q: str | None, page: int, page_size: int, db: Session) -> PaginatedUsers:
    base = select(User)
    count_q = select(func.count(User.id))
    if q:
        pattern = f"%{q}%"
        base = base.where(User.email.ilike(pattern))
        count_q = count_q.where(User.email.ilike(pattern))

    total = db.scalar(count_q) or 0
    offset = (page - 1) * page_size
    users = db.scalars(base.order_by(User.created_at.desc()).offset(offset).limit(page_size)).all()
    items = [UserListItem.model_validate(u) for u in users]
    return PaginatedUsers(items=items, total=total, page=page, page_size=page_size)


def update_user(user_id: int, patch: UserPatchRequest, db: Session) -> User:
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if patch.role is not None:
        if patch.role not in ALLOWED_ROLES:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"role must be one of: {', '.join(sorted(ALLOWED_ROLES))}",
            )
        user.role = patch.role
    if patch.is_active is not None:
        user.is_active = patch.is_active
    db.commit()
    db.refresh(user)
    return user

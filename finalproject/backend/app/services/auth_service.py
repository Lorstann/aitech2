"""Authentication service: register, login, logout, token refresh."""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException, status
from jose import jwt
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.schemas.user import TokenResponse
from app.services import lockout_service

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def _issue_access_token(user_id: int) -> str:
    expire = datetime.now(UTC) + timedelta(
        hours=settings.jwt_access_token_expire_hours
    )
    payload = {"sub": str(user_id), "exp": expire}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def _issue_refresh_token(user_id: int, db: Session) -> str:
    raw = secrets.token_urlsafe(48)
    token_hash = _hash_token(raw)
    expires_at = datetime.now(UTC) + timedelta(
        days=settings.jwt_refresh_token_expire_days
    )
    rt = RefreshToken(user_id=user_id, token_hash=token_hash, expires_at=expires_at)
    db.add(rt)
    db.commit()
    return raw


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def register(email: str, password: str, db: Session) -> User:
    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(
        email=email,
        hashed_password=pwd_context.hash(password),
        role="submitter",
        is_active=True,
        created_at=datetime.now(UTC),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def login(email: str, password: str, db: Session) -> TokenResponse:
    locked, unlock_at = lockout_service.is_locked_out(email, db)
    if locked:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                f"Account temporarily locked. Try again after "
                f"{unlock_at.isoformat() if unlock_at else 'some time'}."
            ),
        )

    user = db.scalar(select(User).where(User.email == email))
    if not user or not user.is_active or not pwd_context.verify(password, user.hashed_password):
        lockout_service.record_failed_attempt(email, db)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    lockout_service.reset_attempts(email, db)
    access_token = _issue_access_token(user.id)
    refresh_token = _issue_refresh_token(user.id, db)
    return TokenResponse(access_token=access_token, refresh_token=refresh_token)


def refresh(raw_refresh_token: str, db: Session) -> TokenResponse:
    token_hash = _hash_token(raw_refresh_token)
    rt = db.scalar(
        select(RefreshToken).where(
            RefreshToken.token_hash == token_hash,
            RefreshToken.expires_at > datetime.now(UTC),
        )
    )
    if not rt:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )

    user = db.get(User, rt.user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    # Rotate: delete old token, issue new pair
    db.delete(rt)
    db.commit()

    access_token = _issue_access_token(user.id)
    new_refresh_token = _issue_refresh_token(user.id, db)
    return TokenResponse(access_token=access_token, refresh_token=new_refresh_token)


def logout(raw_refresh_token: str, db: Session) -> None:
    token_hash = _hash_token(raw_refresh_token)
    rt = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if rt:
        db.delete(rt)
        db.commit()

"""Brute-force lockout service.

Policy: ≥ 5 failed login attempts within a 15-minute rolling window → locked out.
"""

from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.login_attempt import LoginAttempt

WINDOW_MINUTES = 15
MAX_ATTEMPTS = 5


def record_failed_attempt(email: str, db: Session) -> None:
    attempt = LoginAttempt(email=email, attempted_at=datetime.now(UTC))
    db.add(attempt)
    db.commit()


def is_locked_out(email: str, db: Session) -> tuple[bool, datetime | None]:
    """Return (is_locked, unlock_at).

    unlock_at is the earliest datetime when the oldest attempt in the window
    will expire (window start + 15 min).
    """
    window_start = datetime.now(UTC) - timedelta(minutes=WINDOW_MINUTES)
    count = db.scalar(
        select(func.count(LoginAttempt.id)).where(
            LoginAttempt.email == email,
            LoginAttempt.attempted_at >= window_start,
        )
    )
    if (count or 0) >= MAX_ATTEMPTS:
        oldest = db.scalar(
            select(LoginAttempt.attempted_at)
            .where(
                LoginAttempt.email == email,
                LoginAttempt.attempted_at >= window_start,
            )
            .order_by(LoginAttempt.attempted_at.asc())
            .limit(1)
        )
        unlock_at = oldest + timedelta(minutes=WINDOW_MINUTES) if oldest else None
        return True, unlock_at
    return False, None


def reset_attempts(email: str, db: Session) -> None:
    db.query(LoginAttempt).filter(LoginAttempt.email == email).delete()
    db.commit()

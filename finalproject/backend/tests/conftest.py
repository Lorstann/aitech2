import hashlib
from collections.abc import Generator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from jose import jwt
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.models.user import User

# ---------------------------------------------------------------------------
# In-memory SQLite — StaticPool keeps one connection; tables created/dropped per test
# ---------------------------------------------------------------------------
TEST_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(
    autocommit=False, autoflush=False, bind=test_engine
)


@pytest.fixture(scope="function")
def db() -> Generator[Session, None, None]:
    """Create all tables, yield a session, drop everything after the test."""
    Base.metadata.create_all(bind=test_engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(scope="function")
def client(db: Session) -> Generator[TestClient, None, None]:
    """TestClient with get_db overridden to the test session."""

    def override_get_db() -> Generator[Session, None, None]:
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# JWT helpers
# ---------------------------------------------------------------------------


def mint_access_token(user_id: int) -> str:
    """Mint a short-lived access JWT for testing (no role in payload)."""
    payload = {
        "sub": str(user_id),
        "exp": datetime.now(UTC) + timedelta(hours=1),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def mint_refresh_token_hash(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


# ---------------------------------------------------------------------------
# User factories
# ---------------------------------------------------------------------------


@pytest.fixture()
def submitter_user(db: Session) -> User:
    from passlib.context import CryptContext

    pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
    user = User(
        email="submitter@example.com",
        hashed_password=pwd_ctx.hash("Password1!"),
        role="submitter",
        is_active=True,
        created_at=datetime.now(UTC),
    )
    db.add(user)
    db.flush()
    db.refresh(user)
    return user


@pytest.fixture()
def admin_user(db: Session) -> User:
    from passlib.context import CryptContext

    pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
    user = User(
        email="admin@example.com",
        hashed_password=pwd_ctx.hash("AdminPass1!"),
        role="admin",
        is_active=True,
        created_at=datetime.now(UTC),
    )
    db.add(user)
    db.flush()
    db.refresh(user)
    return user


@pytest.fixture()
def submitter_token(submitter_user: User) -> str:
    return mint_access_token(submitter_user.id)


@pytest.fixture()
def admin_token(admin_user: User) -> str:
    return mint_access_token(admin_user.id)


@pytest.fixture()
def evaluator_user(db: Session) -> User:
    from passlib.context import CryptContext

    pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
    user = User(
        email="evaluator@example.com",
        hashed_password=pwd_ctx.hash("EvalPass1!"),
        role="evaluator",
        is_active=True,
        created_at=datetime.now(UTC),
    )
    db.add(user)
    db.flush()
    db.refresh(user)
    return user


@pytest.fixture()
def evaluator_token(evaluator_user: User) -> str:
    return mint_access_token(evaluator_user.id)


@pytest.fixture()
def evaluator2_user(db: Session) -> User:
    """A second evaluator for duplicate-review tests."""
    from passlib.context import CryptContext

    pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
    user = User(
        email="evaluator2@example.com",
        hashed_password=pwd_ctx.hash("EvalPass2!"),
        role="evaluator",
        is_active=True,
        created_at=datetime.now(UTC),
    )
    db.add(user)
    db.flush()
    db.refresh(user)
    return user


@pytest.fixture()
def evaluator2_token(evaluator2_user: User) -> str:
    return mint_access_token(evaluator2_user.id)

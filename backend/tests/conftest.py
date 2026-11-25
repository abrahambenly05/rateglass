"""Shared pytest fixtures.

Tests run against a separate PostgreSQL database (rateglass_test), never the dev database.
Every test starts with empty tables plus the reference data seeded below.
"""

import os
from collections.abc import Callable, Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, make_url, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.core.security import create_access_token, hash_password
from app.db.base import Base
from app.db.session import get_db
from app.main import app

# Importing app.models registers every table on Base.metadata.
from app.models import Currency, Provider, User

TEST_DB_NAME = "rateglass_test"
DEFAULT_PASSWORD = "password123"

# Tests must never call the external rate API, even if .env turns the scheduler on.
settings.scheduler_enabled = False


def _test_database_url() -> str:
    url = os.getenv("TEST_DATABASE_URL")
    if url:
        return url
    return (
        make_url(settings.database_url)
        .set(database=TEST_DB_NAME)
        .render_as_string(hide_password=False)
    )


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    url = _test_database_url()
    # Safety guard: the tables are dropped and truncated, so never point this at real data.
    if not (make_url(url).database or "").endswith("_test"):
        pytest.exit(f"Refusing to run tests: database name must end with '_test' ({url!r}).")

    test_engine = create_engine(url, pool_pre_ping=True)
    Base.metadata.drop_all(test_engine)
    Base.metadata.create_all(test_engine)
    yield test_engine
    Base.metadata.drop_all(test_engine)
    test_engine.dispose()


@pytest.fixture(scope="session")
def session_factory(engine: Engine) -> sessionmaker[Session]:
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@pytest.fixture
def db_session(engine: Engine, session_factory: sessionmaker[Session]) -> Iterator[Session]:
    session = session_factory()
    try:
        yield session
    finally:
        session.close()
        tables = ", ".join(f'"{table.name}"' for table in Base.metadata.sorted_tables)
        with engine.begin() as conn:
            conn.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))


@pytest.fixture(autouse=True)
def reference_data(db_session: Session) -> None:
    """Providers and currencies that most endpoints expect to exist."""
    db_session.add_all(
        [
            Provider(code="BI", name="Bank Indonesia"),
            Provider(code="ECB", name="European Central Bank"),
            Currency(code="IDR", name="Indonesia Rupiah", symbol="Rp"),
            Currency(code="USD", name="US Dollar", symbol="$"),
            Currency(code="EUR", name="Euro", symbol="€"),
            Currency(code="JPY", name="Japanese Yen", symbol="¥"),
        ]
    )
    db_session.commit()


@pytest.fixture
def client(session_factory: sessionmaker[Session], db_session: Session) -> Iterator[TestClient]:
    def override_get_db() -> Iterator[Session]:
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def make_user(db_session: Session) -> Callable[..., User]:
    def _make_user(
        email: str = "user@example.com",
        password: str = DEFAULT_PASSWORD,
        full_name: str = "Test User",
        is_admin: bool = False,
        is_active: bool = True,
    ) -> User:
        user = User(
            email=email,
            full_name=full_name,
            password_hash=hash_password(password),
            is_admin=is_admin,
            is_active=is_active,
        )
        db_session.add(user)
        db_session.commit()
        return user

    return _make_user


@pytest.fixture
def user(make_user: Callable[..., User]) -> User:
    return make_user()


@pytest.fixture
def admin_user(make_user: Callable[..., User]) -> User:
    return make_user(email="admin@example.com", full_name="Admin User", is_admin=True)


def auth_headers(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


@pytest.fixture
def user_headers(user: User) -> dict[str, str]:
    return auth_headers(user)


@pytest.fixture
def admin_headers(admin_user: User) -> dict[str, str]:
    return auth_headers(admin_user)

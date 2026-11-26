import pytest

from app.core.config import Settings


@pytest.mark.parametrize(
    "url",
    [
        "postgres://user:secret@db.example.com:5432/rateglass?sslmode=require",
        "postgresql://user:secret@db.example.com:5432/rateglass?sslmode=require",
        "postgresql+psycopg://user:secret@db.example.com:5432/rateglass?sslmode=require",
    ],
)
def test_database_url_always_uses_psycopg(url: str) -> None:
    settings = Settings(database_url=url, secret_key="test-secret")

    assert settings.database_url == (
        "postgresql+psycopg://user:secret@db.example.com:5432/rateglass?sslmode=require"
    )

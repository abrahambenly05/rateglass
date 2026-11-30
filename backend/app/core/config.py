from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    database_url: str
    secret_key: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24
    frankfurter_base_url: str = "https://api.frankfurter.dev"
    frontend_origin: str = "http://localhost:5173"

    # Daily rate sync. Off by default so tests and one-off scripts never call the external API.
    scheduler_enabled: bool = False
    # Crontab format (minute hour day month day-of-week), read in the timezone below.
    sync_cron: str = "30 12,23 * * mon-fri"
    sync_timezone: str = "Asia/Jakarta"

    # Vercel Cron Jobs send this as "Authorization: Bearer <secret>". Empty turns /cron/sync off.
    cron_secret: str | None = None

    model_config = SettingsConfigDict(
        env_file=ROOT_DIR / ".env",
        extra="ignore",
    )

    @field_validator("database_url")
    @classmethod
    def use_psycopg_driver(cls, value: str) -> str:
        """Hosting providers give postgres:// URLs; SQLAlchemy needs to be told to use psycopg."""
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value.removeprefix(prefix)
        return value


settings = Settings()

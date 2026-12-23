"""Application configuration loaded from backend/.env."""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

BACKEND_ROOT = Path(__file__).resolve().parents[1]
ENV_PATH = BACKEND_ROOT / ".env"


class Settings:
    """Runtime settings for the SupplyChain Hub API."""

    def __init__(self) -> None:
        if ENV_PATH.exists():
            load_dotenv(dotenv_path=ENV_PATH, override=False)
        else:
            load_dotenv(override=False)

        # No password default: set DATABASE_URL in backend/.env
        self.database_url: str = os.getenv(
            "DATABASE_URL",
            "postgresql://postgres@127.0.0.1:5432/supplychain",
        )
        # The UI reaches the API through a same-origin proxy, so only local dev
        # origins are allowed unless CORS_ORIGINS says otherwise.
        raw_origins = os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        )
        self.cors_origins: list[str] = [
            origin.strip() for origin in raw_origins.split(",") if origin.strip()
        ]

        self.domo_instance: str = os.getenv("DOMO_INSTANCE", "").strip().rstrip("/")
        self.domo_developer_token: str = os.getenv("DOMO_DEVELOPER_TOKEN", "").strip()
        self.domo_model: str = os.getenv("DOMO_MODEL", "").strip()


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()

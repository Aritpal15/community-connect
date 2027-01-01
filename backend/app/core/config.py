"""Environment-driven settings with startup security guardrails."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_env: Literal["local", "production"] = "local"
    app_name: str = "Community Connect API"
    debug: bool = False

    aws_region: str = "ap-south-1"
    dynamodb_table_name: str = "community-connect"
    dynamodb_endpoint_url: str | None = None
    aws_access_key_id: str | None = None
    aws_secret_access_key: str | None = None

    jwt_secret_key: str
    jwt_algorithm: Literal["HS256"] = "HS256"
    jwt_expires_minutes: int = Field(default=10080, ge=5, le=43200)  # 5m to 30d

    cookie_name: str = "cc_session"
    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    cookie_domain: str | None = None

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    rate_limit_auth_max: int = Field(default=10, ge=1, le=1000)
    rate_limit_write_max: int = Field(default=30, ge=1, le=1000)
    rate_limit_window_seconds: int = Field(default=60, ge=10, le=3600)

    @field_validator("dynamodb_endpoint_url", "cookie_domain", mode="before")
    @classmethod
    def _empty_to_none(cls, value: str | None) -> str | None:
        if isinstance(value, str) and not value.strip():
            return None
        return value.strip() if isinstance(value, str) else value

    @field_validator("jwt_secret_key")
    @classmethod
    def _validate_jwt_secret(cls, value: str) -> str:
        secret = value.strip()
        if len(secret) < 32:
            raise ValueError("JWT_SECRET_KEY must be at least 32 characters long.")
        if "change_me" in secret.lower():
            raise ValueError("JWT_SECRET_KEY must be replaced with a random secret.")
        return secret

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.cors_origins.split(",") if o.strip()]

    @model_validator(mode="after")
    def _validate_security_invariants(self) -> "Settings":
        origins = self.cors_origins_list
        if not origins:
            raise ValueError("CORS_ORIGINS must specify at least one explicit origin.")
        if any("*" in o or o.lower() == "null" for o in origins):
            raise ValueError("Wildcard or null CORS origins are not allowed with credentials.")
        if self.cookie_samesite == "none" and not self.cookie_secure:
            raise ValueError("COOKIE_SAMESITE=none requires COOKIE_SECURE=true.")
        if self.app_env == "production":
            if not self.cookie_secure:
                raise ValueError("Production mode requires COOKIE_SECURE=true.")
            if self.debug:
                raise ValueError("Production mode must have DEBUG=false.")
            if self.dynamodb_endpoint_url:
                raise ValueError("Production mode must not set DYNAMODB_ENDPOINT_URL.")
            if any(not o.lower().startswith("https://") for o in origins):
                raise ValueError("Production CORS_ORIGINS must use https:// only.")
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()

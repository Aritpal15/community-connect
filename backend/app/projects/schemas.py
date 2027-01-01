"""Pydantic v2 schemas for volunteer projects."""

from __future__ import annotations

import re
from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.auth.schemas import INDIAN_STATES

ALLOWED_CAUSES = {
    "Teaching",
    "Tree Planting",
    "First Aid",
    "Food Distribution",
    "Animal Welfare",
}

PROJECT_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{4,64}$")


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str = Field(min_length=4, max_length=120)
    summary: str = Field(min_length=10, max_length=240)
    description: str = Field(min_length=20, max_length=3000)
    city: str = Field(min_length=2, max_length=80)
    state: str = Field(min_length=2, max_length=80)
    venue: str = Field(min_length=3, max_length=160)
    cause: str = Field(min_length=2, max_length=60)
    skills: list[str] = Field(min_length=1, max_length=6)
    date_iso: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    time_window: str = Field(min_length=4, max_length=60)
    total_slots: int = Field(ge=1, le=500)
    featured: bool = False

    @field_validator("state")
    @classmethod
    def _validate_state(cls, value: str) -> str:
        if value not in INDIAN_STATES:
            raise ValueError("Please choose a valid Indian state or union territory.")
        return value

    @field_validator("cause")
    @classmethod
    def _validate_cause(cls, value: str) -> str:
        if value not in ALLOWED_CAUSES:
            raise ValueError(f"Cause must be one of: {', '.join(sorted(ALLOWED_CAUSES))}.")
        return value

    @field_validator("skills")
    @classmethod
    def _clean_skills(cls, value: list[str]) -> list[str]:
        cleaned = [s.strip() for s in value if s.strip()]
        if not cleaned:
            raise ValueError("Include at least one skill or cause tag.")
        if any(len(s) > 40 for s in cleaned):
            raise ValueError("Each skill tag must be 40 characters or fewer.")
        return cleaned

    @field_validator("date_iso")
    @classmethod
    def _validate_date(cls, value: str) -> str:
        date.fromisoformat(value)
        return value


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str | None = Field(default=None, min_length=4, max_length=120)
    summary: str | None = Field(default=None, min_length=10, max_length=240)
    description: str | None = Field(default=None, min_length=20, max_length=3000)
    city: str | None = Field(default=None, min_length=2, max_length=80)
    state: str | None = Field(default=None, min_length=2, max_length=80)
    venue: str | None = Field(default=None, min_length=3, max_length=160)
    cause: str | None = Field(default=None, min_length=2, max_length=60)
    skills: list[str] | None = Field(default=None, min_length=1, max_length=6)
    date_iso: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    time_window: str | None = Field(default=None, min_length=4, max_length=60)
    total_slots: int | None = Field(default=None, ge=1, le=500)
    status: Literal["published", "archived"] | None = None

    @field_validator("state")
    @classmethod
    def _validate_state(cls, value: str | None) -> str | None:
        if value is not None and value not in INDIAN_STATES:
            raise ValueError("Please choose a valid Indian state or union territory.")
        return value

    @field_validator("cause")
    @classmethod
    def _validate_cause(cls, value: str | None) -> str | None:
        if value is not None and value not in ALLOWED_CAUSES:
            raise ValueError(f"Cause must be one of: {', '.join(sorted(ALLOWED_CAUSES))}.")
        return value

    @field_validator("skills")
    @classmethod
    def _clean_update_skills(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        cleaned = [s.strip() for s in value if s.strip()]
        if not cleaned:
            raise ValueError("Include at least one skill or cause tag.")
        if any(len(s) > 40 for s in cleaned):
            raise ValueError("Each skill tag must be 40 characters or fewer.")
        return cleaned

    @field_validator("date_iso")
    @classmethod
    def _validate_date(cls, value: str | None) -> str | None:
        if value is not None:
            date.fromisoformat(value)
        return value


class ProjectResponse(BaseModel):
    project_id: str
    title: str
    summary: str
    description: str
    city: str
    state: str
    venue: str
    cause: str
    skills: list[str]
    date_iso: str
    time_window: str
    total_slots: int
    filled_slots: int
    open_slots: int
    featured: bool
    status: Literal["published", "archived"]
    moderated_by_admin: bool = False
    organizer_id: str
    organizer_name: str
    created_at: str
    updated_at: str


class ProjectListResponse(BaseModel):
    items: list[ProjectResponse]
    total: int
    cities: list[str]
    states: list[str]
    causes: list[str]

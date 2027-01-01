"""Pydantic v2 schemas for volunteer project applications."""

from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ApplicationStatus = Literal["applied", "accepted", "waitlisted", "declined", "withdrawn"]
OrganizerDecisionStatus = Literal["accepted", "waitlisted", "declined"]

ID_RE = re.compile(r"^[a-zA-Z0-9_-]{4,64}$")


class ApplyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    project_id: str = Field(min_length=4, max_length=64)
    note: str = Field(default="", max_length=400)
    # Lightweight honeypot field — must stay empty for real users
    website: str = Field(default="", max_length=200)

    @field_validator("project_id")
    @classmethod
    def _validate_project_id(cls, value: str) -> str:
        if not ID_RE.match(value):
            raise ValueError("Invalid project ID format.")
        return value


class UpdateApplicationStatusRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: OrganizerDecisionStatus


class ApplicationResponse(BaseModel):
    application_id: str
    project_id: str
    user_id: str
    user_name: str
    user_email: str
    user_city: str
    project_title: str
    project_city: str
    project_state: str
    project_date_iso: str
    project_time_window: str
    organizer_id: str
    note: str
    status: ApplicationStatus
    created_at: str
    updated_at: str

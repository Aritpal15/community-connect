"""Pydantic v2 schemas for admin verification and moderation."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict


class PendingOrganizerResponse(BaseModel):
    user_id: str
    email: str
    full_name: str
    organization_name: str
    city: str
    state: str
    organizer_status: str
    created_at: str


class OrganizerDecisionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    decision: Literal["verified", "rejected"]


class UserStatusRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_active: bool


class ProjectModerationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["published", "archived"] | None = None
    featured: bool | None = None

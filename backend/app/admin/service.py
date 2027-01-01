"""Business logic for admin verification and moderation actions."""

from __future__ import annotations

import re
from typing import Any

from fastapi import status

from app.admin import repository
from app.admin.schemas import (
    OrganizerDecisionRequest,
    PendingOrganizerResponse,
    ProjectModerationRequest,
    UserStatusRequest,
)
from app.auth import repository as auth_repo
from app.auth.schemas import UserResponse
from app.auth.service import to_user_response
from app.core.errors import AppError
from app.core.security import utc_now_iso
from app.projects import repository as projects_repo
from app.projects.schemas import ProjectResponse
from app.projects.service import to_project_response

ID_RE = re.compile(r"^[a-zA-Z0-9_-]{4,64}$")


def _validate_id(raw_id: str, label: str) -> None:
    if not ID_RE.match(raw_id):
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail=f"{label} not found.")


def list_pending_organizers() -> list[PendingOrganizerResponse]:
    items = repository.list_pending_organizers()
    return [
        PendingOrganizerResponse(
            user_id=str(i["user_id"]),
            email=str(i["email"]),
            full_name=str(i["full_name"]),
            organization_name=str(i.get("organization_name", "")),
            city=str(i.get("city", "")),
            state=str(i.get("state", "")),
            organizer_status=str(i.get("organizer_status", "pending")),
            created_at=str(i.get("created_at", "")),
        )
        for i in items
    ]


def decide_organizer(user_id: str, data: OrganizerDecisionRequest) -> UserResponse:
    _validate_id(user_id, "Organizer")
    user = auth_repo.get_user_by_id(user_id)
    if not user or user.get("role") != "organizer":
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="Organizer account not found.")

    queue_items = repository.list_pending_organizers()
    queue_sk = next((str(i["SK"]) for i in queue_items if str(i.get("user_id")) == user_id), None)

    try:
        updated = repository.decide_organizer_atomic(
            user_id=user_id,
            decision=data.decision,
            updated_at=utc_now_iso(),
            queue_sk=queue_sk,
        )
    except ValueError as exc:
        raise AppError(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    return to_user_response(updated)


def list_users() -> list[UserResponse]:
    items = repository.list_all_users()
    return [to_user_response(u) for u in items]


def list_projects() -> list[ProjectResponse]:
    items = repository.list_all_projects()
    return [to_project_response(p) for p in items]


def update_user_status(
    target_user_id: str,
    data: UserStatusRequest,
    current_admin: dict[str, Any],
) -> UserResponse:
    _validate_id(target_user_id, "User")
    if target_user_id == str(current_admin["user_id"]) and not data.is_active:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot disable your own admin account.",
        )

    existing = auth_repo.get_user_by_id(target_user_id)
    if not existing:
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    updated = repository.set_user_active_status(target_user_id, data.is_active, utc_now_iso())
    return to_user_response(updated)


def moderate_project(project_id: str, data: ProjectModerationRequest) -> ProjectResponse:
    _validate_id(project_id, "Project")
    existing = projects_repo.get_project_by_id(project_id)
    if not existing:
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    updates: dict[str, Any] = {}
    if data.status is not None:
        updates["status"] = data.status
        updates["GSI1PK"] = "PROJECTS#PUBLISHED" if data.status == "published" else "PROJECTS#ARCHIVED"
        updates["GSI1SK"] = f"{existing['date_iso']}#{project_id}"
        if data.status == "archived" and existing.get("status") != "archived":
            updates["moderated_by_admin"] = True
        elif data.status == "published":
            updates["moderated_by_admin"] = False
    if data.featured is not None:
        updates["featured"] = data.featured

    if not updates:
        return to_project_response(existing)

    updated = projects_repo.update_project(project_id, updates, utc_now_iso())
    return to_project_response(updated)

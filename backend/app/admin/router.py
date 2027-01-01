"""FastAPI router for admin verification and moderation."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends

from app.admin import service
from app.admin.schemas import (
    OrganizerDecisionRequest,
    PendingOrganizerResponse,
    ProjectModerationRequest,
    UserStatusRequest,
)
from app.auth.schemas import UserResponse
from app.core.dependencies import require_admin, verify_same_origin
from app.core.rate_limit import write_rate_limiter
from app.projects.schemas import ProjectResponse

router = APIRouter(
    prefix="/api/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin)],
)


@router.get("/pending-organizers", response_model=list[PendingOrganizerResponse])
def list_pending_organizers() -> list[PendingOrganizerResponse]:
    return service.list_pending_organizers()


@router.post(
    "/organizers/{user_id}/decision",
    response_model=UserResponse,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def decide_organizer(user_id: str, payload: OrganizerDecisionRequest) -> UserResponse:
    return service.decide_organizer(user_id, payload)


@router.get("/users", response_model=list[UserResponse])
def list_users() -> list[UserResponse]:
    return service.list_users()


@router.patch(
    "/users/{user_id}/status",
    response_model=UserResponse,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def update_user_status(
    user_id: str,
    payload: UserStatusRequest,
    current_admin: dict[str, Any] = Depends(require_admin),
) -> UserResponse:
    return service.update_user_status(user_id, payload, current_admin)


@router.get("/projects", response_model=list[ProjectResponse])
def list_projects() -> list[ProjectResponse]:
    return service.list_projects()


@router.patch(
    "/projects/{project_id}/status",
    response_model=ProjectResponse,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def moderate_project(project_id: str, payload: ProjectModerationRequest) -> ProjectResponse:
    return service.moderate_project(project_id, payload)

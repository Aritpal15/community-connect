"""FastAPI router for volunteer projects."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query, Request, status
from app.core.dependencies import (
    get_current_user,
    require_verified_organizer_or_admin,
    verify_same_origin,
)
from app.core.errors import AppError
from app.core.rate_limit import write_rate_limiter
from app.projects import service
from app.projects.schemas import (
    ProjectCreateRequest,
    ProjectListResponse,
    ProjectResponse,
    ProjectUpdateRequest,
)

router = APIRouter(prefix="/api/projects", tags=["projects"])


def _optional_user(request: Request) -> dict[str, Any] | None:
    try:
        return get_current_user(request)
    except AppError:
        return None


@router.get("", response_model=ProjectListResponse)
def list_projects(
    city: str | None = Query(default=None, max_length=80),
    state: str | None = Query(default=None, max_length=80),
    cause: str | None = Query(default=None, max_length=60),
    q: str | None = Query(default=None, max_length=100),
    featured: bool | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=50),
) -> ProjectListResponse:
    return service.list_public_projects(
        city=city,
        state=state,
        cause=cause,
        q=q,
        featured=featured,
        limit=limit,
    )


@router.get("/mine", response_model=list[ProjectResponse])
def list_my_projects(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> list[ProjectResponse]:
    return service.list_my_projects(current_user)


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, request: Request) -> ProjectResponse:
    return service.get_project_detail(project_id, _optional_user(request))


@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def create_project(
    payload: ProjectCreateRequest,
    current_user: dict[str, Any] = Depends(require_verified_organizer_or_admin),
) -> ProjectResponse:
    return service.create_project(payload, current_user)


@router.patch(
    "/{project_id}",
    response_model=ProjectResponse,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def update_project(
    project_id: str,
    payload: ProjectUpdateRequest,
    current_user: dict[str, Any] = Depends(require_verified_organizer_or_admin),
) -> ProjectResponse:
    return service.update_project(project_id, payload, current_user)


@router.delete(
    "/{project_id}",
    response_model=ProjectResponse,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def archive_project(
    project_id: str,
    current_user: dict[str, Any] = Depends(require_verified_organizer_or_admin),
) -> ProjectResponse:
    return service.archive_project(project_id, current_user)

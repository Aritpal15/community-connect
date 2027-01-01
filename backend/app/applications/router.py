"""FastAPI router for volunteer applications and organizer applicant review."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, status

from app.applications import service
from app.applications.schemas import (
    ApplicationResponse,
    ApplyRequest,
    UpdateApplicationStatusRequest,
)
from app.core.dependencies import (
    get_current_user,
    require_verified_organizer_or_admin,
    verify_same_origin,
)
from app.core.rate_limit import write_rate_limiter

router = APIRouter(prefix="/api/applications", tags=["applications"])


@router.post(
    "",
    response_model=ApplicationResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def apply_to_project(
    payload: ApplyRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> ApplicationResponse:
    return service.apply_to_project(payload, current_user)


@router.get("/me", response_model=list[ApplicationResponse])
def list_my_applications(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> list[ApplicationResponse]:
    return service.list_my_applications(current_user)


@router.post(
    "/{project_id}/withdraw",
    response_model=ApplicationResponse,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def withdraw_application(
    project_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> ApplicationResponse:
    return service.withdraw_application(project_id, current_user)


@router.get(
    "/project/{project_id}",
    response_model=list[ApplicationResponse],
)
def list_project_applicants(
    project_id: str,
    current_user: dict[str, Any] = Depends(require_verified_organizer_or_admin),
) -> list[ApplicationResponse]:
    return service.list_project_applicants(project_id, current_user)


@router.patch(
    "/project/{project_id}/{user_id}",
    response_model=ApplicationResponse,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def update_applicant_status(
    project_id: str,
    user_id: str,
    payload: UpdateApplicationStatusRequest,
    current_user: dict[str, Any] = Depends(require_verified_organizer_or_admin),
) -> ApplicationResponse:
    return service.update_applicant_status(
        project_id=project_id,
        applicant_user_id=user_id,
        new_status=payload.status,
        current_user=current_user,
    )

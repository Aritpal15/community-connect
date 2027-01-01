"""Business logic for volunteer applications and organizer applicant review."""

from __future__ import annotations

import uuid
from typing import Any

from fastapi import status

from app.applications import repository
from app.applications.schemas import (
    ID_RE,
    ApplicationResponse,
    ApplyRequest,
    OrganizerDecisionStatus,
)
from app.core.errors import AppError
from app.core.security import utc_now_iso
from app.projects import repository as projects_repo

SEAT_HOLDING_STATUSES = {"applied", "accepted"}
NON_SEAT_STATUSES = {"waitlisted", "declined"}


def to_application_response(item: dict[str, Any]) -> ApplicationResponse:
    return ApplicationResponse(
        application_id=str(item["application_id"]),
        project_id=str(item["project_id"]),
        user_id=str(item["user_id"]),
        user_name=str(item["user_name"]),
        user_email=str(item["user_email"]),
        user_city=str(item.get("user_city", "")),
        project_title=str(item["project_title"]),
        project_city=str(item["project_city"]),
        project_state=str(item["project_state"]),
        project_date_iso=str(item["project_date_iso"]),
        project_time_window=str(item["project_time_window"]),
        organizer_id=str(item["organizer_id"]),
        note=str(item.get("note", "")),
        status=item["status"],
        created_at=str(item["created_at"]),
        updated_at=str(item["updated_at"]),
    )


def _validate_id(raw_id: str, label: str) -> None:
    if not ID_RE.match(raw_id):
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail=f"{label} not found.")


def apply_to_project(data: ApplyRequest, current_user: dict[str, Any]) -> ApplicationResponse:
    if data.website.strip():
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not process this request.",
        )

    project = projects_repo.get_project_by_id(data.project_id)
    if not project or project.get("status") != "published":
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found or closed.")

    user_id = str(current_user["user_id"])
    ts = utc_now_iso()
    app_id = f"app_{uuid.uuid4().hex[:16]}"

    app_item: dict[str, Any] = {
        "PK": f"USER#{user_id}",
        "SK": f"APP#{data.project_id}",
        "GSI1PK": f"PROJECT#{data.project_id}",
        "GSI1SK": f"APP#{ts}#{user_id}",
        "entity_type": "APPLICATION",
        "application_id": app_id,
        "project_id": data.project_id,
        "user_id": user_id,
        "user_name": str(current_user["full_name"]),
        "user_email": str(current_user["email"]),
        "user_city": str(current_user.get("city", "")),
        "project_title": str(project["title"]),
        "project_city": str(project["city"]),
        "project_state": str(project["state"]),
        "project_date_iso": str(project["date_iso"]),
        "project_time_window": str(project["time_window"]),
        "organizer_id": str(project["organizer_id"]),
        "note": data.note,
        "status": "applied",
        "created_at": ts,
        "updated_at": ts,
    }

    try:
        repository.apply_atomic(app_item=app_item, project_id=data.project_id, updated_at=ts)
    except repository.AlreadyAppliedError as exc:
        raise AppError(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    except repository.ProjectFullError as exc:
        raise AppError(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    except repository.ProjectUnavailableError as exc:
        raise AppError(status_code=status.HTTP_409_CONFLICT, detail=str(exc))

    return to_application_response(app_item)


def list_my_applications(current_user: dict[str, Any]) -> list[ApplicationResponse]:
    items = repository.list_applications_by_user(str(current_user["user_id"]))
    return [to_application_response(item) for item in items]


def withdraw_application(project_id: str, current_user: dict[str, Any]) -> ApplicationResponse:
    _validate_id(project_id, "Project")
    user_id = str(current_user["user_id"])
    existing = repository.get_application(user_id, project_id)
    if not existing:
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")

    old_status = str(existing["status"])
    if old_status == "withdrawn":
        raise AppError(status_code=status.HTTP_409_CONFLICT, detail="This application is already withdrawn.")
    if old_status == "declined":
        raise AppError(status_code=status.HTTP_409_CONFLICT, detail="Declined applications cannot be withdrawn.")

    ts = utc_now_iso()
    try:
        if old_status in SEAT_HOLDING_STATUSES:
            repository.withdraw_with_seat_release(
                user_id=user_id,
                project_id=project_id,
                expected_status=old_status,
                updated_at=ts,
            )
            existing["status"] = "withdrawn"
            existing["updated_at"] = ts
            return to_application_response(existing)

        updated = repository.update_status_only(
            user_id=user_id,
            project_id=project_id,
            expected_status=old_status,
            new_status="withdrawn",
            updated_at=ts,
        )
        return to_application_response(updated)
    except repository.ApplicationStateConflictError as exc:
        raise AppError(status_code=status.HTTP_409_CONFLICT, detail=str(exc))


def _assert_project_manager(project_id: str, current_user: dict[str, Any]) -> dict[str, Any]:
    _validate_id(project_id, "Project")
    project = projects_repo.get_project_by_id(project_id)
    if not project:
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    if current_user.get("role") == "admin":
        return project
    if str(project.get("organizer_id")) != str(current_user.get("user_id")):
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view applicants for your own projects.",
        )
    return project


def list_project_applicants(project_id: str, current_user: dict[str, Any]) -> list[ApplicationResponse]:
    _assert_project_manager(project_id, current_user)
    items = repository.list_applications_by_project(project_id)
    return [to_application_response(item) for item in items]


def update_applicant_status(
    *,
    project_id: str,
    applicant_user_id: str,
    new_status: OrganizerDecisionStatus,
    current_user: dict[str, Any],
) -> ApplicationResponse:
    _assert_project_manager(project_id, current_user)
    _validate_id(applicant_user_id, "Applicant")

    existing = repository.get_application(applicant_user_id, project_id)
    if not existing:
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")

    old_status = str(existing["status"])
    if old_status == "withdrawn":
        raise AppError(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot update an application that the volunteer withdrew.",
        )
    if old_status == new_status:
        return to_application_response(existing)

    ts = utc_now_iso()
    old_holds_seat = old_status in SEAT_HOLDING_STATUSES
    new_holds_seat = new_status in SEAT_HOLDING_STATUSES

    try:
        if old_holds_seat and not new_holds_seat:
            repository.update_status_with_seat_delta(
                user_id=applicant_user_id,
                project_id=project_id,
                expected_status=old_status,
                new_status=new_status,
                seat_delta=-1,
                updated_at=ts,
            )
            existing["status"] = new_status
            existing["updated_at"] = ts
            return to_application_response(existing)

        if not old_holds_seat and new_holds_seat:
            repository.update_status_with_seat_delta(
                user_id=applicant_user_id,
                project_id=project_id,
                expected_status=old_status,
                new_status=new_status,
                seat_delta=1,
                updated_at=ts,
            )
            existing["status"] = new_status
            existing["updated_at"] = ts
            return to_application_response(existing)

        updated = repository.update_status_only(
            user_id=applicant_user_id,
            project_id=project_id,
            expected_status=old_status,
            new_status=new_status,
            updated_at=ts,
        )
        return to_application_response(updated)
    except repository.ProjectFullError as exc:
        raise AppError(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    except repository.ApplicationStateConflictError as exc:
        raise AppError(status_code=status.HTTP_409_CONFLICT, detail=str(exc))

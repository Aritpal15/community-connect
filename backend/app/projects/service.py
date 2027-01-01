"""Business logic for volunteer project discovery and management."""

from __future__ import annotations

import uuid
from typing import Any

from fastapi import status

from app.core.errors import AppError
from app.core.security import utc_now_iso
from app.projects import repository
from app.projects.schemas import (
    PROJECT_ID_RE,
    ProjectCreateRequest,
    ProjectListResponse,
    ProjectResponse,
    ProjectUpdateRequest,
)


def to_project_response(item: dict[str, Any]) -> ProjectResponse:
    total_slots = int(item["total_slots"])
    filled_slots = int(item["filled_slots"])
    return ProjectResponse(
        project_id=str(item["project_id"]),
        title=str(item["title"]),
        summary=str(item["summary"]),
        description=str(item["description"]),
        city=str(item["city"]),
        state=str(item["state"]),
        venue=str(item["venue"]),
        cause=str(item["cause"]),
        skills=[str(s) for s in item.get("skills", [])],
        date_iso=str(item["date_iso"]),
        time_window=str(item["time_window"]),
        total_slots=total_slots,
        filled_slots=filled_slots,
        open_slots=max(0, total_slots - filled_slots),
        featured=bool(item.get("featured", False)),
        status=item.get("status", "published"),
        moderated_by_admin=bool(item.get("moderated_by_admin", False)),
        organizer_id=str(item["organizer_id"]),
        organizer_name=str(item.get("organizer_name", "")),
        created_at=str(item["created_at"]),
        updated_at=str(item["updated_at"]),
    )


def _validate_project_id(project_id: str) -> None:
    if not PROJECT_ID_RE.match(project_id):
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")


def list_public_projects(
    *,
    city: str | None = None,
    state: str | None = None,
    cause: str | None = None,
    q: str | None = None,
    featured: bool | None = None,
    limit: int = 50,
) -> ProjectListResponse:
    raw_items = repository.list_published_projects()
    all_projects = [to_project_response(item) for item in raw_items]

    cities = sorted({p.city for p in all_projects})
    states = sorted({p.state for p in all_projects})
    causes = sorted({p.cause for p in all_projects})

    filtered = all_projects
    if city:
        city_norm = city.strip().lower()
        filtered = [p for p in filtered if p.city.lower() == city_norm]
    if state:
        state_norm = state.strip().lower()
        filtered = [p for p in filtered if p.state.lower() == state_norm]
    if cause:
        cause_norm = cause.strip().lower()
        filtered = [p for p in filtered if p.cause.lower() == cause_norm or any(s.lower() == cause_norm for s in p.skills)]
    if featured is not None:
        filtered = [p for p in filtered if p.featured == featured]
    if q:
        needle = q.strip().lower()
        filtered = [
            p
            for p in filtered
            if needle in p.title.lower()
            or needle in p.summary.lower()
            or needle in p.city.lower()
            or needle in p.venue.lower()
            or needle in p.organizer_name.lower()
        ]

    safe_limit = max(1, min(limit, 50))
    return ProjectListResponse(
        items=filtered[:safe_limit],
        total=len(filtered),
        cities=cities,
        states=states,
        causes=causes,
    )


def get_project_detail(project_id: str, current_user: dict[str, Any] | None = None) -> ProjectResponse:
    _validate_project_id(project_id)
    item = repository.get_project_by_id(project_id)
    if not item:
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    if item.get("status") != "published":
        is_owner = current_user is not None and str(current_user.get("user_id")) == str(item.get("organizer_id"))
        is_admin = current_user is not None and current_user.get("role") == "admin"
        if not (is_owner or is_admin):
            raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    return to_project_response(item)


def list_my_projects(current_user: dict[str, Any]) -> list[ProjectResponse]:
    if current_user.get("role") not in ("organizer", "admin"):
        raise AppError(status_code=status.HTTP_403_FORBIDDEN, detail="Organizer access is required.")
    items = repository.list_projects_by_organizer(str(current_user["user_id"]))
    return [to_project_response(item) for item in items]


def create_project(data: ProjectCreateRequest, current_user: dict[str, Any]) -> ProjectResponse:
    ts = utc_now_iso()
    project_id = f"prj_{uuid.uuid4().hex[:14]}"
    organizer_id = str(current_user["user_id"])
    organizer_name = str(current_user.get("organization_name") or current_user.get("full_name"))
    # Only admins can mark arbitrary projects featured; organizers start unfeatured
    featured = bool(data.featured) if current_user.get("role") == "admin" else False

    project_item: dict[str, Any] = {
        "PK": f"PROJECT#{project_id}",
        "SK": "META",
        "GSI1PK": "PROJECTS#PUBLISHED",
        "GSI1SK": f"{data.date_iso}#{project_id}",
        "entity_type": "PROJECT",
        "project_id": project_id,
        "title": data.title,
        "summary": data.summary,
        "description": data.description,
        "city": data.city,
        "state": data.state,
        "venue": data.venue,
        "cause": data.cause,
        "skills": data.skills,
        "date_iso": data.date_iso,
        "time_window": data.time_window,
        "total_slots": data.total_slots,
        "filled_slots": 0,
        "featured": featured,
        "status": "published",
        "organizer_id": organizer_id,
        "organizer_name": organizer_name,
        "created_at": ts,
        "updated_at": ts,
    }

    organizer_link_item: dict[str, Any] = {
        "PK": f"ORGANIZER#{organizer_id}",
        "SK": f"PROJECT#{project_id}",
        "entity_type": "ORGANIZER_PROJECT",
        "project_id": project_id,
        "date_iso": data.date_iso,
        "created_at": ts,
    }

    repository.create_project_atomic(project_item, organizer_link_item)
    return to_project_response(project_item)


def _assert_project_owner_or_admin(item: dict[str, Any], current_user: dict[str, Any]) -> None:
    if current_user.get("role") == "admin":
        return
    if str(item.get("organizer_id")) != str(current_user.get("user_id")):
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only manage projects you created.",
        )


def update_project(
    project_id: str,
    data: ProjectUpdateRequest,
    current_user: dict[str, Any],
) -> ProjectResponse:
    _validate_project_id(project_id)
    existing = repository.get_project_by_id(project_id)
    if not existing:
        raise AppError(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    _assert_project_owner_or_admin(existing, current_user)

    updates = data.model_dump(exclude_none=True)
    if not updates:
        return to_project_response(existing)

    # Prevent organizers from self-republishing a project paused by an admin
    if (
        current_user.get("role") != "admin"
        and bool(existing.get("moderated_by_admin", False))
        and updates.get("status") == "published"
    ):
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This project was archived by an admin and cannot be re-published.",
        )

    new_status = updates.get("status", existing.get("status", "published"))
    new_date = updates.get("date_iso", existing.get("date_iso", ""))
    updates["GSI1PK"] = "PROJECTS#PUBLISHED" if new_status == "published" else "PROJECTS#ARCHIVED"
    updates["GSI1SK"] = f"{new_date}#{project_id}"

    try:
        updated = repository.update_project(project_id, updates, utc_now_iso())
    except repository.SlotConstraintError as exc:
        raise AppError(status_code=status.HTTP_409_CONFLICT, detail=str(exc))

    return to_project_response(updated)


def archive_project(project_id: str, current_user: dict[str, Any]) -> ProjectResponse:
    return update_project(
        project_id,
        ProjectUpdateRequest(status="archived"),
        current_user,
    )

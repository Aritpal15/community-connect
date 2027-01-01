"""Business logic for authentication and profile updates."""

from __future__ import annotations

import uuid
from typing import Any

from fastapi import status

from app.auth import repository
from app.auth.schemas import LoginRequest, SignupRequest, UpdateProfileRequest, UserResponse
from app.core.config import Settings
from app.core.errors import AppError
from app.core.security import (
    create_access_token,
    dummy_password_verify,
    hash_password,
    utc_now_iso,
    verify_password,
)


def to_user_response(item: dict[str, Any]) -> UserResponse:
    return UserResponse(
        user_id=str(item["user_id"]),
        email=str(item["email"]),
        full_name=str(item["full_name"]),
        role=item["role"],
        city=str(item["city"]),
        state=str(item["state"]),
        organization_name=str(item.get("organization_name", "")),
        organizer_status=item.get("organizer_status", "not_applicable"),
        is_active=bool(item.get("is_active", True)),
        created_at=str(item["created_at"]),
        updated_at=str(item["updated_at"]),
    )


def _check_honeypot(website: str) -> None:
    if website.strip():
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not process this request.",
        )


def signup(data: SignupRequest, settings: Settings) -> tuple[UserResponse, str]:
    _check_honeypot(data.website)

    user_id = f"usr_{uuid.uuid4().hex[:16]}"
    ts = utc_now_iso()
    is_organizer = data.role == "organizer"
    organizer_status = "pending" if is_organizer else "not_applicable"

    user_item: dict[str, Any] = {
        "PK": f"USER#{user_id}",
        "SK": "PROFILE",
        "GSI1PK": f"EMAIL#{data.email}",
        "GSI1SK": "PROFILE",
        "entity_type": "USER",
        "user_id": user_id,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "full_name": data.full_name,
        "role": data.role,
        "city": data.city,
        "state": data.state,
        "organization_name": data.organization_name if is_organizer else "",
        "organizer_status": organizer_status,
        "is_active": True,
        "created_at": ts,
        "updated_at": ts,
    }

    email_lock_item: dict[str, Any] = {
        "PK": f"EMAIL#{data.email}",
        "SK": "LOCK",
        "entity_type": "EMAIL_LOCK",
        "user_id": user_id,
        "created_at": ts,
    }

    modqueue_item: dict[str, Any] | None = None
    if is_organizer:
        modqueue_item = {
            "PK": "MODQUEUE#ORGANIZER",
            "SK": f"{ts}#{user_id}",
            "entity_type": "MODQUEUE_ORGANIZER",
            "user_id": user_id,
            "email": data.email,
            "full_name": data.full_name,
            "organization_name": data.organization_name,
            "city": data.city,
            "state": data.state,
            "organizer_status": "pending",
            "created_at": ts,
        }

    try:
        repository.create_user_atomic(
            user_item=user_item,
            email_lock_item=email_lock_item,
            modqueue_item=modqueue_item,
        )
    except repository.EmailAlreadyExistsError:
        raise AppError(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    token, _jti, _exp = create_access_token(user_id=user_id, role=data.role, settings=settings)
    return to_user_response(user_item), token


def login(data: LoginRequest, settings: Settings) -> tuple[UserResponse, str]:
    _check_honeypot(data.website)

    user = repository.find_user_by_email(data.email)
    if not user:
        dummy_password_verify(data.password)
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    if not verify_password(data.password, str(user.get("password_hash", ""))):
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    if not user.get("is_active", False):
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been disabled.",
        )

    token, _jti, _exp = create_access_token(
        user_id=str(user["user_id"]),
        role=str(user["role"]),
        settings=settings,
    )
    return to_user_response(user), token


def logout(current_user: dict[str, Any] | None) -> None:
    if current_user and current_user.get("_jti") and current_user.get("_exp"):
        repository.revoke_token_jti(str(current_user["_jti"]), int(current_user["_exp"]))


def update_me(current_user: dict[str, Any], data: UpdateProfileRequest) -> UserResponse:
    allowed_updates = data.model_dump(exclude_none=True)
    if not allowed_updates:
        return to_user_response(current_user)

    if current_user.get("role") == "organizer" and "organization_name" in allowed_updates:
        if len(allowed_updates["organization_name"].strip()) < 2:
            raise AppError(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Organization name cannot be blank for organizer accounts.",
            )
    elif current_user.get("role") == "volunteer" and "organization_name" in allowed_updates:
        allowed_updates["organization_name"] = ""

    updated = repository.update_user_profile(
        str(current_user["user_id"]),
        allowed_updates,
        utc_now_iso(),
    )
    return to_user_response(updated)

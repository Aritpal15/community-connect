"""Shared FastAPI dependencies for auth session, CSRF origin checks, and RBAC."""

from __future__ import annotations

from typing import Any

from urllib.parse import urlsplit

import jwt
from fastapi import Depends, Request, status

from app.core.config import get_settings
from app.core.database import get_table
from app.core.errors import AppError
from app.core.security import decode_access_token


def verify_same_origin(request: Request) -> None:
    """Reject cross-origin state-changing browser requests using Origin, Referer, and Sec-Fetch-Site."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return

    sec_fetch_site = (request.headers.get("sec-fetch-site") or "").lower()
    if sec_fetch_site == "cross-site":
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cross-site request blocked.",
        )

    settings = get_settings()
    allowed = settings.cors_origins_list
    origin = request.headers.get("origin")
    if origin:
        if origin.rstrip("/") not in allowed:
            raise AppError(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Request origin is not allowed.",
            )
        return

    referer = request.headers.get("referer")
    if referer:
        parsed = urlsplit(referer)
        ref_origin = f"{parsed.scheme}://{parsed.netloc}".rstrip("/")
        if not parsed.scheme or not parsed.netloc or ref_origin not in allowed:
            raise AppError(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Request origin is not allowed.",
            )
        return

    if settings.app_env == "production" or settings.cookie_samesite == "none":
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Request origin header is required.",
        )


def _is_token_revoked(jti: str) -> bool:
    table = get_table()
    res = table.get_item(
        Key={"PK": f"REVOKED#{jti}", "SK": "TOKEN"},
        ConsistentRead=True,
    )
    return "Item" in res


def _load_user_profile(user_id: str) -> dict[str, Any] | None:
    table = get_table()
    res = table.get_item(
        Key={"PK": f"USER#{user_id}", "SK": "PROFILE"},
        ConsistentRead=True,
    )
    return res.get("Item")


def get_current_user(request: Request) -> dict[str, Any]:
    settings = get_settings()
    token = request.cookies.get(settings.cookie_name)
    if not token:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please sign in to continue.",
        )
    try:
        payload = decode_access_token(token, settings)
    except jwt.ExpiredSignatureError:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session has expired. Please sign in again.",
        )
    except jwt.InvalidTokenError:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid session. Please sign in again.",
        )

    jti = str(payload["jti"])
    if _is_token_revoked(jti):
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session has ended. Please sign in again.",
        )

    user = _load_user_profile(str(payload["sub"]))
    if not user or not user.get("is_active", False):
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is unavailable. Please sign in again.",
        )

    user["_jti"] = jti
    user["_exp"] = int(payload["exp"])
    return user


def require_verified_organizer_or_admin(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    role = current_user.get("role")
    if role == "admin":
        return current_user
    if role == "organizer" and current_user.get("organizer_status") == "verified":
        return current_user
    if role == "organizer":
        if current_user.get("organizer_status") == "rejected":
            raise AppError(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your organizer verification request was declined.",
            )
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your organizer account is pending admin verification.",
        )
    raise AppError(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Organizer access is required for this action.",
    )


def require_admin(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    if current_user.get("role") != "admin":
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access is required.",
        )
    return current_user

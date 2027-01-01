"""FastAPI router for authentication and current user profile."""

from __future__ import annotations

from typing import Any

import jwt
from fastapi import APIRouter, Depends, Request, Response, status

from app.auth import service
from app.auth.schemas import LoginRequest, MessageResponse, SignupRequest, UpdateProfileRequest, UserResponse
from app.core.config import get_settings
from app.core.dependencies import get_current_user, verify_same_origin
from app.core.rate_limit import auth_rate_limiter, check_email_rate_limit, write_rate_limiter
from app.core.security import clear_session_cookie, decode_access_token, set_session_cookie

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post(
    "/signup",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_same_origin), Depends(auth_rate_limiter)],
)
def signup(payload: SignupRequest, response: Response) -> UserResponse:
    settings = get_settings()
    user, token = service.signup(payload, settings)
    set_session_cookie(response, token, settings)
    return user


@router.post(
    "/login",
    response_model=UserResponse,
    dependencies=[Depends(verify_same_origin), Depends(auth_rate_limiter)],
)
def login(payload: LoginRequest, response: Response) -> UserResponse:
    check_email_rate_limit(payload.email)
    settings = get_settings()
    user, token = service.login(payload, settings)
    set_session_cookie(response, token, settings)
    return user


@router.post(
    "/logout",
    response_model=MessageResponse,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def logout(request: Request, response: Response) -> MessageResponse:
    settings = get_settings()
    token = request.cookies.get(settings.cookie_name)
    if token:
        try:
            decoded = decode_access_token(token, settings)
            service.logout({"_jti": decoded["jti"], "_exp": decoded["exp"]})
        except jwt.InvalidTokenError:
            # Clear cookie even if token is already expired or malformed
            pass
    clear_session_cookie(response, settings)
    return MessageResponse(message="Signed out.")


@router.get("/me", response_model=UserResponse)
def get_me(current_user: dict[str, Any] = Depends(get_current_user)) -> UserResponse:
    return service.to_user_response(current_user)


@router.patch(
    "/me",
    response_model=UserResponse,
    dependencies=[Depends(verify_same_origin), Depends(write_rate_limiter)],
)
def update_me(
    payload: UpdateProfileRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> UserResponse:
    return service.update_me(current_user, payload)

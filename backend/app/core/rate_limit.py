"""DynamoDB-backed fixed-window rate limiter with automatic TTL cleanup."""

from __future__ import annotations

import logging
import time

from botocore.exceptions import ClientError
from fastapi import Request, status

from app.core.config import get_settings
from app.core.database import get_table
from app.core.errors import AppError
from app.core.security import hash_client_identifier

logger = logging.getLogger("community_connect.rate_limit")


def _extract_client_key(request: Request) -> str:
    # Prefer AWS Lambda Function URL sourceIp when served via Mangum.
    aws_event = request.scope.get("aws.event")
    if isinstance(aws_event, dict):
        source_ip = (
            aws_event.get("requestContext", {}).get("http", {}).get("sourceIp")
        )
        if source_ip:
            return hash_client_identifier(str(source_ip))
    host = request.client.host if request.client and request.client.host else "unknown"
    return hash_client_identifier(host)


def _increment_and_check(*, scope: str, identifier: str, max_requests: int, window_seconds: int) -> None:
    now = int(time.time())
    bucket = now // window_seconds
    retry_after = max(1, (bucket + 1) * window_seconds - now)
    ttl_epoch = (bucket + 2) * window_seconds
    settings = get_settings()

    pk = f"RATELIMIT#{scope}#{identifier}"
    sk = f"WIN#{bucket}"

    try:
        table = get_table()
        res = table.update_item(
            Key={"PK": pk, "SK": sk},
            UpdateExpression="SET #ttl = if_not_exists(#ttl, :ttl) ADD #cnt :one",
            ExpressionAttributeNames={"#cnt": "count", "#ttl": "ttl"},
            ExpressionAttributeValues={":one": 1, ":ttl": ttl_epoch},
            ReturnValues="UPDATED_NEW",
        )
        current = int(res["Attributes"]["count"])
    except ClientError as exc:
        code = exc.response["Error"]["Code"]
        logger.error("Rate limit store error (%s)", code)
        if settings.app_env == "production":
            raise AppError(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Service is temporarily unavailable. Please try again shortly.",
            )
        return

    if current > max_requests:
        raise AppError(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please wait a moment and try again.",
            headers={"Retry-After": str(retry_after)},
        )


def check_rate_limit(request: Request, *, scope: str, max_requests: int, window_seconds: int) -> None:
    _increment_and_check(
        scope=scope,
        identifier=_extract_client_key(request),
        max_requests=max_requests,
        window_seconds=window_seconds,
    )


def check_email_rate_limit(email: str) -> None:
    """Secondary per-account throttle on login to reduce distributed credential spraying."""
    settings = get_settings()
    _increment_and_check(
        scope="login_acct",
        identifier=hash_client_identifier(email.strip().lower()),
        max_requests=settings.rate_limit_auth_max,
        window_seconds=settings.rate_limit_window_seconds,
    )


def auth_rate_limiter(request: Request) -> None:
    settings = get_settings()
    check_rate_limit(
        request,
        scope="auth",
        max_requests=settings.rate_limit_auth_max,
        window_seconds=settings.rate_limit_window_seconds,
    )


def write_rate_limiter(request: Request) -> None:
    settings = get_settings()
    check_rate_limit(
        request,
        scope="write",
        max_requests=settings.rate_limit_write_max,
        window_seconds=settings.rate_limit_window_seconds,
    )

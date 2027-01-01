"""DynamoDB resource and client helpers (local Docker or managed AWS)."""

from __future__ import annotations

from functools import lru_cache
from typing import Any

import boto3

from app.core.config import get_settings


def _connection_kwargs() -> dict[str, Any]:
    settings = get_settings()
    kwargs: dict[str, Any] = {"region_name": settings.aws_region}
    if settings.dynamodb_endpoint_url:
        kwargs["endpoint_url"] = settings.dynamodb_endpoint_url
        kwargs["aws_access_key_id"] = settings.aws_access_key_id or "local"
        kwargs["aws_secret_access_key"] = settings.aws_secret_access_key or "local"
    return kwargs


@lru_cache(maxsize=1)
def get_dynamodb_resource() -> Any:
    return boto3.resource("dynamodb", **_connection_kwargs())


@lru_cache(maxsize=1)
def get_dynamodb_client() -> Any:
    # Dedicated low-level client so TypeSerializer maps are never double-transformed
    # by boto3.resource's internal TransformationInjector.
    return boto3.client("dynamodb", **_connection_kwargs())


def get_table() -> Any:
    settings = get_settings()
    return get_dynamodb_resource().Table(settings.dynamodb_table_name)

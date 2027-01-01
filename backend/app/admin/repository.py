"""DynamoDB repository for admin verification queue and moderation ledgers."""

from __future__ import annotations

from typing import Any

from boto3.dynamodb.conditions import Attr, Key
from boto3.dynamodb.types import TypeSerializer
from botocore.exceptions import ClientError

from app.core.database import get_dynamodb_client, get_table

_SERIALIZER = TypeSerializer()

# Strict projection for admin user scans: password_hash is never fetched or returned.
_USER_PROJECTION = (
    "user_id, email, full_name, #role, city, #state, organization_name, "
    "organizer_status, is_active, created_at, updated_at"
)


def list_pending_organizers() -> list[dict[str, Any]]:
    table = get_table()
    items: list[dict[str, Any]] = []
    kwargs: dict[str, Any] = {
        "KeyConditionExpression": Key("PK").eq("MODQUEUE#ORGANIZER"),
        "ScanIndexForward": True,
    }
    while True:
        res = table.query(**kwargs)
        items.extend(res.get("Items", []))
        last_key = res.get("LastEvaluatedKey")
        if not last_key:
            break
        kwargs["ExclusiveStartKey"] = last_key
    return items


def decide_organizer_atomic(
    *,
    user_id: str,
    decision: str,
    updated_at: str,
    queue_sk: str | None,
) -> dict[str, Any]:
    table = get_table()
    client = get_dynamodb_client()

    transact_items: list[dict[str, Any]] = [
        {
            "Update": {
                "TableName": table.name,
                "Key": {
                    "PK": _SERIALIZER.serialize(f"USER#{user_id}"),
                    "SK": _SERIALIZER.serialize("PROFILE"),
                },
                "UpdateExpression": "SET organizer_status = :decision, updated_at = :ts",
                "ConditionExpression": "attribute_exists(PK) AND #role = :organizer",
                "ExpressionAttributeNames": {"#role": "role"},
                "ExpressionAttributeValues": {
                    ":decision": _SERIALIZER.serialize(decision),
                    ":organizer": _SERIALIZER.serialize("organizer"),
                    ":ts": _SERIALIZER.serialize(updated_at),
                },
            }
        }
    ]
    if queue_sk:
        transact_items.append(
            {
                "Delete": {
                    "TableName": table.name,
                    "Key": {
                        "PK": _SERIALIZER.serialize("MODQUEUE#ORGANIZER"),
                        "SK": _SERIALIZER.serialize(queue_sk),
                    },
                }
            }
        )

    try:
        client.transact_write_items(TransactItems=transact_items)
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "TransactionCanceledException":
            raise ValueError("User is not a valid organizer account.") from exc
        raise

    res = table.get_item(
        Key={"PK": f"USER#{user_id}", "SK": "PROFILE"},
        ConsistentRead=True,
    )
    return res["Item"]


def list_all_users(limit: int = 200) -> list[dict[str, Any]]:
    table = get_table()
    items: list[dict[str, Any]] = []
    kwargs: dict[str, Any] = {
        "FilterExpression": Attr("entity_type").eq("USER"),
        "ProjectionExpression": _USER_PROJECTION,
        "ExpressionAttributeNames": {"#role": "role", "#state": "state"},
    }
    while len(items) < limit:
        res = table.scan(**kwargs)
        items.extend(res.get("Items", []))
        last_key = res.get("LastEvaluatedKey")
        if not last_key:
            break
        kwargs["ExclusiveStartKey"] = last_key
    items.sort(key=lambda u: str(u.get("created_at", "")), reverse=True)
    return items[:limit]


def list_all_projects(limit: int = 200) -> list[dict[str, Any]]:
    table = get_table()
    items: list[dict[str, Any]] = []
    kwargs: dict[str, Any] = {
        "FilterExpression": Attr("entity_type").eq("PROJECT"),
    }
    while len(items) < limit:
        res = table.scan(**kwargs)
        items.extend(res.get("Items", []))
        last_key = res.get("LastEvaluatedKey")
        if not last_key:
            break
        kwargs["ExclusiveStartKey"] = last_key
    items.sort(key=lambda p: str(p.get("date_iso", "")))
    return items[:limit]


def set_user_active_status(user_id: str, is_active: bool, updated_at: str) -> dict[str, Any]:
    table = get_table()
    res = table.update_item(
        Key={"PK": f"USER#{user_id}", "SK": "PROFILE"},
        UpdateExpression="SET is_active = :active, updated_at = :ts",
        ConditionExpression="attribute_exists(PK)",
        ExpressionAttributeValues={":active": is_active, ":ts": updated_at},
        ReturnValues="ALL_NEW",
    )
    return res["Attributes"]

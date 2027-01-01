"""DynamoDB repository for atomic volunteer applications and seat accounting."""

from __future__ import annotations

from typing import Any

from boto3.dynamodb.conditions import Key
from boto3.dynamodb.types import TypeSerializer
from botocore.exceptions import ClientError

from app.core.database import get_dynamodb_client, get_table

_SERIALIZER = TypeSerializer()


def _serialize_item(item: dict[str, Any]) -> dict[str, Any]:
    return {k: _SERIALIZER.serialize(v) for k, v in item.items()}


class AlreadyAppliedError(Exception):
    pass


class ProjectFullError(Exception):
    pass


class ProjectUnavailableError(Exception):
    pass


class ApplicationStateConflictError(Exception):
    pass


def get_application(user_id: str, project_id: str) -> dict[str, Any] | None:
    table = get_table()
    res = table.get_item(
        Key={"PK": f"USER#{user_id}", "SK": f"APP#{project_id}"},
        ConsistentRead=True,
    )
    return res.get("Item")


def list_applications_by_user(user_id: str) -> list[dict[str, Any]]:
    table = get_table()
    items: list[dict[str, Any]] = []
    kwargs: dict[str, Any] = {
        "KeyConditionExpression": Key("PK").eq(f"USER#{user_id}")
        & Key("SK").begins_with("APP#"),
    }
    while True:
        res = table.query(**kwargs)
        items.extend(res.get("Items", []))
        last_key = res.get("LastEvaluatedKey")
        if not last_key:
            break
        kwargs["ExclusiveStartKey"] = last_key
    items.sort(key=lambda item: str(item.get("updated_at", "")), reverse=True)
    return items


def list_applications_by_project(project_id: str) -> list[dict[str, Any]]:
    table = get_table()
    items: list[dict[str, Any]] = []
    kwargs: dict[str, Any] = {
        "IndexName": "GSI1",
        "KeyConditionExpression": Key("GSI1PK").eq(f"PROJECT#{project_id}")
        & Key("GSI1SK").begins_with("APP#"),
        "ScanIndexForward": False,
    }
    while True:
        res = table.query(**kwargs)
        items.extend(res.get("Items", []))
        last_key = res.get("LastEvaluatedKey")
        if not last_key:
            break
        kwargs["ExclusiveStartKey"] = last_key
    return items


def apply_atomic(
    *,
    app_item: dict[str, Any],
    project_id: str,
    updated_at: str,
) -> None:
    """Atomically write the application and reserve one slot on the project."""
    table = get_table()
    client = get_dynamodb_client()

    try:
        client.transact_write_items(
            TransactItems=[
                {
                    "Put": {
                        "TableName": table.name,
                        "Item": _serialize_item(app_item),
                        "ConditionExpression": "attribute_not_exists(PK) OR #status = :withdrawn",
                        "ExpressionAttributeNames": {"#status": "status"},
                        "ExpressionAttributeValues": {":withdrawn": _SERIALIZER.serialize("withdrawn")},
                    }
                },
                {
                    "Update": {
                        "TableName": table.name,
                        "Key": {
                            "PK": _SERIALIZER.serialize(f"PROJECT#{project_id}"),
                            "SK": _SERIALIZER.serialize("META"),
                        },
                        "UpdateExpression": "SET filled_slots = filled_slots + :one, updated_at = :ts",
                        "ConditionExpression": (
                            "attribute_exists(PK) AND #status = :published AND filled_slots < total_slots"
                        ),
                        "ExpressionAttributeNames": {"#status": "status"},
                        "ExpressionAttributeValues": {
                            ":one": _SERIALIZER.serialize(1),
                            ":ts": _SERIALIZER.serialize(updated_at),
                            ":published": _SERIALIZER.serialize("published"),
                        },
                    }
                },
            ]
        )
    except ClientError as exc:
        if exc.response["Error"]["Code"] != "TransactionCanceledException":
            raise
        reasons = exc.response.get("CancellationReasons", [])
        if len(reasons) >= 1 and reasons[0].get("Code") == "ConditionalCheckFailed":
            raise AlreadyAppliedError("You have already applied to this project.") from exc
        if len(reasons) >= 2 and reasons[1].get("Code") == "ConditionalCheckFailed":
            raise ProjectFullError("This project has no open slots left or is closed.") from exc
        raise ProjectUnavailableError("Could not complete application right now.") from exc


def withdraw_with_seat_release(
    *,
    user_id: str,
    project_id: str,
    expected_status: str,
    updated_at: str,
) -> None:
    """Atomically withdraw a seat-holding application and release one slot."""
    table = get_table()
    client = get_dynamodb_client()
    try:
        client.transact_write_items(
            TransactItems=[
                {
                    "Update": {
                        "TableName": table.name,
                        "Key": {
                            "PK": _SERIALIZER.serialize(f"USER#{user_id}"),
                            "SK": _SERIALIZER.serialize(f"APP#{project_id}"),
                        },
                        "UpdateExpression": "SET #status = :withdrawn, updated_at = :ts",
                        "ConditionExpression": "attribute_exists(PK) AND #status = :expected",
                        "ExpressionAttributeNames": {"#status": "status"},
                        "ExpressionAttributeValues": {
                            ":withdrawn": _SERIALIZER.serialize("withdrawn"),
                            ":expected": _SERIALIZER.serialize(expected_status),
                            ":ts": _SERIALIZER.serialize(updated_at),
                        },
                    }
                },
                {
                    "Update": {
                        "TableName": table.name,
                        "Key": {
                            "PK": _SERIALIZER.serialize(f"PROJECT#{project_id}"),
                            "SK": _SERIALIZER.serialize("META"),
                        },
                        "UpdateExpression": "SET filled_slots = filled_slots - :one, updated_at = :ts",
                        "ConditionExpression": "attribute_exists(PK) AND filled_slots > :zero",
                        "ExpressionAttributeValues": {
                            ":one": _SERIALIZER.serialize(1),
                            ":zero": _SERIALIZER.serialize(0),
                            ":ts": _SERIALIZER.serialize(updated_at),
                        },
                    }
                },
            ]
        )
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "TransactionCanceledException":
            raise ApplicationStateConflictError(
                "This application status changed before it could be withdrawn."
            ) from exc
        raise


def update_status_only(
    *,
    user_id: str,
    project_id: str,
    expected_status: str,
    new_status: str,
    updated_at: str,
) -> dict[str, Any]:
    table = get_table()
    try:
        res = table.update_item(
            Key={"PK": f"USER#{user_id}", "SK": f"APP#{project_id}"},
            UpdateExpression="SET #status = :new_status, updated_at = :ts",
            ConditionExpression="attribute_exists(PK) AND #status = :expected",
            ExpressionAttributeNames={"#status": "status"},
            ExpressionAttributeValues={
                ":new_status": new_status,
                ":expected": expected_status,
                ":ts": updated_at,
            },
            ReturnValues="ALL_NEW",
        )
        return res["Attributes"]
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            raise ApplicationStateConflictError(
                "Application status changed concurrently. Please refresh."
            ) from exc
        raise


def update_status_with_seat_delta(
    *,
    user_id: str,
    project_id: str,
    expected_status: str,
    new_status: str,
    seat_delta: int,
    updated_at: str,
) -> None:
    """Atomically transition application status and adjust project filled_slots by +1 or -1."""
    table = get_table()
    client = get_dynamodb_client()

    if seat_delta == 1:
        project_update_expr = "SET filled_slots = filled_slots + :one, updated_at = :ts"
        project_cond_expr = "attribute_exists(PK) AND #status = :published AND filled_slots < total_slots"
        project_names = {"#status": "status"}
        project_values = {
            ":one": _SERIALIZER.serialize(1),
            ":published": _SERIALIZER.serialize("published"),
            ":ts": _SERIALIZER.serialize(updated_at),
        }
    else:
        project_update_expr = "SET filled_slots = filled_slots - :one, updated_at = :ts"
        project_cond_expr = "attribute_exists(PK) AND filled_slots > :zero"
        project_names = None
        project_values = {
            ":one": _SERIALIZER.serialize(1),
            ":zero": _SERIALIZER.serialize(0),
            ":ts": _SERIALIZER.serialize(updated_at),
        }

    project_action: dict[str, Any] = {
        "TableName": table.name,
        "Key": {
            "PK": _SERIALIZER.serialize(f"PROJECT#{project_id}"),
            "SK": _SERIALIZER.serialize("META"),
        },
        "UpdateExpression": project_update_expr,
        "ConditionExpression": project_cond_expr,
        "ExpressionAttributeValues": project_values,
    }
    if project_names:
        project_action["ExpressionAttributeNames"] = project_names

    try:
        client.transact_write_items(
            TransactItems=[
                {
                    "Update": {
                        "TableName": table.name,
                        "Key": {
                            "PK": _SERIALIZER.serialize(f"USER#{user_id}"),
                            "SK": _SERIALIZER.serialize(f"APP#{project_id}"),
                        },
                        "UpdateExpression": "SET #status = :new_status, updated_at = :ts",
                        "ConditionExpression": "attribute_exists(PK) AND #status = :expected",
                        "ExpressionAttributeNames": {"#status": "status"},
                        "ExpressionAttributeValues": {
                            ":new_status": _SERIALIZER.serialize(new_status),
                            ":expected": _SERIALIZER.serialize(expected_status),
                            ":ts": _SERIALIZER.serialize(updated_at),
                        },
                    }
                },
                {"Update": project_action},
            ]
        )
    except ClientError as exc:
        if exc.response["Error"]["Code"] != "TransactionCanceledException":
            raise
        reasons = exc.response.get("CancellationReasons", [])
        if seat_delta == 1 and len(reasons) >= 2 and reasons[1].get("Code") == "ConditionalCheckFailed":
            raise ProjectFullError("Cannot accept applicant because all slots are full.") from exc
        raise ApplicationStateConflictError(
            "Application status changed concurrently. Please refresh."
        ) from exc

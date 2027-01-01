"""DynamoDB repository for volunteer projects."""

from __future__ import annotations

from typing import Any

from boto3.dynamodb.conditions import Key
from boto3.dynamodb.types import TypeSerializer
from botocore.exceptions import ClientError

from app.core.database import get_dynamodb_client, get_dynamodb_resource, get_table

_SERIALIZER = TypeSerializer()


def _serialize_item(item: dict[str, Any]) -> dict[str, Any]:
    return {k: _SERIALIZER.serialize(v) for k, v in item.items()}


class SlotConstraintError(Exception):
    pass


def list_published_projects() -> list[dict[str, Any]]:
    table = get_table()
    items: list[dict[str, Any]] = []
    kwargs: dict[str, Any] = {
        "IndexName": "GSI1",
        "KeyConditionExpression": Key("GSI1PK").eq("PROJECTS#PUBLISHED"),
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


def get_project_by_id(project_id: str) -> dict[str, Any] | None:
    table = get_table()
    res = table.get_item(
        Key={"PK": f"PROJECT#{project_id}", "SK": "META"},
        ConsistentRead=True,
    )
    return res.get("Item")


def list_projects_by_organizer(organizer_id: str) -> list[dict[str, Any]]:
    table = get_table()
    links: list[dict[str, Any]] = []
    kwargs: dict[str, Any] = {
        "KeyConditionExpression": Key("PK").eq(f"ORGANIZER#{organizer_id}")
        & Key("SK").begins_with("PROJECT#"),
    }
    while True:
        res = table.query(**kwargs)
        links.extend(res.get("Items", []))
        last_key = res.get("LastEvaluatedKey")
        if not last_key:
            break
        kwargs["ExclusiveStartKey"] = last_key

    if not links:
        return []

    project_ids = [str(link["project_id"]) for link in links]
    dynamodb = get_dynamodb_resource()
    results: list[dict[str, Any]] = []

    # BatchGetItem supports up to 100 keys per call
    for start in range(0, len(project_ids), 100):
        chunk = project_ids[start : start + 100]
        keys = [{"PK": f"PROJECT#{pid}", "SK": "META"} for pid in chunk]
        res = dynamodb.batch_get_item(
            RequestItems={table.name: {"Keys": keys, "ConsistentRead": True}}
        )
        results.extend(res.get("Responses", {}).get(table.name, []))

    results.sort(key=lambda item: (str(item.get("date_iso", "")), str(item.get("project_id", ""))))
    return results


def create_project_atomic(project_item: dict[str, Any], organizer_link_item: dict[str, Any]) -> None:
    table = get_table()
    client = get_dynamodb_client()
    client.transact_write_items(
        TransactItems=[
            {
                "Put": {
                    "TableName": table.name,
                    "Item": _serialize_item(project_item),
                    "ConditionExpression": "attribute_not_exists(PK)",
                }
            },
            {
                "Put": {
                    "TableName": table.name,
                    "Item": _serialize_item(organizer_link_item),
                    "ConditionExpression": "attribute_not_exists(PK)",
                }
            },
        ]
    )


def update_project(project_id: str, updates: dict[str, Any], updated_at: str) -> dict[str, Any]:
    table = get_table()
    names: dict[str, str] = {"#updated_at": "updated_at"}
    values: dict[str, Any] = {":updated_at": updated_at}
    set_parts = ["#updated_at = :updated_at"]

    condition_parts = ["attribute_exists(PK)"]
    for field, val in updates.items():
        placeholder = f"#{field}"
        val_key = f":{field}"
        names[placeholder] = field
        values[val_key] = val
        set_parts.append(f"{placeholder} = {val_key}")

    if "total_slots" in updates:
        names["#filled_slots"] = "filled_slots"
        condition_parts.append("#filled_slots <= :total_slots")

    try:
        res = table.update_item(
            Key={"PK": f"PROJECT#{project_id}", "SK": "META"},
            UpdateExpression="SET " + ", ".join(set_parts),
            ConditionExpression=" AND ".join(condition_parts),
            ExpressionAttributeNames=names,
            ExpressionAttributeValues=values,
            ReturnValues="ALL_NEW",
        )
        return res["Attributes"]
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            raise SlotConstraintError(
                "Total slots cannot be lower than the number of filled seats."
            ) from exc
        raise

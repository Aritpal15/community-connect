"""DynamoDB repository for users, email uniqueness locks, and revoked tokens."""

from __future__ import annotations

from typing import Any

from boto3.dynamodb.conditions import Key
from boto3.dynamodb.types import TypeSerializer
from botocore.exceptions import ClientError

from app.core.database import get_dynamodb_client, get_table

_SERIALIZER = TypeSerializer()


def _serialize_item(item: dict[str, Any]) -> dict[str, Any]:
    return {k: _SERIALIZER.serialize(v) for k, v in item.items()}


class EmailAlreadyExistsError(Exception):
    pass


def find_user_by_email(email: str) -> dict[str, Any] | None:
    table = get_table()
    res = table.query(
        IndexName="GSI1",
        KeyConditionExpression=Key("GSI1PK").eq(f"EMAIL#{email.lower()}")
        & Key("GSI1SK").eq("PROFILE"),
        Limit=1,
    )
    items = res.get("Items", [])
    return items[0] if items else None


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    table = get_table()
    res = table.get_item(
        Key={"PK": f"USER#{user_id}", "SK": "PROFILE"},
        ConsistentRead=True,
    )
    return res.get("Item")


def create_user_atomic(
    *,
    user_item: dict[str, Any],
    email_lock_item: dict[str, Any],
    modqueue_item: dict[str, Any] | None = None,
) -> None:
    table = get_table()
    client = get_dynamodb_client()
    transact_items: list[dict[str, Any]] = [
        {
            "Put": {
                "TableName": table.name,
                "Item": _serialize_item(email_lock_item),
                "ConditionExpression": "attribute_not_exists(PK)",
            }
        },
        {
            "Put": {
                "TableName": table.name,
                "Item": _serialize_item(user_item),
                "ConditionExpression": "attribute_not_exists(PK)",
            }
        },
    ]

    if modqueue_item is not None:
        transact_items.append(
            {
                "Put": {
                    "TableName": table.name,
                    "Item": _serialize_item(modqueue_item),
                    "ConditionExpression": "attribute_not_exists(PK)",
                }
            }
        )

    try:
        client.transact_write_items(TransactItems=transact_items)
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "TransactionCanceledException":
            reasons = exc.response.get("CancellationReasons", [])
            if len(reasons) >= 1 and reasons[0].get("Code") == "ConditionalCheckFailed":
                raise EmailAlreadyExistsError("Email is already registered.") from exc
        raise


def update_user_profile(user_id: str, updates: dict[str, Any], updated_at: str) -> dict[str, Any]:
    table = get_table()
    names: dict[str, str] = {"#updated_at": "updated_at"}
    values: dict[str, Any] = {":updated_at": updated_at}
    set_parts = ["#updated_at = :updated_at"]

    for field, val in updates.items():
        placeholder = f"#{field}"
        val_key = f":{field}"
        names[placeholder] = field
        values[val_key] = val
        set_parts.append(f"{placeholder} = {val_key}")

    res = table.update_item(
        Key={"PK": f"USER#{user_id}", "SK": "PROFILE"},
        UpdateExpression="SET " + ", ".join(set_parts),
        ConditionExpression="attribute_exists(PK)",
        ExpressionAttributeNames=names,
        ExpressionAttributeValues=values,
        ReturnValues="ALL_NEW",
    )
    return res["Attributes"]


def revoke_token_jti(jti: str, exp_epoch: int) -> None:
    table = get_table()
    table.put_item(
        Item={
            "PK": f"REVOKED#{jti}",
            "SK": "TOKEN",
            "entity_type": "REVOKED_TOKEN",
            "ttl": int(exp_epoch),
        }
    )

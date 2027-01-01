"""Bootstrap DynamoDB single-table schema and seed multi-city data.

Usage (Windows PowerShell from repo root):
    backend\\.venv\\Scripts\\python.exe backend\\scripts\\seed_db.py
"""

from __future__ import annotations

import os
import secrets
import sys
from datetime import datetime, timezone
from pathlib import Path

import bcrypt
import boto3
from botocore.exceptions import ClientError
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

TABLE_NAME = os.getenv("DYNAMODB_TABLE_NAME", "community-connect")
REGION = os.getenv("AWS_REGION", "ap-south-1")
ENDPOINT_URL = os.getenv("DYNAMODB_ENDPOINT_URL") or None


def get_dynamodb_resource():
    kwargs: dict = {"region_name": REGION}
    if ENDPOINT_URL:
        kwargs["endpoint_url"] = ENDPOINT_URL
        kwargs["aws_access_key_id"] = os.getenv("AWS_ACCESS_KEY_ID", "local")
        kwargs["aws_secret_access_key"] = os.getenv("AWS_SECRET_ACCESS_KEY", "local")
    return boto3.resource("dynamodb", **kwargs)


def hash_password(plain: str) -> str:
    encoded = plain.encode("utf-8")
    if len(encoded) > 72:
        raise ValueError("Seed password must be 72 UTF-8 bytes or fewer.")
    return bcrypt.hashpw(encoded, bcrypt.gensalt(rounds=12)).decode("utf-8")


def ensure_table(dynamodb) -> object:
    client = dynamodb.meta.client
    try:
        client.describe_table(TableName=TABLE_NAME)
        print(f"[ok] Table '{TABLE_NAME}' already exists.")
    except ClientError as exc:
        if exc.response["Error"]["Code"] != "ResourceNotFoundException":
            raise
        print(f"[..] Creating table '{TABLE_NAME}' with GSI1...")
        client.create_table(
            TableName=TABLE_NAME,
            AttributeDefinitions=[
                {"AttributeName": "PK", "AttributeType": "S"},
                {"AttributeName": "SK", "AttributeType": "S"},
                {"AttributeName": "GSI1PK", "AttributeType": "S"},
                {"AttributeName": "GSI1SK", "AttributeType": "S"},
            ],
            KeySchema=[
                {"AttributeName": "PK", "KeyType": "HASH"},
                {"AttributeName": "SK", "KeyType": "RANGE"},
            ],
            GlobalSecondaryIndexes=[
                {
                    "IndexName": "GSI1",
                    "KeySchema": [
                        {"AttributeName": "GSI1PK", "KeyType": "HASH"},
                        {"AttributeName": "GSI1SK", "KeyType": "RANGE"},
                    ],
                    "Projection": {"ProjectionType": "ALL"},
                }
            ],
            BillingMode="PAY_PER_REQUEST",
        )
        waiter = client.get_waiter("table_exists")
        waiter.wait(TableName=TABLE_NAME)
        print(f"[ok] Table '{TABLE_NAME}' is active.")

    # Enable TTL on `ttl` attribute (idempotent check)
    try:
        ttl_desc = client.describe_time_to_live(TableName=TABLE_NAME)
        status = ttl_desc["TimeToLiveDescription"]["TimeToLiveStatus"]
        if status not in ("ENABLED", "ENABLING"):
            client.update_time_to_live(
                TableName=TABLE_NAME,
                TimeToLiveSpecification={"Enabled": True, "AttributeName": "ttl"},
            )
            print("[ok] Enabled TTL on attribute 'ttl'.")
    except ClientError as exc:
        print(f"[warn] Could not configure TTL: {exc.response['Error']['Message']}")

    return dynamodb.Table(TABLE_NAME)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def seed_users(table) -> tuple[str, str, str]:
    ts = now_iso()
    accounts = [
        {
            "user_id": "usr_vol_demo_001",
            "email": "volunteer@communityconnect.in",
            "full_name": "Ananya Rao",
            "role": "volunteer",
            "city": "Bengaluru",
            "state": "Karnataka",
            "organization_name": "",
            "organizer_status": "not_applicable",
            "env_pw": "SEED_VOLUNTEER_PASSWORD",
        },
        {
            "user_id": "usr_org_demo_001",
            "email": "organizer@communityconnect.in",
            "full_name": "Rohan Kulkarni",
            "role": "organizer",
            "city": "Bengaluru",
            "state": "Karnataka",
            "organization_name": "Bengaluru Canopy Collective",
            "organizer_status": "verified",
            "env_pw": "SEED_ORGANIZER_PASSWORD",
        },
        {
            "user_id": "usr_adm_demo_001",
            "email": "admin@communityconnect.in",
            "full_name": "Meera Nair",
            "role": "admin",
            "city": "New Delhi",
            "state": "Delhi",
            "organization_name": "Community Connect Ops",
            "organizer_status": "verified",
            "env_pw": "SEED_ADMIN_PASSWORD",
        },
    ]

    for acc in accounts:
        raw_pw = os.getenv(acc["env_pw"])
        generated = False
        if not raw_pw:
            raw_pw = secrets.token_urlsafe(14)
            generated = True

        user_item = {
            "PK": f"USER#{acc['user_id']}",
            "SK": "PROFILE",
            "GSI1PK": f"EMAIL#{acc['email']}",
            "GSI1SK": "PROFILE",
            "entity_type": "USER",
            "user_id": acc["user_id"],
            "email": acc["email"],
            "password_hash": hash_password(raw_pw),
            "full_name": acc["full_name"],
            "role": acc["role"],
            "city": acc["city"],
            "state": acc["state"],
            "organization_name": acc["organization_name"],
            "organizer_status": acc["organizer_status"],
            "is_active": True,
            "created_at": ts,
            "updated_at": ts,
        }
        email_lock = {
            "PK": f"EMAIL#{acc['email']}",
            "SK": "LOCK",
            "entity_type": "EMAIL_LOCK",
            "user_id": acc["user_id"],
            "created_at": ts,
        }

        table.put_item(Item=user_item)
        table.put_item(Item=email_lock)

        if generated:
            print(f"[seed] {acc['role']} ({acc['email']}) generated password: {raw_pw}")
        else:
            print(f"[seed] {acc['role']} ({acc['email']}) seeded from env {acc['env_pw']}.")

    return (
        accounts[0]["user_id"],
        accounts[1]["user_id"],
        accounts[2]["user_id"],
    )


def build_projects(organizer_id: str) -> list[dict]:
    return [
        {
            "project_id": "prj_blr_cubbon_001",
            "title": "Cubbon Park Drive",
            "summary": "Clear plastic waste, tag native saplings, and water young beds along the Bamboo Grove trail.",
            "description": (
                "Meet near the Queen Victoria statue gate at 6:45 AM. Gloves, jute sacks, and drinking water "
                "are provided at the check-in desk. Please wear closed shoes and carry a reusable bottle. "
                "A short briefing covers dry-waste sorting and sapling staking before teams split into four loops."
            ),
            "city": "Bengaluru",
            "state": "Karnataka",
            "venue": "Cubbon Park, Bamboo Grove Gate",
            "cause": "Tree Planting",
            "skills": ["Tree Planting"],
            "date_iso": "2027-01-17",
            "time_window": "06:45 – 10:00 IST",
            "total_slots": 40,
            "filled_slots": 34,
            "featured": True,
            "organizer_name": "Bengaluru Canopy Collective",
        },
        {
            "project_id": "prj_blr_indiranagar_002",
            "title": "Weekend Math Tutoring — Indiranagar",
            "summary": "Help Class 6 to 8 students work through fractions, geometry, and exam practice sheets.",
            "description": (
                "Small-group tutoring held at the ward reading room. Printed worksheets are ready on site. "
                "Volunteers are paired with two to four students based on comfort with Kannada or English."
            ),
            "city": "Bengaluru",
            "state": "Karnataka",
            "venue": "Ward 80 Reading Room, Indiranagar",
            "cause": "Teaching",
            "skills": ["Teaching"],
            "date_iso": "2027-01-24",
            "time_window": "09:30 – 12:30 IST",
            "total_slots": 16,
            "filled_slots": 9,
            "featured": True,
            "organizer_name": "Bengaluru Canopy Collective",
        },
        {
            "project_id": "prj_bom_versova_003",
            "title": "Versova Morning Shoreline Cleanup",
            "summary": "Sort washed-up plastics, fishing rope, and glass along a 600-metre stretch at low tide.",
            "description": (
                "Check in near the jetty steps. Heavy-duty tongs, gloves, and weighing scales are supplied. "
                "Sorted dry waste goes straight to the municipal recovery shed at 9:30 AM."
            ),
            "city": "Mumbai",
            "state": "Maharashtra",
            "venue": "Versova Beach Jetty Steps",
            "cause": "Tree Planting",
            "skills": ["Tree Planting"],
            "date_iso": "2027-01-19",
            "time_window": "06:30 – 09:30 IST",
            "total_slots": 50,
            "filled_slots": 28,
            "featured": True,
            "organizer_name": "Konkan Shore Watch",
        },
        {
            "project_id": "prj_bom_dadar_004",
            "title": "Dadar Station Meal Distribution",
            "summary": "Pack and hand out warm midday rice and dal boxes near the West pedestrian bridge.",
            "description": (
                "Food arrives sealed from the community kitchen at 11:00 AM. Volunteers manage queue lines, "
                "hand out steel-cup drinking water, and track box counts on a paper ledger."
            ),
            "city": "Mumbai",
            "state": "Maharashtra",
            "venue": "Dadar West Foot Overbridge Plaza",
            "cause": "Food Distribution",
            "skills": ["Food Distribution"],
            "date_iso": "2027-01-26",
            "time_window": "11:00 – 14:00 IST",
            "total_slots": 20,
            "filled_slots": 17,
            "featured": False,
            "organizer_name": "Mumbai Kitchen Ledger",
        },
        {
            "project_id": "prj_del_yamuna_005",
            "title": "Yamuna Floodplain Native Saplings",
            "summary": "Plant and mulch 180 native khejri and jamun saplings along marked ridge trenches.",
            "description": (
                "Tools, watering cans, and organic mulch are provided at the nursery shed. "
                "Wear a cap and full sleeves. A forest steward leads the soil-depth check for each row."
            ),
            "city": "New Delhi",
            "state": "Delhi",
            "venue": "Yamuna Biodiversity Park, Gate 2",
            "cause": "Tree Planting",
            "skills": ["Tree Planting"],
            "date_iso": "2027-01-31",
            "time_window": "07:00 – 10:30 IST",
            "total_slots": 30,
            "filled_slots": 12,
            "featured": True,
            "organizer_name": "Delhi Ridge Trust",
        },
        {
            "project_id": "prj_del_lajpat_006",
            "title": "Basic First Aid Camp Desk",
            "summary": "Assist nurses with blood-pressure logs, hydration packets, and patient intake slips.",
            "description": (
                "No medical degree is required for intake volunteers. A short 20-minute orientation covers "
                "vital-sign entry and referral slip routing. Certified first-aiders will handle dressing desks."
            ),
            "city": "New Delhi",
            "state": "Delhi",
            "venue": "Lajpat Nagar Community Hall",
            "cause": "First Aid",
            "skills": ["First Aid"],
            "date_iso": "2027-02-07",
            "time_window": "08:30 – 13:00 IST",
            "total_slots": 18,
            "filled_slots": 14,
            "featured": False,
            "organizer_name": "Delhi Care Guild",
        },
        {
            "project_id": "prj_ccu_maidan_007",
            "title": "Street Dog Vaccination Log Drive",
            "summary": "Help local vets document collar numbers, rabies shots, and feeding zones in Ballygunge.",
            "description": (
                "Teams of three walk pre-mapped lanes alongside a licensed veterinarian. "
                "Bring a charged phone or clipboard for street-code logging."
            ),
            "city": "Kolkata",
            "state": "West Bengal",
            "venue": "Deshapriya Park North Gate",
            "cause": "Animal Welfare",
            "skills": ["Animal Welfare"],
            "date_iso": "2027-02-02",
            "time_window": "07:00 – 10:30 IST",
            "total_slots": 15,
            "filled_slots": 8,
            "featured": True,
            "organizer_name": "Kolkata Paws Registry",
        },
        {
            "project_id": "prj_ccu_jadhavpur_008",
            "title": "Evening English Reading Circle",
            "summary": "Read short stories aloud and practice spoken comprehension with primary school kids.",
            "description": (
                "Hosted inside the courtyard library. Books and picture cards are supplied in Bengali and English. "
                "Each volunteer reads with a group of four children."
            ),
            "city": "Kolkata",
            "state": "West Bengal",
            "venue": "Jadavpur 8B Courtyard Library",
            "cause": "Teaching",
            "skills": ["Teaching"],
            "date_iso": "2027-02-09",
            "time_window": "16:00 – 18:00 IST",
            "total_slots": 12,
            "filled_slots": 5,
            "featured": False,
            "organizer_name": "South Kolkata Readers",
        },
        {
            "project_id": "prj_maa_besant_009",
            "title": "Besant Nagar Night Turtle Walk",
            "summary": "Survey shoreline nesting tracks and safely relocate exposed Olive Ridley clutches.",
            "description": (
                "Led by experienced coastal volunteers. Red-filter headlamps only — no white flashlights or cameras. "
                "Walks cover roughly 4 km on soft sand."
            ),
            "city": "Chennai",
            "state": "Tamil Nadu",
            "venue": "Besant Nagar Beach, Broken Bridge End",
            "cause": "Animal Welfare",
            "skills": ["Animal Welfare"],
            "date_iso": "2027-02-13",
            "time_window": "22:30 – 01:30 IST",
            "total_slots": 24,
            "filled_slots": 21,
            "featured": True,
            "organizer_name": "Coromandel Coast Patrol",
        },
        {
            "project_id": "prj_maa_adyar_010",
            "title": "Community First Aid Kit Assembly",
            "summary": "Sort bandages, ORS sachets, and antiseptic bottles into 200 school medical boxes.",
            "description": (
                "Indoor packing session at the Adyar civic annex. Boxes go to government middle schools "
                "across Tiruvallur district the following Monday."
            ),
            "city": "Chennai",
            "state": "Tamil Nadu",
            "venue": "Adyar Civic Annex, Room 4",
            "cause": "First Aid",
            "skills": ["First Aid"],
            "date_iso": "2027-02-20",
            "time_window": "10:00 – 13:00 IST",
            "total_slots": 22,
            "filled_slots": 11,
            "featured": False,
            "organizer_name": "Chennai Relief Desks",
        },
        {
            "project_id": "prj_hyd_kbr_011",
            "title": "KBR Perimeter Dry-Food Prep",
            "summary": "Portion dry grains, dal, and turmeric into 150 family ration packets for winter distribution.",
            "description": (
                "Volunteers weigh 2 kg and 1 kg bags, seal labels with packing dates, and load labeled crates. "
                "Comfortable indoor floor space with aprons provided."
            ),
            "city": "Hyderabad",
            "state": "Telangana",
            "venue": "Banjara Hills Road 12 Storefront",
            "cause": "Food Distribution",
            "skills": ["Food Distribution"],
            "date_iso": "2027-02-16",
            "time_window": "09:00 – 12:00 IST",
            "total_slots": 25,
            "filled_slots": 19,
            "featured": False,
            "organizer_name": "Deccan Ration Circle",
        },
        {
            "project_id": "prj_hyd_secbad_012",
            "title": "Computer Basics Class — Secunderabad",
            "summary": "Guide adult learners through email, UPI safety checks, and filling online civic forms.",
            "description": (
                "Twelve desktop stations are already set up. Volunteers walk alongside learners answering "
                "practical questions at a calm pace in Telugu, Hindi, or English."
            ),
            "city": "Hyderabad",
            "state": "Telangana",
            "venue": "Secunderabad Ward Learning Centre",
            "cause": "Teaching",
            "skills": ["Teaching"],
            "date_iso": "2027-02-21",
            "time_window": "14:00 – 16:30 IST",
            "total_slots": 14,
            "filled_slots": 6,
            "featured": False,
            "organizer_name": "Twin Cities Skill Desk",
        },
    ]


def seed_projects(table, organizer_id: str) -> None:
    ts = now_iso()
    projects = build_projects(organizer_id)
    for p in projects:
        item = {
            "PK": f"PROJECT#{p['project_id']}",
            "SK": "META",
            "GSI1PK": "PROJECTS#PUBLISHED",
            "GSI1SK": f"{p['date_iso']}#{p['project_id']}",
            "entity_type": "PROJECT",
            "status": "published",
            "organizer_id": organizer_id,
            "created_at": ts,
            "updated_at": ts,
            **p,
        }
        table.put_item(Item=item)
        table.put_item(
            Item={
                "PK": f"ORGANIZER#{organizer_id}",
                "SK": f"PROJECT#{p['project_id']}",
                "entity_type": "ORGANIZER_PROJECT",
                "project_id": p["project_id"],
                "date_iso": p["date_iso"],
                "created_at": ts,
            }
        )
    print(f"[seed] Wrote {len(projects)} volunteer projects (and organizer index links) across 6 cities.")


def main() -> int:
    if not ENDPOINT_URL and "--allow-non-local" not in sys.argv:
        print("[error] Refusing to run seed_db.py without DYNAMODB_ENDPOINT_URL (pass --allow-non-local to override).")
        return 1
    print(f"Connecting to DynamoDB ({ENDPOINT_URL or 'AWS default'}) in {REGION}...")
    dynamodb = get_dynamodb_resource()
    try:
        table = ensure_table(dynamodb)
    except Exception as exc:
        print(f"[error] Failed to connect to DynamoDB Local: {exc}")
        print("Make sure Docker Desktop is running and execute: docker compose up -d")
        return 1

    _, organizer_id, _ = seed_users(table)
    seed_projects(table, organizer_id)
    print("[done] Seed complete.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""Live integration & concurrency verification for Phase 2 backend."""

from __future__ import annotations

import os
import secrets
import sys
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from fastapi.testclient import TestClient  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.core.database import get_table  # noqa: E402
from app.core.security import hash_password, utc_now_iso  # noqa: E402
from app.main import app  # noqa: E402


def _create_temp_admin(table) -> tuple[str, str, str]:
    uid = f"usr_test_adm_{uuid.uuid4().hex[:8]}"
    email = f"{uid}@cc-verify.in"
    pw = f"AdminTest{secrets.token_hex(4)}9"
    ts = utc_now_iso()
    table.put_item(
        Item={
            "PK": f"USER#{uid}",
            "SK": "PROFILE",
            "GSI1PK": f"EMAIL#{email}",
            "GSI1SK": "PROFILE",
            "entity_type": "USER",
            "user_id": uid,
            "email": email,
            "password_hash": hash_password(pw),
            "full_name": "Temp Admin",
            "role": "admin",
            "city": "New Delhi",
            "state": "Delhi",
            "organization_name": "Test Ops",
            "organizer_status": "verified",
            "is_active": True,
            "created_at": ts,
            "updated_at": ts,
        }
    )
    table.put_item(Item={"PK": f"EMAIL#{email}", "SK": "LOCK", "entity_type": "EMAIL_LOCK", "user_id": uid, "created_at": ts})
    return uid, email, pw


def _delete_user(table, uid: str, email: str) -> None:
    table.delete_item(Key={"PK": f"USER#{uid}", "SK": "PROFILE"})
    table.delete_item(Key={"PK": f"EMAIL#{email}", "SK": "LOCK"})


def main() -> int:
    os.environ["RATE_LIMIT_AUTH_MAX"] = "100"
    os.environ["RATE_LIMIT_WRITE_MAX"] = "100"
    get_settings.cache_clear()

    table = get_table()
    created_users: list[tuple[str, str]] = []
    created_projects: list[tuple[str, str]] = []
    created_apps: list[tuple[str, str]] = []

    try:
        client = TestClient(app)

        # 1. Health & security headers
        r = client.get("/health")
        assert r.status_code == 200 and r.json()["status"] == "ok", r.text
        assert r.headers.get("X-Content-Type-Options") == "nosniff"
        assert r.headers.get("X-Frame-Options") == "DENY"
        print("[pass] health + security headers")

        # 2. Public projects listing & multi-city/state/cause filters
        r = client.get("/api/projects")
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["total"] == 12, f"Expected 12 seeded projects, got {data['total']}"
        assert len(data["cities"]) == 6, data["cities"]

        r_blr = client.get("/api/projects?city=Bengaluru&cause=Tree%20Planting")
        assert r_blr.status_code == 200 and r_blr.json()["total"] == 1
        assert r_blr.json()["items"][0]["title"] == "Cubbon Park Drive"
        cubbon_before = r_blr.json()["items"][0]["filled_slots"]
        print("[pass] public GSI1 listing & multi-city filters")

        # 3. Unauthenticated guards
        for path in ("/api/auth/me", "/api/applications/me", "/api/projects/mine", "/api/admin/users"):
            assert client.get(path).status_code == 401, f"{path} should be 401"
        print("[pass] unauthenticated 401 guards")

        # 4. CSRF origin check
        r_csrf = client.post(
            "/api/auth/login",
            json={"email": "nobody@cc-verify.in", "password": "Password1"},
            headers={"Origin": "https://evil.example"},
        )
        assert r_csrf.status_code == 403, r_csrf.text
        r_sfs = client.post(
            "/api/auth/login",
            json={"email": "nobody@cc-verify.in", "password": "Password1"},
            headers={"Sec-Fetch-Site": "cross-site"},
        )
        assert r_sfs.status_code == 403, r_sfs.text
        r_ref = client.post(
            "/api/auth/login",
            json={"email": "nobody@cc-verify.in", "password": "Password1"},
            headers={"Referer": "https://evil.example/attack"},
        )
        assert r_ref.status_code == 403, r_ref.text
        print("[pass] cross-origin CSRF rejection (Origin, Referer, Sec-Fetch-Site)")

        # 5. Signup validation (admin injection, weak password, honeypot)
        r_adm_inj = client.post(
            "/api/auth/signup",
            json={
                "full_name": "Bad Actor",
                "email": f"bad_{uuid.uuid4().hex[:6]}@cc-verify.in",
                "password": "Password1",
                "role": "admin",
                "city": "Mumbai",
                "state": "Maharashtra",
            },
        )
        assert r_adm_inj.status_code == 422, r_adm_inj.text

        r_honeypot = client.post(
            "/api/auth/signup",
            json={
                "full_name": "Bot User",
                "email": f"bot_{uuid.uuid4().hex[:6]}@cc-verify.in",
                "password": "Password1",
                "role": "volunteer",
                "city": "Mumbai",
                "state": "Maharashtra",
                "website": "https://spam.example",
            },
        )
        assert r_honeypot.status_code == 400, r_honeypot.text
        print("[pass] signup admin-role block & honeypot check")

        # 6. Volunteer signup + cookie flags + duplicate email 409
        vol_email = f"vol_{uuid.uuid4().hex[:8]}@cc-verify.in"
        vol_pw = "SafePass123"
        vol_client = TestClient(app)
        r_vol = vol_client.post(
            "/api/auth/signup",
            json={
                "full_name": "Test Volunteer",
                "email": vol_email,
                "password": vol_pw,
                "role": "volunteer",
                "city": "Bengaluru",
                "state": "Karnataka",
            },
        )
        assert r_vol.status_code == 201, r_vol.text
        vol_id = r_vol.json()["user_id"]
        created_users.append((vol_id, vol_email))
        set_cookie = r_vol.headers.get("set-cookie", "").lower()
        assert "httponly" in set_cookie and "samesite=lax" in set_cookie, set_cookie

        r_dup = client.post(
            "/api/auth/signup",
            json={
                "full_name": "Duplicate",
                "email": vol_email,
                "password": vol_pw,
                "role": "volunteer",
                "city": "Bengaluru",
                "state": "Karnataka",
            },
        )
        assert r_dup.status_code == 409, r_dup.text

        r_me = vol_client.get("/api/auth/me")
        assert r_me.status_code == 200 and "password_hash" not in r_me.text
        assert r_me.headers.get("Cache-Control") == "no-store"
        print("[pass] volunteer signup, HttpOnly cookie, duplicate email 409, no-store header")

        # 7. Atomic apply, double-apply block, withdraw, re-apply
        r_apply1 = vol_client.post("/api/applications", json={"project_id": "prj_blr_cubbon_001", "note": "Bringing gloves."})
        assert r_apply1.status_code == 201, r_apply1.text
        created_apps.append((vol_id, "prj_blr_cubbon_001"))

        r_apply2 = vol_client.post("/api/applications", json={"project_id": "prj_blr_cubbon_001", "note": "Retry"})
        assert r_apply2.status_code == 409, r_apply2.text

        cubbon_after_apply = client.get("/api/projects/prj_blr_cubbon_001").json()["filled_slots"]
        assert cubbon_after_apply == cubbon_before + 1

        r_withdraw = vol_client.post("/api/applications/prj_blr_cubbon_001/withdraw")
        assert r_withdraw.status_code == 200 and r_withdraw.json()["status"] == "withdrawn"
        cubbon_after_withdraw = client.get("/api/projects/prj_blr_cubbon_001").json()["filled_slots"]
        assert cubbon_after_withdraw == cubbon_before

        r_reapply = vol_client.post("/api/applications", json={"project_id": "prj_blr_cubbon_001", "note": "Back in."})
        assert r_reapply.status_code == 201
        r_withdraw2 = vol_client.post("/api/applications/prj_blr_cubbon_001/withdraw")
        assert r_withdraw2.status_code == 200
        assert client.get("/api/projects/prj_blr_cubbon_001").json()["filled_slots"] == cubbon_before
        print("[pass] atomic apply, double-apply 409, withdraw & re-apply slot accuracy")

        # 8. RBAC: volunteer blocked from admin routes
        assert vol_client.get("/api/admin/users").status_code == 403
        assert vol_client.get("/api/admin/pending-organizers").status_code == 403
        print("[pass] volunteer blocked from /api/admin/* (403)")

        # 9. Organizer pending -> blocked from creating project -> admin approves -> creates 2-slot project
        org_email = f"org_{uuid.uuid4().hex[:8]}@cc-verify.in"
        org_client = TestClient(app)
        r_org = org_client.post(
            "/api/auth/signup",
            json={
                "full_name": "Pending Org",
                "email": org_email,
                "password": "OrgPassword1",
                "role": "organizer",
                "city": "Chennai",
                "state": "Tamil Nadu",
                "organization_name": "Test Canopy Trust",
            },
        )
        assert r_org.status_code == 201 and r_org.json()["organizer_status"] == "pending"
        org_id = r_org.json()["user_id"]
        created_users.append((org_id, org_email))

        proj_payload = {
            "title": "Race Test Cleanup",
            "summary": "Verify two-slot transactional overbooking guard.",
            "description": "Two slots only. Five volunteers apply simultaneously in automated verification.",
            "city": "Chennai",
            "state": "Tamil Nadu",
            "venue": "Test Park Gate 1",
            "cause": "Tree Planting",
            "skills": ["Tree Planting"],
            "date_iso": "2027-03-01",
            "time_window": "07:00 – 09:00 IST",
            "total_slots": 2,
        }
        assert org_client.post("/api/projects", json=proj_payload).status_code == 403

        adm_id, adm_email, adm_pw = _create_temp_admin(table)
        created_users.append((adm_id, adm_email))
        adm_client = TestClient(app)
        assert adm_client.post("/api/auth/login", json={"email": adm_email, "password": adm_pw}).status_code == 200

        pending = adm_client.get("/api/admin/pending-organizers").json()
        assert any(p["user_id"] == org_id for p in pending)

        r_dec = adm_client.post(f"/api/admin/organizers/{org_id}/decision", json={"decision": "verified"})
        assert r_dec.status_code == 200 and r_dec.json()["organizer_status"] == "verified"

        r_users = adm_client.get("/api/admin/users")
        assert r_users.status_code == 200 and "password_hash" not in r_users.text

        r_prj = org_client.post("/api/projects", json=proj_payload)
        assert r_prj.status_code == 201, r_prj.text
        race_pid = r_prj.json()["project_id"]
        created_projects.append((race_pid, org_id))
        print("[pass] pending organizer -> admin verification -> project create")

        # 10. IDOR test: organizer cannot list applicants or edit seeded project owned by another organizer
        assert org_client.get("/api/applications/project/prj_blr_cubbon_001").status_code == 403
        assert org_client.patch("/api/projects/prj_blr_cubbon_001", json={"title": "Hijacked Title"}).status_code == 403
        print("[pass] IDOR protection across organizer projects & applicants")

        # 11. Concurrency overbooking stress test (5 parallel volunteers -> 2 slots!)
        race_clients: list[TestClient] = []
        for idx in range(5):
            rc = TestClient(app)
            em = f"race_{idx}_{uuid.uuid4().hex[:6]}@cc-verify.in"
            rr = rc.post(
                "/api/auth/signup",
                json={
                    "full_name": f"Racer {idx}",
                    "email": em,
                    "password": "RacePassword1",
                    "role": "volunteer",
                    "city": "Chennai",
                    "state": "Tamil Nadu",
                },
            )
            assert rr.status_code == 201
            uid = rr.json()["user_id"]
            created_users.append((uid, em))
            created_apps.append((uid, race_pid))
            race_clients.append(rc)

        def _try_apply(c: TestClient) -> int:
            return c.post("/api/applications", json={"project_id": race_pid}).status_code

        with ThreadPoolExecutor(max_workers=5) as pool:
            statuses = list(pool.map(_try_apply, race_clients))

        ok_count = statuses.count(201)
        conflict_count = statuses.count(409)
        race_after = client.get(f"/api/projects/{race_pid}").json()
        assert ok_count == 2 and conflict_count == 3, f"Statuses={statuses}"
        assert race_after["filled_slots"] == 2 and race_after["open_slots"] == 0, race_after
        print("[pass] concurrency test: 5 parallel applies on 2-slot project -> 2x201, 3x409, filled=2")

        # 12. Organizer declines one accepted applicant -> slot released atomically
        applicants = org_client.get(f"/api/applications/project/{race_pid}").json()
        assert len(applicants) == 2
        target_uid = applicants[0]["user_id"]
        r_decline = org_client.patch(
            f"/api/applications/project/{race_pid}/{target_uid}",
            json={"status": "declined"},
        )
        assert r_decline.status_code == 200 and r_decline.json()["status"] == "declined"
        assert client.get(f"/api/projects/{race_pid}").json()["filled_slots"] == 1
        print("[pass] organizer decline atomically releases 1 slot")

        # 12b. Admin archives project -> organizer cannot self-republish (moderation bypass blocked)
        r_mod = adm_client.patch(
            f"/api/admin/projects/{race_pid}/status",
            json={"status": "archived"},
        )
        assert r_mod.status_code == 200 and r_mod.json()["moderated_by_admin"] is True
        r_bypass = org_client.patch(
            f"/api/projects/{race_pid}",
            json={"status": "published"},
        )
        assert r_bypass.status_code == 403, r_bypass.text
        print("[pass] admin moderation flag blocks organizer self-republish")

        # 13. Logout revokes JWT jti server-side
        saved_cookie = vol_client.cookies.get("cc_session")
        assert saved_cookie
        assert vol_client.post("/api/auth/logout").status_code == 200
        replay_client = TestClient(app)
        replay_client.cookies.set("cc_session", saved_cookie)
        assert replay_client.get("/api/auth/me").status_code == 401
        print("[pass] server-side JWT revocation on logout")

        print("\nALL PHASE 2 LIVE TESTS PASSED!")
        return 0
    finally:
        # Clean up temporary test entities so DynamoDB Local stays tidy
        for uid, pid in created_apps:
            table.delete_item(Key={"PK": f"USER#{uid}", "SK": f"APP#{pid}"})
        for pid, oid in created_projects:
            table.delete_item(Key={"PK": f"PROJECT#{pid}", "SK": "META"})
            table.delete_item(Key={"PK": f"ORGANIZER#{oid}", "SK": f"PROJECT#{pid}"})
        for uid, email in created_users:
            _delete_user(table, uid, email)


if __name__ == "__main__":
    sys.exit(main())

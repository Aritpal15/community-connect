# Community Connect

A full-stack volunteer directory and drive-management app for finding, applying to, and running local community drives across India. **Volunteers** discover and apply to drives with live seat tracking, **Organizers** go through admin verification to publish drives and manage applicants, and **Admins** moderate listings and accounts — built local-first with Docker DynamoDB Local and structured for serverless AWS deployment.

*(The seeded local dataset includes 12 sample drives across six Indian cities, while the platform supports drives in any city and state across India.)*

**Stack:** Next.js 15 · React 19 · Tailwind CSS v4 · FastAPI · Pydantic v2 · Amazon DynamoDB (DynamoDB Local via Docker) · AWS Lambda Function URL · S3 · CloudFront · SSM Parameter Store · GitHub Actions (OIDC)

---

## Screenshots & Architecture

### Home
![Community Connect Home](docs/screenshots/01-home.png)

### Projects Directory
![Community Connect Projects Directory](docs/screenshots/02-projects.png)

### Organizer Console & Applicants Drawer
![Community Connect Organizer Console](docs/screenshots/03-organize.png)

### Admin Verification & Moderation Console
![Community Connect Admin Console](docs/screenshots/04-admin.png)

### System Architecture
![Community Connect System Architecture](docs/screenshots/05-architecture.png)

---

## Features by Role

### Volunteer
- Sign up, sign in, sign out, and update city/profile details in `/settings`.
- Filter open drives on `/projects` by search text, city, state, and cause (synced to URL query parameters).
- Apply to drives on `/projects/[id]` with an optional note; seat counts update atomically in DynamoDB so drives never overbook.
- Track status updates (`applied`, `accepted`, `waitlisted`, `declined`, `withdrawn`) on `/applications`, withdraw with inline confirmation, and re-apply after withdrawing.

### Organizer
- Register as an organizer (starts in `pending` review and redirects to `/settings?welcome=organizer`).
- Once approved by an admin, access `/organize` to publish, edit, and archive drives.
- Review volunteer applications inside a slide-over drawer (`Accept`, `Waitlist`, `Decline`) with automatic seat adjustments.
- Self-archived drives stay republishable unless an administrator locks moderation.

### Admin
- Review pending organizer accounts on `/admin` (`Approve` or `Decline`).
- Manage user accounts (search, disable, enable — self-disable is blocked).
- Moderate drives (`Feature`/`Unfeature`, `Archive`/`Publish`). Featuring or unfeaturing an organizer-archived drive does not lock moderation.

---

## Security Highlights

- **HttpOnly session cookies (`cc_session`):** JWTs are stored strictly in `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookies — never in `localStorage` or `sessionStorage`.
- **Server-side revocation:** Logout writes the token `jti` to a DynamoDB TTL revocation record checked with `ConsistentRead=True`.
- **Strict RBAC & IDOR checks:** Live role/active status checks guard organizer and admin endpoints; organizers can only edit drives and review applicants they own.
- **CSRF & abuse guards:** State-changing requests validate `Origin`, `Referer`, and `Sec-Fetch-Site`; login/signup include honeypot fields and DynamoDB fixed-window rate limits.
- **Passwords:** `bcrypt` (12 rounds) with explicit 72-byte UTF-8 length checks and byte-for-byte whitespace handling; zero hardcoded secrets anywhere in the repo.
- **Atomic seat accounting:** `TransactWriteItems` prevents double-applying and overbooking under concurrent requests.
- **Production guardrails:** Startup fails fast if `JWT_SECRET_KEY`, HTTPS `CORS_ORIGINS`, or `COOKIE_SECURE` are misconfigured, and `/docs` + `/openapi.json` are disabled outside `local`.

---

## Project Structure

```text
Community-Connect/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions OIDC CI/CD (verify → Lambda → S3/CloudFront)
├── backend/
│   ├── app/
│   │   ├── admin/              # Verification & moderation router, service, repo, schemas
│   │   ├── applications/       # Transactional apply/withdraw/review module
│   │   ├── auth/               # Signup, login, logout, /me profile module
│   │   ├── core/               # Config, DynamoDB client, JWT/bcrypt, RBAC, rate limit, errors
│   │   ├── projects/           # Public GSI1 listing, /mine, create/edit/archive
│   │   └── main.py             # FastAPI app + Mangum Lambda handler
│   ├── scripts/
│   │   ├── seed_db.py          # Creates table/GSI1/TTL and seeds demo users & 12 drives
│   │   └── verify_phase2.py    # Integration & 5-way concurrency test suite
│   ├── .env.example
│   └── requirements.txt
├── docs/
│   └── screenshots/            # App screenshots & architecture diagram
├── frontend/
│   ├── public/
│   │   ├── images/             # Compressed hero illustration
│   │   └── og-image.png        # 1200x630 OpenGraph preview image
│   ├── src/
│   │   ├── app/                # Next.js App Router pages, sitemap, robots, icon
│   │   ├── components/         # Shared UI, shadcn/ui primitives, React Bits wrappers
│   │   ├── features/           # Auth, projects, applications, organize, admin, landing
│   │   └── lib/                # API client, types, constants
│   ├── .env.local.example
│   ├── next.config.ts
│   └── package.json
├── scripts/
│   └── deploy-aws.ps1          # Idempotent AWS bootstrap script (supports -DryRun)
├── docker-compose.yml          # DynamoDB Local on 127.0.0.1:8000
└── README.md
```

---

## Local Setup (Windows PowerShell)

### 1. Copy example environment files
```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.local.example frontend\.env.local
```

Generate a random `JWT_SECRET_KEY` and set it inside `backend/.env` (minimum 32 characters):
```powershell
backend\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(48))"
```
Optionally set `SEED_ADMIN_PASSWORD`, `SEED_ORGANIZER_PASSWORD`, and `SEED_VOLUNTEER_PASSWORD` in `backend/.env` so you know the seeded local login passwords.

### 2. Start DynamoDB Local & seed data
```powershell
docker compose up -d
python -m venv backend\.venv
backend\.venv\Scripts\pip install -r backend\requirements.txt
backend\.venv\Scripts\python.exe backend\scripts\seed_db.py
```

Seeded local accounts:
- Volunteer: `volunteer@communityconnect.in`
- Organizer (verified): `organizer@communityconnect.in`
- Admin: `admin@communityconnect.in`

### 3. Run the backend (`127.0.0.1:8001`)
```powershell
backend\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8001
```

### 4. Run the frontend (`localhost:3000`)
```powershell
npm --prefix frontend install
npm --prefix frontend run dev
```

Open `http://localhost:3000` (local API docs are available at `http://127.0.0.1:8001/docs`).

### 5. Run verification checks
```powershell
backend\.venv\Scripts\python.exe backend\scripts\verify_phase2.py
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

---

## AWS Deployment Overview

Designed to keep infrastructure simple and low-cost — **no API Gateway, no Amplify, and no Terraform**:

- **Frontend:** Next.js static export (`out/`) hosted in a private **Amazon S3** bucket behind **Amazon CloudFront** (Origin Access Control).
- **Backend:** FastAPI wrapped with `Mangum` on **AWS Lambda** (`python3.13`, `x86_64`) exposed via a **Lambda Function URL**, routed behind the same CloudFront distribution (`/api/*` and `/health`) so `HttpOnly; Secure; SameSite=Lax` cookies work on a single origin across browsers.
- **Data & Config:** **Amazon DynamoDB** (`PAY_PER_REQUEST`, single-table `PK`/`SK` + `GSI1`, TTL on `ttl`, PITR enabled) and **AWS SSM Parameter Store** for runtime secrets and config (`JWT_SECRET_KEY`, `CORS_ORIGINS`).
- **CI/CD:** `.github/workflows/deploy.yml` uses **GitHub Actions OIDC** (`aws-actions/configure-aws-credentials@v4`) with zero long-lived AWS access keys stored in GitHub. It runs backend syntax checks and frontend typecheck, builds Linux `manylinux` wheels for Lambda, syncs `frontend/out` to S3, and invalidates CloudFront.
- **Bootstrap:** `scripts/deploy-aws.ps1` (supports `-DryRun`) provisions the DynamoDB table, least-privilege IAM execution role, Lambda + Function URL, and private S3 bucket in `ap-south-1`.

---

## License

This project is released under the [MIT License](LICENSE).

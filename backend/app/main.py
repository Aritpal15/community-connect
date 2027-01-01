"""Community Connect FastAPI entrypoint with Mangum AWS Lambda handler."""

from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum

from app.admin.router import router as admin_router
from app.applications.router import router as applications_router
from app.auth.router import router as auth_router
from app.core.config import get_settings
from app.core.errors import register_exception_handlers
from app.projects.router import router as projects_router


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        debug=settings.debug,
        # Keep OpenAPI docs available locally; disable interactively in production
        docs_url="/docs" if settings.app_env == "local" else None,
        redoc_url="/redoc" if settings.app_env == "local" else None,
        openapi_url="/openapi.json" if settings.app_env == "local" else None,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    @app.middleware("http")
    async def add_security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
        if settings.app_env == "production":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        path = request.url.path
        if (
            path == "/api/projects/mine"
            or path.startswith("/api/auth/")
            or path.startswith("/api/admin/")
            or path.startswith("/api/applications/")
            or path == "/api/applications"
        ):
            response.headers["Cache-Control"] = "no-store"
        return response

    register_exception_handlers(app)

    @app.get("/health", tags=["health"])
    def health_check() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(auth_router)
    app.include_router(projects_router)
    app.include_router(applications_router)
    app.include_router(admin_router)

    return app


app = create_app()

# AWS Lambda Function URL adapter (used in future AWS phase)
handler = Mangum(app, lifespan="off")

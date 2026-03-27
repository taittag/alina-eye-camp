from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from config import settings
from middleware.error_handlers import http_exception_handler, general_exception_handler

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
from routers.events import router as events_router
from routers.patients import router as patients_router
from routers.exams import router as exams_router
from routers.consultations import router as consultations_router
from routers.orders import router as orders_router
from routers.appointments import router as appointments_router
from routers.sync import router as sync_router
from routers.network import router as network_router
from routers.config_api import router as config_router
from routers.import_export import router as import_export_router


# ---------------------------------------------------------------------------
# Lifespan
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    # ---- Startup ----
    # Run SQL-file migrations first (creates tables + any schema changes)
    from db.migrations.run_migrations import run_migrations

    run_migrations(settings.DB_PATH)
    print("[Startup] Migrations applied.")

    # Also ensure any ORM-declared tables exist (safe no-op after migrations)
    from db.database import engine
    from db.models import Base

    Base.metadata.create_all(bind=engine)
    print("[Startup] Database tables ensured.")

    # Start background sync worker
    from sync.sync_worker import sync_worker

    sync_worker.start()
    print("[Startup] Sync worker started.")

    yield  # application is running

    # ---- Shutdown ----
    from sync.sync_worker import sync_worker as _sw

    _sw.stop()
    print("[Shutdown] Sync worker stopped.")


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "Offline-first eye camp management system. "
        "Manages patient registration, clinical exams, consultations, orders, "
        "and background sync to Firestore."
    ),
    version=settings.VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Exception handlers
# ---------------------------------------------------------------------------

app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(Exception, general_exception_handler)

# ---------------------------------------------------------------------------
# API routers  (all under /api prefix)
# ---------------------------------------------------------------------------

API_PREFIX = "/api"

@app.get("/api/health", tags=["health"])
async def health():
    return {"status": "ok", "version": settings.VERSION, "app": settings.APP_NAME}

app.include_router(events_router,       prefix=API_PREFIX)
app.include_router(patients_router,     prefix=API_PREFIX)
app.include_router(exams_router,        prefix=API_PREFIX)
app.include_router(consultations_router, prefix=API_PREFIX)
app.include_router(orders_router,       prefix=API_PREFIX)
app.include_router(appointments_router, prefix=API_PREFIX)
app.include_router(sync_router,         prefix=API_PREFIX)
app.include_router(network_router,      prefix=API_PREFIX)
app.include_router(config_router,       prefix=API_PREFIX)
app.include_router(import_export_router, prefix=API_PREFIX)

# ---------------------------------------------------------------------------
# Static files + React SPA fallback
# ---------------------------------------------------------------------------

_CLIENT_DIST = Path(__file__).parent.parent / "client" / "dist"

if _CLIENT_DIST.is_dir():
    # Mount all static assets (JS, CSS, images, etc.)
    app.mount(
        "/assets",
        StaticFiles(directory=str(_CLIENT_DIST / "assets")),
        name="assets",
    ) if (_CLIENT_DIST / "assets").is_dir() else None

    @app.get("/", include_in_schema=False)
    async def serve_root():
        return FileResponse(str(_CLIENT_DIST / "index.html"))

    # Catch-all for React Router client-side routes
    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        # Don't intercept /api routes (already handled above)
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")

        # Try to serve a real file first (e.g. favicon.ico, manifest.json)
        candidate = _CLIENT_DIST / full_path
        if candidate.is_file():
            return FileResponse(str(candidate))

        # Fall back to index.html for all other paths (SPA routing)
        return FileResponse(str(_CLIENT_DIST / "index.html"))
else:
    @app.get("/", include_in_schema=False)
    async def serve_root_fallback():
        return {
            "app": settings.APP_NAME,
            "version": settings.VERSION,
            "docs": "/docs",
            "message": "React client not built. Run 'npm run build' in the client directory.",
        }


# ---------------------------------------------------------------------------
# Entrypoint (for direct execution)
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=False,
    )

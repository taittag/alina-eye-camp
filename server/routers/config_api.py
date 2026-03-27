from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from config import settings

router = APIRouter(prefix="/config", tags=["config"])

# Mutable runtime overrides (not persisted across restarts)
_runtime_overrides: dict = {}


class ConfigUpdate(BaseModel):
    sync_interval_seconds: Optional[int] = None
    app_name: Optional[str] = None


@router.get("", summary="Get server configuration")
def get_config():
    return {
        "app_name": _runtime_overrides.get("app_name", settings.APP_NAME),
        "version": settings.VERSION,
        "sync_interval_seconds": _runtime_overrides.get(
            "sync_interval_seconds", settings.SYNC_INTERVAL_SECONDS
        ),
        "host": settings.HOST,
        "port": settings.PORT,
    }


@router.put("", summary="Update mutable server configuration")
def update_config(payload: ConfigUpdate):
    updated = {}
    if payload.sync_interval_seconds is not None:
        if payload.sync_interval_seconds < 10:
            raise HTTPException(
                status_code=400, detail="sync_interval_seconds must be >= 10"
            )
        _runtime_overrides["sync_interval_seconds"] = payload.sync_interval_seconds
        # Also update the live settings so the sync worker picks it up on next tick
        settings.SYNC_INTERVAL_SECONDS = payload.sync_interval_seconds
        updated["sync_interval_seconds"] = payload.sync_interval_seconds

    if payload.app_name is not None:
        _runtime_overrides["app_name"] = payload.app_name
        updated["app_name"] = payload.app_name

    return {"updated": updated, "config": get_config()}

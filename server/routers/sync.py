from __future__ import annotations

from fastapi import APIRouter, HTTPException

from sync.sync_worker import sync_worker

router = APIRouter(prefix="/sync", tags=["sync"])


@router.get("/status", summary="Get sync worker status")
def sync_status():
    return sync_worker.get_status()


@router.post("/trigger", summary="Manually trigger a sync cycle")
def trigger_sync():
    try:
        sync_worker.trigger_now()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to trigger sync: {exc}")
    return {"message": "Sync triggered"}

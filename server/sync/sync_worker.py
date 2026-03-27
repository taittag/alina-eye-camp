from __future__ import annotations

import threading
import json
import time
from datetime import datetime, timezone
from typing import Optional

from config import settings


MAX_RETRIES = 5
BATCH_SIZE = 50


class SyncWorker:
    """Background thread that periodically flushes the sync_queue to Firestore."""

    def __init__(self) -> None:
        self._stop_event = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self.pending_count: int = 0
        self.last_sync_at: Optional[str] = None
        self.last_sync_status: str = "never"
        self._lock = threading.Lock()

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def start(self) -> None:
        if self._thread and self._thread.is_alive():
            return
        self._stop_event.clear()
        self._thread = threading.Thread(
            target=self._run_loop, name="SyncWorker", daemon=True
        )
        self._thread.start()
        print("[SyncWorker] Started.")

    def stop(self) -> None:
        self._stop_event.set()
        if self._thread:
            self._thread.join(timeout=10)
        print("[SyncWorker] Stopped.")

    def get_status(self) -> dict:
        from sync.network_probe import is_online

        with self._lock:
            return {
                "pending_count": self.pending_count,
                "last_sync_at": self.last_sync_at,
                "last_sync_status": self.last_sync_status,
                "is_online": is_online(),
            }

    # ------------------------------------------------------------------
    # Internal loop
    # ------------------------------------------------------------------

    def _run_loop(self) -> None:
        while not self._stop_event.is_set():
            try:
                from sync.network_probe import is_online

                if is_online():
                    self._process_batch()
                else:
                    with self._lock:
                        self.last_sync_status = "offline"
            except Exception as exc:
                print(f"[SyncWorker] Unexpected error in loop: {exc}")
                with self._lock:
                    self.last_sync_status = f"error: {exc}"

            self._stop_event.wait(timeout=settings.SYNC_INTERVAL_SECONDS)

    def _process_batch(self) -> None:
        from db.database import SessionLocal
        from db.models import SyncQueue, SyncQueueStatusEnum
        from sync.firestore_adapter import sync_record

        db = SessionLocal()
        processed = 0
        failed = 0
        try:
            items = (
                db.query(SyncQueue)
                .filter(SyncQueue.status == SyncQueueStatusEnum.pending)
                .order_by(SyncQueue.created_at.asc())
                .limit(BATCH_SIZE)
                .all()
            )

            for item in items:
                # Mark as processing to avoid double-processing under concurrent calls
                item.status = SyncQueueStatusEnum.processing
                db.commit()

                payload = item.payload or {}
                success = sync_record(item.table_name, item.record_id, payload)

                now = datetime.now(timezone.utc)
                if success:
                    item.status = SyncQueueStatusEnum.done
                    item.processed_at = now
                    processed += 1
                else:
                    item.retry_count = (item.retry_count or 0) + 1
                    item.processed_at = now
                    if item.retry_count >= MAX_RETRIES:
                        item.status = SyncQueueStatusEnum.failed
                        failed += 1
                    else:
                        item.status = SyncQueueStatusEnum.pending

                db.commit()

            # Update pending count
            pending = (
                db.query(SyncQueue)
                .filter(SyncQueue.status == SyncQueueStatusEnum.pending)
                .count()
            )
            now_str = datetime.now(timezone.utc).isoformat()
            with self._lock:
                self.pending_count = pending
                self.last_sync_at = now_str
                self.last_sync_status = (
                    f"ok (synced={processed}, failed={failed})"
                    if processed + failed > 0
                    else "ok (nothing to sync)"
                )
        except Exception as exc:
            db.rollback()
            print(f"[SyncWorker] Batch error: {exc}")
            with self._lock:
                self.last_sync_status = f"error: {exc}"
        finally:
            db.close()

    def trigger_now(self) -> None:
        """Manually trigger a sync cycle (non-blocking)."""
        t = threading.Thread(target=self._process_batch, daemon=True)
        t.start()


# Module-level singleton
sync_worker = SyncWorker()

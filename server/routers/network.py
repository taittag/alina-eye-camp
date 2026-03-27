from __future__ import annotations

import asyncio
import socket

from fastapi import APIRouter

from config import settings

router = APIRouter(prefix="/network", tags=["network"])


def _get_local_ip() -> str:
    """Return the machine's primary LAN IP address."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"


@router.get("/probe", summary="Probe internet and Firestore connectivity")
async def probe():
    from sync.network_probe import probe_internet

    result = await probe_internet()
    return result


@router.get("/discover", summary="Return server discovery info for tablet auto-discover")
def discover():
    return {
        "ip": _get_local_ip(),
        "port": settings.PORT,
        "name": settings.APP_NAME,
        "version": settings.VERSION,
    }

import socket
import asyncio
import time

try:
    import aiohttp
    _AIOHTTP_AVAILABLE = True
except ImportError:
    _AIOHTTP_AVAILABLE = False


async def probe_internet() -> dict:
    """Check internet and Firestore reachability."""
    results = {
        "internet": False,
        "dns": False,
        "firestore": False,
        "latency_ms": None,
    }
    try:
        socket.setdefaulttimeout(3)
        socket.getaddrinfo("8.8.8.8", 53)
        results["dns"] = True
        results["internet"] = True
    except Exception:
        pass

    if results["internet"] and _AIOHTTP_AVAILABLE:
        try:
            start = time.time()
            async with aiohttp.ClientSession() as session:
                async with session.get(
                    "https://firestore.googleapis.com",
                    timeout=aiohttp.ClientTimeout(total=5),
                ) as resp:
                    results["firestore"] = resp.status < 500
                    results["latency_ms"] = round((time.time() - start) * 1000)
        except Exception:
            pass

    return results


def is_online() -> bool:
    """Quick synchronous check for internet connectivity."""
    try:
        socket.setdefaulttimeout(3)
        socket.getaddrinfo("8.8.8.8", 53)
        return True
    except Exception:
        return False

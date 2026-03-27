from fastapi import Request
from fastapi.responses import JSONResponse
import traceback


async def http_exception_handler(request: Request, exc) -> JSONResponse:
    """Handle FastAPI/Starlette HTTPException."""
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": exc.detail},
    )


async def general_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch-all handler for unhandled exceptions."""
    traceback.print_exc()
    return JSONResponse(
        status_code=500,
        content={"error": "Internal server error"},
    )

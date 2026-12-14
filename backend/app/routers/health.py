"""Health check endpoint."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.db import check_db_health
from app.models import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Verify API and PostgreSQL database connectivity."""
    try:
        ok = check_db_health()
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc

    if not ok:
        raise HTTPException(status_code=503, detail="Database health check failed")
    return HealthResponse(status="ok", database="connected")

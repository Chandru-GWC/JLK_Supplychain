"""Overview dashboard endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Query

from app.db import get_conn
from app.models import OverviewResponse
from app.services.overview import get_overview

router = APIRouter(tags=["overview"])


@router.get("/overview", response_model=OverviewResponse)
def read_overview(days: int = Query(default=30, ge=0, le=36500)) -> OverviewResponse:
    """Return Supply Chain Overview KPIs, trends, alerts, deliveries, and supplier summary."""
    with get_conn() as conn:
        return get_overview(conn, days=days)

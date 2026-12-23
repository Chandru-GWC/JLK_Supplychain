"""PR to PO material coverage check endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Query

from app.db import get_conn
from app.models import PrToPoResponse, PrToPoView
from app.services.pr_to_po import get_pr_to_po

router = APIRouter(tags=["pr-to-po"])


@router.get("/pr-to-po", response_model=PrToPoResponse)
def read_pr_to_po(
    days: int = Query(default=30, ge=0, le=36500),
    view: PrToPoView = Query(default="by_project_part"),
    project: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
) -> PrToPoResponse:
    """Return non-double-counted PR-to-PO material coverage and shortages."""
    with get_conn() as conn:
        return get_pr_to_po(
            conn,
            days=days,
            view=view,
            project=project,
            status=status,
            search=search,
        )

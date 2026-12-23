"""PO Tracking list, detail, and follow-up endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.db import get_conn
from app.models import (
    CreateFollowupRequest,
    CreateFollowupResponse,
    PoDetailResponse,
    PoTrackingResponse,
)
from app.services.po_tracking import (
    create_po_followup,
    get_po_detail,
    get_po_tracking,
)

router = APIRouter(tags=["po-tracking"])


@router.get("/po-tracking", response_model=PoTrackingResponse)
def read_po_tracking(
    days: int = Query(default=90, ge=0, le=36500),
    supplier: str | None = Query(default=None),
    project: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
) -> PoTrackingResponse:
    """Return PO tracking summary KPIs, status breakdown, supplier risk, and PO rows."""
    with get_conn() as conn:
        return get_po_tracking(
            conn,
            days=days,
            supplier=supplier,
            project=project,
            status=status,
            search=search,
        )


@router.get("/po-tracking/{po_number}", response_model=PoDetailResponse)
def read_po_detail(po_number: str) -> PoDetailResponse:
    """Return header, line items, and follow-up history for a single PO."""
    with get_conn() as conn:
        detail = get_po_detail(conn, po_number=po_number)
    if detail is None:
        raise HTTPException(status_code=404, detail=f"PO '{po_number}' not found")
    return detail


@router.post("/po-tracking/{po_number}/followup", response_model=CreateFollowupResponse)
def post_po_followup(
    po_number: str,
    payload: CreateFollowupRequest,
) -> CreateFollowupResponse:
    """Log a supplier follow-up entry and update PO follow-up metadata."""
    with get_conn() as conn:
        created = create_po_followup(
            conn,
            po_number=po_number,
            note=payload.note.strip(),
            channel=payload.channel,
        )
    if created is None:
        raise HTTPException(status_code=404, detail=f"PO '{po_number}' not found")
    return created

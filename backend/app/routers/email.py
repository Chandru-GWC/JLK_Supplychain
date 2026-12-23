"""Router for /api/emails endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.db import get_conn
from app.models import (
    EmailDraftItem,
    EmailListResponse,
    PreparePoEmailRequest,
    RejectEmailRequest,
    UpdateEmailDraftRequest,
)
from app.services.email import (
    approve_email_draft,
    list_emails,
    prepare_po_email,
    reject_email_draft,
    send_email_draft,
    update_email_draft,
)

router = APIRouter(prefix="/emails", tags=["email"])


@router.get("", response_model=EmailListResponse)
def read_emails(
    status: str | None = Query(default=None),
    po: str | None = Query(default=None),
    search: str | None = Query(default=None),
) -> EmailListResponse:
    """List email drafts, KPIs, and optional PO follow-up history."""
    with get_conn() as conn:
        return list_emails(conn, status=status, po_number=po, search=search)


@router.post("/prepare", response_model=EmailDraftItem)
def prepare_email_for_po(payload: PreparePoEmailRequest) -> EmailDraftItem:
    """Open or compose a supplier follow-up email draft for a given PO."""
    try:
        with get_conn() as conn:
            item = prepare_po_email(conn, payload.po_number)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if item is None:
        raise HTTPException(
            status_code=404,
            detail=f"Purchase order '{payload.po_number}' not found",
        )
    return item


@router.patch("/{draft_id}", response_model=EmailDraftItem)
def patch_email_draft(
    draft_id: str,
    payload: UpdateEmailDraftRequest,
) -> EmailDraftItem:
    """Update subject and body of an email draft."""
    try:
        with get_conn() as conn:
            item = update_email_draft(conn, draft_id, payload.subject, payload.body)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if item is None:
        raise HTTPException(status_code=404, detail="Email draft not found")
    return item


@router.post("/{draft_id}/approve", response_model=EmailDraftItem)
def post_approve_email(draft_id: str) -> EmailDraftItem:
    """Approve an email draft."""
    try:
        with get_conn() as conn:
            item = approve_email_draft(conn, draft_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if item is None:
        raise HTTPException(status_code=404, detail="Email draft not found")
    return item


@router.post("/{draft_id}/send", response_model=EmailDraftItem)
def post_send_email(draft_id: str) -> EmailDraftItem:
    """Send an email draft and record the PO follow-up."""
    try:
        with get_conn() as conn:
            item = send_email_draft(conn, draft_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if item is None:
        raise HTTPException(status_code=404, detail="Email draft not found")
    return item


@router.post("/{draft_id}/reject", response_model=EmailDraftItem)
def post_reject_email(
    draft_id: str,
    payload: RejectEmailRequest | None = None,
) -> EmailDraftItem:
    """Reject/dismiss an email draft."""
    try:
        with get_conn() as conn:
            item = reject_email_draft(
                conn,
                draft_id,
                reason=payload.reason if payload else None,
            )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if item is None:
        raise HTTPException(status_code=404, detail="Email draft not found")
    return item

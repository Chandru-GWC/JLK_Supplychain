"""Service logic for the Email Outbox & PO Follow-up Mail page."""

from __future__ import annotations

import re
import uuid
from datetime import date, datetime, timezone
from typing import Any

import psycopg

from app.models import (
    EmailDraftItem,
    EmailDraftStatus,
    EmailKpis,
    EmailListResponse,
    PoFollowupEntry,
)
from app.services.common import iso_date, iso_datetime, normalize_po_status, to_float

_PO_IN_TEXT_RE = re.compile(r"\b(PO-\d{2}-\d+)\b", re.IGNORECASE)
_ALLOWED_STATUSES: set[str] = {"pending_review", "approved", "sent", "rejected"}


def _extract_po_number(
    dedupe_key: str | None,
    subject: str | None,
    body: str | None,
) -> str | None:
    if dedupe_key:
        parts = dedupe_key.split(":")
        if len(parts) >= 2 and parts[0].lower() == "fu" and parts[1].strip():
            return parts[1].strip().upper()
    for text in (subject, body):
        if text:
            m = _PO_IN_TEXT_RE.search(text)
            if m:
                return m.group(1).upper()
    return None


def _normalize_status(raw: str | None) -> EmailDraftStatus:
    val = (raw or "pending_review").strip().lower()
    if val in _ALLOWED_STATUSES:
        return val  # type: ignore[return-value]
    return "pending_review"


def _row_to_item(
    row: dict[str, Any],
    po_email_map: dict[str, str],
) -> EmailDraftItem:
    po_num = _extract_po_number(row.get("dedupe_key"), row.get("subject"), row.get("body"))
    recipient_email = po_email_map.get(po_num) if po_num else None
    return EmailDraftItem(
        id=str(row["id"]),
        kind=row["kind"],
        po_number=po_num,
        projects=list(row.get("projects") or []),
        supplier=row.get("supplier"),
        recipient_email=recipient_email,
        subject=row["subject"],
        body=row["body"],
        status=_normalize_status(row.get("status")),
        version=int(row.get("version") or 1),
        created_at=iso_datetime(row["created_at"]) or datetime.now(timezone.utc).isoformat(),
        updated_at=iso_datetime(row["updated_at"]) or datetime.now(timezone.utc).isoformat(),
        approved_at=iso_datetime(row.get("approved_at")),
        sent_at=iso_datetime(row.get("sent_at")),
        reject_reason=row.get("reject_reason"),
    )


def _fetch_po_email_map(conn: psycopg.Connection) -> dict[str, str]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT po_number, vendor_email
            FROM erp.scm_purchase_orders
            WHERE vendor_email IS NOT NULL AND btrim(vendor_email) <> ''
            """
        )
        return {
            r["po_number"].upper(): r["vendor_email"]
            for r in cur.fetchall()
            if r.get("po_number") and r.get("vendor_email")
        }


def _fetch_draft_by_id(
    conn: psycopg.Connection,
    draft_uuid: uuid.UUID,
) -> dict[str, Any] | None:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                id, kind, dedupe_key, projects, supplier, subject, body,
                status, version, created_at, updated_at, approved_at, sent_at, reject_reason
            FROM scm.drafts
            WHERE id = %s
            """,
            (draft_uuid,),
        )
        return cur.fetchone()


def _require_draft_state(
    conn: psycopg.Connection,
    draft_uuid: uuid.UUID,
    message: str,
) -> None:
    """Explain why a guarded update matched no row (no-op if the draft is missing)."""
    existing = _fetch_draft_by_id(conn, draft_uuid)
    if existing is not None:
        current = _normalize_status(existing.get("status")).replace("_", " ")
        raise ValueError(f"{message} This draft is {current}.")


def list_emails(
    conn: psycopg.Connection,
    status: str | None = None,
    po_number: str | None = None,
    search: str | None = None,
) -> EmailListResponse:
    """Return all email drafts, KPIs, and optional PO follow-up history."""
    po_email_map = _fetch_po_email_map(conn)

    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                id, kind, dedupe_key, projects, supplier, subject, body,
                status, version, created_at, updated_at, approved_at, sent_at, reject_reason
            FROM scm.drafts
            ORDER BY
                CASE status
                    WHEN 'pending_review' THEN 1
                    WHEN 'approved' THEN 2
                    WHEN 'sent' THEN 3
                    ELSE 4
                END,
                updated_at DESC,
                created_at DESC
            """
        )
        all_rows = cur.fetchall()

        cur.execute("SELECT COUNT(*) AS cnt FROM scm.followups")
        followups_cnt = int((cur.fetchone() or {}).get("cnt", 0))

        selected_po_followups: list[PoFollowupEntry] = []
        if po_number and po_number.strip():
            cur.execute(
                """
                SELECT id, subject, link_method, created_by, sent_at, created_at
                FROM scm.followups
                WHERE upper(po_number) = upper(%s)
                ORDER BY sent_at DESC, id DESC
                """,
                (po_number.strip(),),
            )
            for fu in cur.fetchall():
                method = fu["link_method"] if fu["link_method"] in ("email", "phone", "portal") else "email"
                selected_po_followups.append(
                    PoFollowupEntry(
                        id=int(fu["id"]),
                        note=fu["subject"] or "",
                        channel=method,
                        created_by=fu["created_by"] or "buyer",
                        created_at=iso_datetime(fu["sent_at"] or fu["created_at"])
                        or datetime.now(timezone.utc).isoformat(),
                    )
                )

    all_items = [_row_to_item(r, po_email_map) for r in all_rows]

    kpis = EmailKpis(
        total=len(all_items),
        pending_review=sum(1 for it in all_items if it.status == "pending_review"),
        approved=sum(1 for it in all_items if it.status == "approved"),
        sent=sum(1 for it in all_items if it.status == "sent"),
        rejected=sum(1 for it in all_items if it.status == "rejected"),
        total_followups_logged=followups_cnt,
    )

    status_norm = (status or "").strip().lower()
    po_norm = (po_number or "").strip().upper()
    needle = (search or "").strip().lower()

    filtered: list[EmailDraftItem] = []
    for it in all_items:
        if status_norm and it.status != status_norm:
            continue
        if po_norm and (it.po_number or "").upper() != po_norm:
            continue
        if needle:
            haystack = " ".join(
                filter(
                    None,
                    [
                        it.po_number,
                        it.supplier,
                        it.recipient_email,
                        it.subject,
                        it.body,
                        " ".join(it.projects),
                    ],
                )
            ).lower()
            if needle not in haystack:
                continue
        filtered.append(it)

    return EmailListResponse(
        kpis=kpis,
        drafts=filtered,
        selected_po_followups=selected_po_followups,
    )


def prepare_po_email(conn: psycopg.Connection, po_number: str) -> EmailDraftItem | None:
    """
    Find an existing active/recent supplier follow-up draft for `po_number`,
    or compose and persist a ready-to-review draft from PO + line items.
    """
    po_clean = po_number.strip()
    po_email_map = _fetch_po_email_map(conn)

    with conn.cursor() as cur:
        cur.execute("SELECT CURRENT_DATE AS today")
        today_row = cur.fetchone()
        today: date = today_row["today"] if today_row else date.today()

        # 1. Fetch the PO; only an exact PO number is accepted
        cur.execute(
            """
            SELECT
                po.po_number,
                po.order_date,
                po.expected_delivery_date,
                po.actual_delivery_date,
                po.status,
                po.vendor_name,
                po.vendor_email,
                po.vendor_eta,
                po.vendor_status,
                po.tracking_number,
                po.courier_name,
                po.project
            FROM erp.scm_purchase_orders po
            WHERE upper(po.po_number) = upper(%s)
            """,
            (po_clean,),
        )
        po = cur.fetchone()
        if po is None:
            return None

        cur.execute(
            """
            SELECT
                idx,
                item_code,
                COALESCE(item_name, item_code) AS item_name,
                COALESCE(qty, 0) AS qty,
                COALESCE(received_qty, 0) AS received_qty,
                COALESCE(NULLIF(btrim(uom), ''), 'EA') AS uom,
                schedule_date
            FROM erp.scm_po_items
            WHERE upper(po_number) = upper(%s)
            ORDER BY idx ASC
            """,
            (po_clean,),
        )
        lines = cur.fetchall()

        canonical_po = po["po_number"]
        ordered_total = sum(to_float(ln["qty"]) for ln in lines)
        received_total = sum(to_float(ln["received_qty"]) for ln in lines)
        po_status = normalize_po_status(
            po["status"],
            po["expected_delivery_date"],
            po["actual_delivery_date"],
            ordered_total,
            received_total,
            today,
        )
        if po_status in ("Cancelled", "Delivered"):
            raise ValueError(
                f"{canonical_po} is {po_status.lower()}, so there is nothing to follow up."
            )

        # 2. Reuse an unsent draft for this PO. The lock stops concurrent
        #    requests from each creating one; it is released at commit.
        cur.execute(
            "SELECT pg_advisory_xact_lock(hashtext(%s))",
            (f"po-followup:{canonical_po}",),
        )
        cur.execute(
            """
            SELECT
                id, kind, dedupe_key, projects, supplier, subject, body,
                status, version, created_at, updated_at, approved_at, sent_at, reject_reason
            FROM scm.drafts
            WHERE status IN ('pending_review', 'approved')
            ORDER BY updated_at DESC
            """
        )
        for row in cur.fetchall():
            po_num = _extract_po_number(row["dedupe_key"], row["subject"], row["body"])
            if po_num == canonical_po.upper():
                conn.commit()
                return _row_to_item(row, po_email_map)

        exp_d: date | None = po["expected_delivery_date"]
        days_late = (today - exp_d).days if (exp_d and exp_d < today and po["status"] != "DELIVERED") else 0

        if days_late > 0:
            subject = f"Urgent Follow-Up: {canonical_po} Delivery Status ({days_late} Days Past Due)"
        elif po["vendor_eta"]:
            subject = f"ETA & Dispatch Confirmation: {canonical_po} (ETA {iso_date(po['vendor_eta'])})"
        else:
            subject = f"Order Status & Delivery Confirmation: {canonical_po}"

        line_summaries: list[str] = []
        for ln in lines:
            ordered = to_float(ln["qty"])
            received = to_float(ln["received_qty"])
            pending = max(0.0, ordered - received)
            qty_str = f"{pending:g}" if pending > 0 else f"{ordered:g}"
            line_summaries.append(
                f"- {ln['item_code']} ({ln['item_name']}): {qty_str} {ln['uom']} pending (ordered {ordered:g})"
            )

        lines_block = "\n".join(line_summaries) if line_summaries else "- Please confirm status on all open order lines."
        due_txt = iso_date(exp_d) or "the scheduled delivery date"
        eta_txt = f"\nCurrent recorded ETA: {iso_date(po['vendor_eta'])}" if po["vendor_eta"] else ""
        trk_txt = (
            f"Tracking: {po['courier_name'] or ''} {po['tracking_number']}".strip()
            if po["tracking_number"]
            else ""
        )
        trk_block = f"\n{trk_txt}" if trk_txt else ""
        proj_suffix = f" for {po['project']}" if po.get("project") else ""
        delay_note = (
            f"This order is currently {days_late} day(s) past the expected delivery date ({due_txt}). "
            if days_late > 0
            else f"The expected delivery date is {due_txt}. "
        )

        body = (
            f"Hello {po['vendor_name']} team,\n\n"
            f"We are following up regarding Purchase Order {canonical_po}{proj_suffix}. "
            f"{delay_note}"
            f"Could you please confirm the current dispatch schedule, updated ETA, and carrier tracking number for the following item(s)?\n\n"
            f"{lines_block}"
            f"{eta_txt}"
            f"{trk_block}\n\n"
            f"Thank you,\n"
            f"Supply Chain Procurement Team"
        )

        projects_arr = [po["project"]] if po.get("project") else []
        dedupe_key = f"fu:{canonical_po}:{today.isoformat()}:{uuid.uuid4().hex[:6]}"

        cur.execute(
            """
            INSERT INTO scm.drafts (
                kind,
                dedupe_key,
                projects,
                supplier,
                subject,
                body,
                status,
                version,
                created_by,
                updated_by
            )
            VALUES (
                'supplier_followup',
                %s,
                %s,
                %s,
                %s,
                %s,
                'pending_review',
                1,
                'buyer',
                'buyer'
            )
            RETURNING
                id, kind, dedupe_key, projects, supplier, subject, body,
                status, version, created_at, updated_at, approved_at, sent_at, reject_reason
            """,
            (
                dedupe_key,
                projects_arr,
                po["vendor_name"],
                subject,
                body,
            ),
        )
        created = cur.fetchone()
        conn.commit()

    return _row_to_item(created, po_email_map)


def update_email_draft(
    conn: psycopg.Connection,
    draft_id: str,
    subject: str,
    body: str,
) -> EmailDraftItem | None:
    """Update subject and body of an email draft."""
    try:
        draft_uuid = uuid.UUID(draft_id)
    except ValueError as exc:
        raise ValueError("Invalid draft ID; expected UUID") from exc

    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE scm.drafts
            SET subject = %(subject)s,
                body = %(body)s,
                status = CASE
                    WHEN subject = %(subject)s AND body = %(body)s THEN status
                    ELSE 'pending_review'
                END,
                approved_at = CASE
                    WHEN subject = %(subject)s AND body = %(body)s THEN approved_at
                END,
                approved_version = CASE
                    WHEN subject = %(subject)s AND body = %(body)s THEN approved_version
                END,
                version = version + 1,
                updated_at = now(),
                updated_by = 'buyer'
            WHERE id = %(id)s AND status IN ('pending_review', 'approved')
            RETURNING
                id, kind, dedupe_key, projects, supplier, subject, body,
                status, version, created_at, updated_at, approved_at, sent_at, reject_reason
            """,
            {"subject": subject.strip(), "body": body.strip(), "id": draft_uuid},
        )
        row = cur.fetchone()
        conn.commit()

    if row is None:
        _require_draft_state(conn, draft_uuid, "Sent or rejected drafts cannot be edited.")
        return None
    return _row_to_item(row, _fetch_po_email_map(conn))


def approve_email_draft(conn: psycopg.Connection, draft_id: str) -> EmailDraftItem | None:
    """Approve an email draft so it is ready to send."""
    try:
        draft_uuid = uuid.UUID(draft_id)
    except ValueError as exc:
        raise ValueError("Invalid draft ID; expected UUID") from exc

    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE scm.drafts
            SET status = 'approved',
                approved_at = now(),
                approved_version = version,
                updated_at = now(),
                updated_by = 'buyer'
            WHERE id = %s AND status = 'pending_review'
            RETURNING
                id, kind, dedupe_key, projects, supplier, subject, body,
                status, version, created_at, updated_at, approved_at, sent_at, reject_reason
            """,
            (draft_uuid,),
        )
        row = cur.fetchone()
        conn.commit()

    if row is None:
        _require_draft_state(conn, draft_uuid, "Only drafts pending review can be approved.")
        return None
    return _row_to_item(row, _fetch_po_email_map(conn))


def send_email_draft(conn: psycopg.Connection, draft_id: str) -> EmailDraftItem | None:
    """
    Record an approved draft as sent and log a PO follow-up if linked to a PO.

    No mail is delivered here; the buyer sends the message from their own client.
    """
    try:
        draft_uuid = uuid.UUID(draft_id)
    except ValueError as exc:
        raise ValueError("Invalid draft ID; expected UUID") from exc

    existing = _fetch_draft_by_id(conn, draft_uuid)
    if existing is None:
        return None

    po_email_map = _fetch_po_email_map(conn)
    po_number = _extract_po_number(
        existing.get("dedupe_key"),
        existing.get("subject"),
        existing.get("body"),
    )

    with conn.cursor() as cur:
        msg_id = f"<mail-{draft_uuid.hex[:12]}@supplychain.local>"
        cur.execute(
            """
            UPDATE scm.drafts
            SET status = 'sent',
                sent_at = now(),
                delivery_mode = 'manual',
                internet_message_id = %s,
                updated_at = now(),
                updated_by = 'buyer'
            WHERE id = %s AND status = 'approved'
            RETURNING
                id, kind, dedupe_key, projects, supplier, subject, body,
                status, version, created_at, updated_at, approved_at, sent_at, reject_reason
            """,
            (msg_id, draft_uuid),
        )
        updated = cur.fetchone()
        if updated is None:
            _require_draft_state(conn, draft_uuid, "Only approved drafts can be marked as sent.")
            return None

        if po_number:
            cur.execute(
                """
                SELECT po_number, project, vendor_email
                FROM erp.scm_purchase_orders
                WHERE upper(po_number) = upper(%s)
                """,
                (po_number,),
            )
            po = cur.fetchone()
            if po is not None:
                vendor_email = (po["vendor_email"] or "").strip()
                if not vendor_email:
                    # Raising rolls back the status change above.
                    raise ValueError(f"{po['po_number']} has no supplier email address.")
                cur.execute(
                    """
                    INSERT INTO scm.followups (
                        po_number,
                        project,
                        vendor_email,
                        internet_message_id,
                        conversation_id,
                        subject,
                        sent_at,
                        link_method,
                        created_by,
                        updated_by
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, now(), 'email', 'buyer', 'buyer')
                    ON CONFLICT (internet_message_id, po_number) DO NOTHING
                    """,
                    (
                        po["po_number"],
                        po["project"],
                        vendor_email,
                        msg_id,
                        f"conv-{po['po_number']}",
                        updated["subject"],
                    ),
                )
                cur.execute(
                    """
                    UPDATE erp.scm_purchase_orders
                    SET last_followup_at = now(),
                        followup_count = COALESCE(followup_count, 0) + 1,
                        updated_at = now(),
                        updated_by = 'buyer'
                    WHERE po_number = %s
                    """,
                    (po["po_number"],),
                )

        conn.commit()

    return _row_to_item(updated, po_email_map)


def reject_email_draft(
    conn: psycopg.Connection,
    draft_id: str,
    reason: str | None = None,
) -> EmailDraftItem | None:
    """Reject/dismiss an email draft."""
    try:
        draft_uuid = uuid.UUID(draft_id)
    except ValueError as exc:
        raise ValueError("Invalid draft ID; expected UUID") from exc

    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE scm.drafts
            SET status = 'rejected',
                reject_reason = %s,
                updated_at = now(),
                updated_by = 'buyer'
            WHERE id = %s AND status IN ('pending_review', 'approved')
            RETURNING
                id, kind, dedupe_key, projects, supplier, subject, body,
                status, version, created_at, updated_at, approved_at, sent_at, reject_reason
            """,
            (reason.strip() if reason else None, draft_uuid),
        )
        row = cur.fetchone()
        conn.commit()

    if row is None:
        _require_draft_state(conn, draft_uuid, "Sent or rejected drafts cannot be rejected.")
        return None
    return _row_to_item(row, _fetch_po_email_map(conn))

"""Service logic for /api/po-tracking endpoints."""

from __future__ import annotations

import uuid
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from typing import Any

import psycopg

from app.models import (
    CreateFollowupResponse,
    PoDetailLine,
    PoDetailResponse,
    PoFollowupEntry,
    PoStatus,
    PoStatusBreakdownItem,
    PoTrackingKpis,
    PoTrackingResponse,
    PoTrackingRow,
    ProjectOption,
    SupplierRiskItem,
)
from app.services.common import (
    PO_STATUS_ORDER,
    iso_date,
    iso_datetime,
    is_po_stale,
    matches_project_filter,
    normalize_po_status,
    split_project,
    to_float,
)


def _map_followup_channel(link_method: str | None) -> str:
    if link_method in ("email", "phone", "portal"):
        return link_method
    return "email"


def get_po_tracking(
    conn: psycopg.Connection,
    days: int = 90,
    supplier: str | None = None,
    project: str | None = None,
    status: str | None = None,
    search: str | None = None,
) -> PoTrackingResponse:
    """Return PO tracking KPIs, charts, filters, and PO rows."""
    with conn.cursor() as cur:
        cur.execute("SELECT CURRENT_DATE AS today")
        today_row = cur.fetchone()
        today: date = today_row["today"] if today_row else date.today()

        date_where = ""
        params: list[Any] = []
        if days > 0:
            date_where = "WHERE po.order_date >= CURRENT_DATE - make_interval(days => %s)"
            params.append(days)

        cur.execute(
            f"""
            WITH line_agg AS (
                SELECT
                    poi.po_number,
                    COUNT(*) AS item_count,
                    COALESCE(SUM(poi.qty), 0) AS ordered_qty,
                    COALESCE(SUM(poi.received_qty), 0) AS delivered_qty,
                    COALESCE(SUM(GREATEST(0, COALESCE(poi.qty, 0) - COALESCE(poi.received_qty, 0))), 0) AS pending_qty,
                    MIN(poi.idx) AS first_idx,
                    STRING_AGG(
                        COALESCE(poi.item_code, '') || ' ' || COALESCE(poi.item_name, ''),
                        ' '
                    ) AS parts_search
                FROM erp.scm_po_items poi
                GROUP BY poi.po_number
            ),
            first_line AS (
                SELECT DISTINCT ON (poi.po_number)
                    poi.po_number,
                    poi.item_code,
                    poi.item_name
                FROM erp.scm_po_items poi
                ORDER BY poi.po_number, poi.idx ASC
            ),
            latest_tracker AS (
                SELECT DISTINCT ON (pt.po_number)
                    pt.po_number,
                    pt.vendor_eta,
                    pt.vendor_status,
                    pt.tracking_number,
                    pt.courier_name,
                    pt.applied_at
                FROM scm.po_tracker pt
                ORDER BY pt.po_number, pt.applied_at DESC, pt.id DESC
            )
            SELECT
                po.po_number,
                po.order_date,
                po.project,
                COALESCE(p.project_code, po.project_code) AS project_code,
                po.vendor_name,
                po.status,
                COALESCE(NULLIF(btrim(lt.vendor_status), ''), NULLIF(btrim(po.vendor_status), '')) AS vendor_status,
                po.expected_delivery_date,
                po.actual_delivery_date,
                COALESCE(po.vendor_eta, lt.vendor_eta) AS supplier_eta,
                COALESCE(NULLIF(btrim(po.tracking_number), ''), lt.tracking_number) AS tracking_number,
                COALESCE(NULLIF(btrim(po.courier_name), ''), lt.courier_name) AS carrier,
                po.last_followup_at,
                COALESCE(po.vendor_update_at, lt.applied_at) AS vendor_update_at,
                COALESCE(la.item_count, 0) AS item_count,
                COALESCE(la.ordered_qty, 0) AS ordered_qty,
                COALESCE(la.delivered_qty, 0) AS delivered_qty,
                COALESCE(la.pending_qty, 0) AS pending_qty,
                COALESCE(fl.item_code, '') AS part_id,
                COALESCE(fl.item_name, fl.item_code, '—') AS part_name,
                COALESCE(la.parts_search, '') AS parts_search
            FROM erp.scm_purchase_orders po
            LEFT JOIN erp.scm_projects p ON p.erp_name = po.project
            LEFT JOIN line_agg la ON la.po_number = po.po_number
            LEFT JOIN first_line fl ON fl.po_number = po.po_number
            LEFT JOIN latest_tracker lt ON lt.po_number = po.po_number
            {date_where}
            ORDER BY po.order_date DESC, po.po_number DESC
            """,
            params,
        )
        raw_rows = cur.fetchall()

    suppliers_set: set[str] = set()
    projects_map: dict[str, str] = {}
    parsed_records: list[tuple[PoTrackingRow, str | None, str]] = []

    for row in raw_rows:
        ordered_qty = to_float(row["ordered_qty"])
        delivered_qty = to_float(row["delivered_qty"])
        pending_qty = to_float(row["pending_qty"])
        exp_date: date | None = row["expected_delivery_date"]
        act_date: date | None = row["actual_delivery_date"]
        supplier_eta: date | None = row["supplier_eta"]

        canonical_status = normalize_po_status(
            raw_status=row["status"],
            expected_delivery_date=exp_date,
            actual_delivery_date=act_date,
            ordered_qty=ordered_qty,
            delivered_qty=delivered_qty,
            ref_date=today,
        )

        days_late = 0
        if (
            canonical_status not in ("Delivered", "Cancelled")
            and exp_date is not None
            and exp_date < today
        ):
            days_late = (today - exp_date).days
        elif (
            canonical_status == "Delivered"
            and exp_date is not None
            and act_date is not None
            and act_date > exp_date
        ):
            days_late = (act_date - exp_date).days

        stale = is_po_stale(
            status=canonical_status,
            order_date=row["order_date"],
            vendor_update_at=row["vendor_update_at"],
            last_followup_at=row["last_followup_at"],
            ref_date=today,
        )

        erp_proj = row["project"]
        if erp_proj or row["project_code"]:
            pid, pname = split_project(erp_proj, row["project_code"])
            projects_map[pid] = pname
        else:
            pid, pname = None, None

        suppliers_set.add(row["vendor_name"])

        po_row = PoTrackingRow(
            po_number=row["po_number"],
            po_date=iso_date(row["order_date"]),
            project_id=pid,
            project_name=pname,
            supplier_name=row["vendor_name"],
            part_id=row["part_id"],
            part_name=row["part_name"],
            item_count=int(row["item_count"] or 0),
            ordered_qty=round(ordered_qty, 2),
            delivered_qty=round(delivered_qty, 2),
            pending_qty=round(pending_qty, 2),
            expected_delivery_date=iso_date(exp_date),
            actual_delivery_date=iso_date(act_date),
            days_late=days_late,
            status=canonical_status,
            vendor_status=row["vendor_status"],
            supplier_eta=iso_date(supplier_eta),
            tracking_number=row["tracking_number"],
            carrier=row["carrier"],
            last_followup_at=iso_datetime(row["last_followup_at"]),
            is_stale=stale,
        )
        parsed_records.append((po_row, erp_proj, row["parts_search"]))

    # Scope by supplier, project, and search for KPIs & charts (keep status filter for table)
    sup_filter = (supplier or "").strip().lower()
    needle = (search or "").strip().lower()
    scoped: list[PoTrackingRow] = []

    for po_row, erp_proj, parts_search in parsed_records:
        if sup_filter and po_row.supplier_name.strip().lower() != sup_filter:
            continue
        if not matches_project_filter(project, po_row.project_id, po_row.project_name, erp_proj):
            continue
        if needle:
            haystack = " ".join(
                filter(
                    None,
                    [
                        po_row.po_number,
                        po_row.supplier_name,
                        po_row.project_id,
                        po_row.project_name,
                        po_row.part_id,
                        po_row.part_name,
                        parts_search,
                        po_row.tracking_number,
                        po_row.carrier,
                    ],
                )
            ).lower()
            if needle not in haystack:
                continue
        scoped.append(po_row)

    # KPIs & charts over scoped POs
    week_end = today + timedelta(days=7)
    status_counts: dict[PoStatus, int] = {st: 0 for st in PO_STATUS_ORDER}
    supplier_risk: dict[str, dict[str, int]] = defaultdict(
        lambda: {"on_schedule": 0, "overdue": 0, "stale": 0}
    )

    open_pos = 0
    overdue_cnt = 0
    due_this_week = 0
    in_transit = 0
    on_schedule = 0
    stale_cnt = 0

    for r in scoped:
        status_counts[r.status] += 1
        if r.status in ("Delivered", "Cancelled"):
            continue

        open_pos += 1
        exp_d = date.fromisoformat(r.expected_delivery_date) if r.expected_delivery_date else None
        eta_d = date.fromisoformat(r.supplier_eta) if r.supplier_eta else None

        is_overdue = r.status == "Overdue" or (exp_d is not None and exp_d < today)
        if is_overdue:
            overdue_cnt += 1
        if exp_d is not None and today <= exp_d <= week_end:
            due_this_week += 1
        if r.tracking_number:
            in_transit += 1
        if r.is_stale:
            stale_cnt += 1

        is_on_schedule = (
            not is_overdue
            and (exp_d is None or exp_d >= today)
            and (eta_d is None or exp_d is None or eta_d <= exp_d)
        )
        if is_on_schedule:
            on_schedule += 1

        risk = supplier_risk[r.supplier_name]
        if is_overdue:
            risk["overdue"] += 1
        elif r.is_stale:
            risk["stale"] += 1
        else:
            risk["on_schedule"] += 1

    status_breakdown = [
        PoStatusBreakdownItem(status=st, count=status_counts[st])
        for st in PO_STATUS_ORDER
    ]

    supplier_risk_chart = [
        SupplierRiskItem(
            supplier_name=sup,
            on_schedule=vals["on_schedule"],
            overdue=vals["overdue"],
            stale=vals["stale"],
        )
        for sup, vals in sorted(
            supplier_risk.items(),
            key=lambda kv: (
                -(kv[1]["overdue"] + kv[1]["stale"] + kv[1]["on_schedule"]),
                -kv[1]["overdue"],
                kv[0],
            ),
        )
    ]

    # Table rows with optional status filter
    status_filter = (status or "").strip().lower()
    if status_filter == "overdue":
        # Same definition as the Overdue KPI: any open PO past its due date
        rows = [
            r
            for r in scoped
            if r.status not in ("Delivered", "Cancelled")
            and (
                r.status == "Overdue"
                or (
                    r.expected_delivery_date is not None
                    and date.fromisoformat(r.expected_delivery_date) < today
                )
            )
        ]
    elif status_filter:
        rows = [r for r in scoped if r.status.lower() == status_filter]
    else:
        rows = scoped

    return PoTrackingResponse(
        period_days=days,
        kpis=PoTrackingKpis(
            open_pos=open_pos,
            overdue=overdue_cnt,
            due_this_week=due_this_week,
            in_transit=in_transit,
            on_schedule=on_schedule,
            stale=stale_cnt,
        ),
        status_breakdown=status_breakdown,
        supplier_risk_chart=supplier_risk_chart,
        suppliers=sorted(suppliers_set),
        projects=[
            ProjectOption(project_id=pid, project_name=pname)
            for pid, pname in sorted(projects_map.items())
        ],
        rows=rows,
    )


def get_po_detail(
    conn: psycopg.Connection,
    po_number: str,
) -> PoDetailResponse | None:
    """Return full PO header, line items, and follow-up log for a single PO."""
    with conn.cursor() as cur:
        cur.execute("SELECT CURRENT_DATE AS today")
        today_row = cur.fetchone()
        today: date = today_row["today"] if today_row else date.today()

        cur.execute(
            """
            WITH latest_tracker AS (
                SELECT
                    pt.po_number,
                    pt.vendor_eta,
                    pt.vendor_status,
                    pt.tracking_number,
                    pt.courier_name,
                    pt.applied_at
                FROM scm.po_tracker pt
                WHERE pt.po_number = %s
                ORDER BY pt.applied_at DESC, pt.id DESC
                LIMIT 1
            )
            SELECT
                po.po_number,
                po.order_date,
                po.project,
                COALESCE(p.project_code, po.project_code) AS project_code,
                po.vendor_name,
                po.status,
                COALESCE(NULLIF(btrim(lt.vendor_status), ''), NULLIF(btrim(po.vendor_status), '')) AS vendor_status,
                COALESCE(po.vendor_update_at, lt.applied_at) AS vendor_update_at,
                po.expected_delivery_date,
                po.actual_delivery_date,
                COALESCE(po.vendor_eta, lt.vendor_eta) AS vendor_eta,
                COALESCE(NULLIF(btrim(po.tracking_number), ''), lt.tracking_number) AS tracking_number,
                COALESCE(NULLIF(btrim(po.courier_name), ''), lt.courier_name) AS courier_name
            FROM erp.scm_purchase_orders po
            LEFT JOIN erp.scm_projects p ON p.erp_name = po.project
            LEFT JOIN latest_tracker lt ON lt.po_number = po.po_number
            WHERE po.po_number = %s
            """,
            (po_number, po_number),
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
                COALESCE(NULLIF(btrim(uom), ''), 'EA') AS uom,
                COALESCE(qty, 0) AS qty,
                COALESCE(received_qty, 0) AS received_qty,
                schedule_date,
                actual_delivery_date
            FROM erp.scm_po_items
            WHERE po_number = %s
            ORDER BY idx ASC
            """,
            (po_number,),
        )
        line_rows = cur.fetchall()

        cur.execute(
            """
            SELECT
                id,
                subject,
                link_method,
                created_by,
                sent_at,
                created_at
            FROM scm.followups
            WHERE po_number = %s
            ORDER BY sent_at DESC, id DESC
            """,
            (po_number,),
        )
        followup_rows = cur.fetchall()

    lines: list[PoDetailLine] = []
    total_ordered = 0.0
    total_delivered = 0.0
    total_pending = 0.0
    for ln in line_rows:
        ordered = to_float(ln["qty"])
        delivered = to_float(ln["received_qty"])
        pending = max(0.0, ordered - delivered)
        total_ordered += ordered
        total_delivered += delivered
        total_pending += pending
        lines.append(
            PoDetailLine(
                line_no=int(ln["idx"]),
                part_id=ln["item_code"],
                part_name=ln["item_name"],
                uom=ln["uom"],
                ordered_qty=round(ordered, 2),
                delivered_qty=round(delivered, 2),
                pending_qty=round(pending, 2),
                expected_delivery_date=iso_date(ln["schedule_date"]),
                actual_delivery_date=iso_date(ln["actual_delivery_date"]),
            )
        )

    canonical_status = normalize_po_status(
        raw_status=po["status"],
        expected_delivery_date=po["expected_delivery_date"],
        actual_delivery_date=po["actual_delivery_date"],
        ordered_qty=total_ordered,
        delivered_qty=total_delivered,
        ref_date=today,
    )

    exp_date: date | None = po["expected_delivery_date"]
    act_date: date | None = po["actual_delivery_date"]
    days_late = 0
    if (
        canonical_status not in ("Delivered", "Cancelled")
        and exp_date is not None
        and exp_date < today
    ):
        days_late = (today - exp_date).days
    elif (
        canonical_status == "Delivered"
        and exp_date is not None
        and act_date is not None
        and act_date > exp_date
    ):
        days_late = (act_date - exp_date).days

    if po["project"] or po["project_code"]:
        pid, pname = split_project(po["project"], po["project_code"])
    else:
        pid, pname = None, None

    followups = [
        PoFollowupEntry(
            id=int(fu["id"]),
            note=fu["subject"] or "",
            channel=_map_followup_channel(fu["link_method"]),
            created_by=fu["created_by"] or "buyer",
            created_at=iso_datetime(fu["sent_at"] or fu["created_at"])
            or datetime.now(timezone.utc).isoformat(),
        )
        for fu in followup_rows
    ]

    return PoDetailResponse(
        po_number=po["po_number"],
        po_date=iso_date(po["order_date"]),
        project_id=pid,
        project_name=pname,
        supplier_name=po["vendor_name"],
        status=canonical_status,
        vendor_status=po["vendor_status"],
        vendor_update_at=iso_datetime(po["vendor_update_at"]),
        days_late=days_late,
        expected_delivery_date=iso_date(po["expected_delivery_date"]),
        actual_delivery_date=iso_date(po["actual_delivery_date"]),
        supplier_eta=iso_date(po["vendor_eta"]),
        tracking_number=po["tracking_number"],
        carrier=po["courier_name"],
        ordered_qty=round(total_ordered, 2),
        delivered_qty=round(total_delivered, 2),
        pending_qty=round(total_pending, 2),
        lines=lines,
        followups=followups,
    )


def create_po_followup(
    conn: psycopg.Connection,
    po_number: str,
    note: str,
    channel: str = "email",
) -> CreateFollowupResponse | None:
    """Insert a follow-up entry into scm.followups and update PO follow-up counters."""
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT po_number, project, vendor_email
            FROM erp.scm_purchase_orders
            WHERE po_number = %s
            """,
            (po_number,),
        )
        po = cur.fetchone()
        if po is None:
            return None

        msg_id = f"<followup-{po_number}-{uuid.uuid4().hex}@supplychain.local>"
        conv_id = f"conv-{po_number}"
        vendor_email = po["vendor_email"] or "supplier@supplychain.local"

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
            VALUES (%s, %s, %s, %s, %s, %s, now(), %s, 'buyer', 'buyer')
            RETURNING id, sent_at, created_by
            """,
            (
                po_number,
                po["project"],
                vendor_email,
                msg_id,
                conv_id,
                note,
                channel,
            ),
        )
        inserted = cur.fetchone()

        cur.execute(
            """
            UPDATE erp.scm_purchase_orders
            SET last_followup_at = now(),
                followup_count = COALESCE(followup_count, 0) + 1,
                updated_at = now(),
                updated_by = 'buyer'
            WHERE po_number = %s
            """,
            (po_number,),
        )
        conn.commit()

    return CreateFollowupResponse(
        id=int(inserted["id"]),
        po_number=po_number,
        note=note,
        channel=channel,
        created_by=inserted["created_by"] or "buyer",
        created_at=iso_datetime(inserted["sent_at"])
        or datetime.now(timezone.utc).isoformat(),
    )

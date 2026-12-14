"""Service logic for GET /api/overview."""

from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from typing import Any

import psycopg

from app.models import (
    AttentionItem,
    OverviewDeliveryRow,
    OverviewKpis,
    OverviewResponse,
    PoStatusTrendPoint,
    SupplierOpenPoSummary,
)
from app.services.allocation import allocate_pr_lines
from app.services.common import (
    iso_date,
    iso_datetime,
    is_po_stale,
    normalize_po_status,
    split_project,
    to_float,
)


def _map_work_item_category(check_kind: str) -> str:
    mapping = {
        "late_po_line": "Late PO",
        "due_soon_po": "Due Soon",
        "no_po": "Unordered PR",
        "draft_pending": "Draft Approval",
    }
    return mapping.get(check_kind, "Action Required")


def get_overview(conn: psycopg.Connection, days: int = 30) -> OverviewResponse:
    """Compute Supply Chain Overview KPIs, trends, alerts, deliveries, and supplier load."""
    with conn.cursor() as cur:
        cur.execute("SELECT CURRENT_DATE AS today")
        today_row = cur.fetchone()
        today: date = today_row["today"] if today_row else date.today()

        # Last updated timestamp from work_item_runs
        cur.execute(
            """
            SELECT MAX(COALESCE(finished_at, started_at)) AS last_run
            FROM scm.work_item_runs
            """
        )
        run_row = cur.fetchone()
        last_updated = (
            iso_datetime(run_row["last_run"])
            if run_row and run_row["last_run"]
            else datetime.now(timezone.utc).isoformat()
        )

        # Pending draft emails count
        cur.execute(
            "SELECT COUNT(*) AS cnt FROM scm.drafts WHERE status = 'pending_review'"
        )
        draft_emails_waiting = int((cur.fetchone() or {}).get("cnt", 0))

        # POs in period (with line count & qty aggregates)
        po_where = ""
        po_params: list[Any] = []
        if days > 0:
            po_where = "WHERE po.order_date >= CURRENT_DATE - make_interval(days => %s)"
            po_params.append(days)

        cur.execute(
            f"""
            SELECT
                po.po_number,
                po.vendor_name,
                po.order_date,
                po.expected_delivery_date,
                po.actual_delivery_date,
                po.status,
                po.last_followup_at,
                po.vendor_update_at,
                po.project,
                COALESCE(p.project_code, po.project_code) AS project_code,
                COUNT(poi.id) AS item_count,
                COALESCE(SUM(poi.qty), 0) AS ordered_qty,
                COALESCE(SUM(poi.received_qty), 0) AS delivered_qty
            FROM erp.scm_purchase_orders po
            LEFT JOIN erp.scm_po_items poi ON poi.po_number = po.po_number
            LEFT JOIN erp.scm_projects p ON p.erp_name = po.project
            {po_where}
            GROUP BY
                po.id, po.po_number, po.vendor_name, po.order_date,
                po.expected_delivery_date, po.actual_delivery_date, po.status,
                po.last_followup_at, po.vendor_update_at, po.project,
                p.project_code, po.project_code
            ORDER BY po.expected_delivery_date ASC, po.po_number ASC
            """,
            po_params,
        )
        po_rows = cur.fetchall()

        # Critical / high open work items for Needs Attention
        wi_where = "WHERE wi.status = 'open' AND wi.stage <> 'done' AND wi.severity IN ('critical', 'high')"
        wi_params: list[Any] = []
        if days > 0:
            wi_where += " AND COALESCE(po.order_date, wi.opened_on, wi.created_at::date) >= CURRENT_DATE - make_interval(days => %s)"
            wi_params.append(days)

        cur.execute(
            f"""
            SELECT
                wi.id,
                wi.check_kind,
                wi.severity,
                wi.title,
                wi.po_number,
                wi.pr_number,
                wi.source_ref,
                wi.facts
            FROM scm.work_items wi
            LEFT JOIN erp.scm_purchase_orders po ON po.po_number = wi.po_number
            {wi_where}
            ORDER BY
                CASE wi.severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 ELSE 3 END,
                wi.need_by ASC NULLS LAST,
                wi.created_at ASC
            LIMIT 8
            """,
            wi_params,
        )
        wi_rows = cur.fetchall()

        # Work order material bottlenecks
        cur.execute(
            """
            SELECT
                wo.wo_name,
                wo.project,
                wori.item_code,
                COALESCE(wori.item_name, wori.item_code) AS item_name,
                wori.required_qty,
                wori.transferred_qty,
                wori.available_qty_at_source,
                wori.available_qty_at_wip
            FROM erp.scm_wo_required_items wori
            JOIN erp.scm_work_orders wo ON wo.wo_name = wori.wo_name
            WHERE upper(btrim(wo.status)) NOT IN ('COMPLETED', 'CANCELLED', 'CANCELED')
              AND GREATEST(0, COALESCE(wori.required_qty, 0) - COALESCE(wori.transferred_qty, 0))
                  > (COALESCE(wori.available_qty_at_source, 0) + COALESCE(wori.available_qty_at_wip, 0))
            ORDER BY (
                GREATEST(0, COALESCE(wori.required_qty, 0) - COALESCE(wori.transferred_qty, 0))
                - (COALESCE(wori.available_qty_at_source, 0) + COALESCE(wori.available_qty_at_wip, 0))
            ) DESC
            LIMIT 5
            """
        )
        wo_bottleneck_rows = cur.fetchall()

    # Non-double-counting PR-to-PO allocation for Overview demand & coverage KPIs
    allocated_lines, _ = allocate_pr_lines(conn, days=days)
    pr_total_lines = len(allocated_lines)
    pr_covered_lines = sum(1 for ln in allocated_lines if ln.status == "Fully Covered")
    pr_to_po_coverage_pct = (
        round((pr_covered_lines / pr_total_lines) * 100.0, 1)
        if pr_total_lines > 0
        else 0.0
    )
    pending_demand_lines_list = [ln for ln in allocated_lines if ln.shortage_qty > 0]
    pending_demand_qty = round(
        sum(ln.shortage_qty for ln in pending_demand_lines_list), 2
    )
    pending_demand_lines = len(pending_demand_lines_list)
    pending_demand_projects = len({ln.project_id for ln in pending_demand_lines_list})

    # Process POs for KPIs, trend, deliveries, and supplier summary
    open_pos_count = 0
    due_this_week_count = 0
    overdue_count = 0
    week_end = today + timedelta(days=7)

    trend_buckets: dict[date, dict[str, int]] = defaultdict(
        lambda: {"delivered": 0, "delayed": 0, "pending": 0}
    )
    deliveries: list[OverviewDeliveryRow] = []
    supplier_stats: dict[str, dict[str, int]] = defaultdict(
        lambda: {"open_count": 0, "overdue_or_stale_count": 0}
    )

    for row in po_rows:
        ordered_qty = to_float(row["ordered_qty"])
        delivered_qty = to_float(row["delivered_qty"])
        exp_date: date | None = row["expected_delivery_date"]
        act_date: date | None = row["actual_delivery_date"]

        canonical_status = normalize_po_status(
            raw_status=row["status"],
            expected_delivery_date=exp_date,
            actual_delivery_date=act_date,
            ordered_qty=ordered_qty,
            delivered_qty=delivered_qty,
            ref_date=today,
        )

        if canonical_status == "Cancelled":
            continue

        # Weekly trend bucket keyed by Monday of expected_delivery_date
        if exp_date is not None:
            week_start = exp_date - timedelta(days=exp_date.weekday())
            if canonical_status == "Delivered":
                if act_date is not None and act_date > exp_date:
                    trend_buckets[week_start]["delayed"] += 1
                else:
                    trend_buckets[week_start]["delivered"] += 1
            elif canonical_status == "Overdue" or exp_date < today:
                trend_buckets[week_start]["delayed"] += 1
            else:
                trend_buckets[week_start]["pending"] += 1

        if canonical_status == "Delivered":
            continue

        open_pos_count += 1
        days_late = (
            max(0, (today - exp_date).days)
            if exp_date is not None and exp_date < today
            else 0
        )
        is_overdue = canonical_status == "Overdue" or days_late > 0
        if is_overdue:
            overdue_count += 1
        if exp_date is not None and today <= exp_date <= week_end:
            due_this_week_count += 1

        stale = is_po_stale(
            status=canonical_status,
            order_date=row["order_date"],
            vendor_update_at=row["vendor_update_at"],
            last_followup_at=row["last_followup_at"],
            ref_date=today,
        )

        supplier_name = row["vendor_name"]
        supplier_stats[supplier_name]["open_count"] += 1
        if is_overdue or stale:
            supplier_stats[supplier_name]["overdue_or_stale_count"] += 1

        proj_id, proj_name = split_project(row["project"], row["project_code"])
        deliveries.append(
            OverviewDeliveryRow(
                po_number=row["po_number"],
                project_code=proj_id if row["project"] or row["project_code"] else None,
                project_name=proj_name if row["project"] or row["project_code"] else None,
                supplier_name=supplier_name,
                status="Overdue" if (is_overdue and canonical_status != "Partially Delivered") else canonical_status,
                due_date=iso_date(exp_date),
                days_late=days_late,
                item_count=int(row["item_count"] or 0),
                last_followup_at=iso_datetime(row["last_followup_at"]),
            )
        )

    deliveries.sort(
        key=lambda d: (-d.days_late, d.due_date or "9999-12-31", d.po_number)
    )

    po_status_trend = [
        PoStatusTrendPoint(
            week_label=wk.strftime("%b %d"),
            week_start=wk.isoformat(),
            delivered=counts["delivered"],
            delayed=counts["delayed"],
            pending=counts["pending"],
        )
        for wk, counts in sorted(trend_buckets.items())
    ]

    # Combine work items + WO bottlenecks into Needs Attention
    needs_attention: list[AttentionItem] = []
    for row in wi_rows:
        facts = row["facts"] or {}
        if row["po_number"]:
            ref_type = "po"
            ref_id = row["po_number"]
        elif row["pr_number"]:
            ref_type = "pr"
            ref_id = row["pr_number"]
        else:
            ref_type = "part"
            ref_id = str(facts.get("part_id") or row["source_ref"])

        sev = row["severity"] if row["severity"] in ("critical", "high", "medium") else "medium"
        needs_attention.append(
            AttentionItem(
                id=str(row["id"]),
                title=row["title"],
                category=_map_work_item_category(row["check_kind"]),
                severity=sev,
                reference_type=ref_type,
                reference_id=ref_id,
            )
        )

    for row in wo_bottleneck_rows:
        gap = to_float(row["required_qty"]) - to_float(row["transferred_qty"]) - (
            to_float(row["available_qty_at_source"]) + to_float(row["available_qty_at_wip"])
        )
        needs_attention.append(
            AttentionItem(
                id=f"wo-{row['wo_name']}-{row['item_code']}",
                title=f"{row['wo_name']}: {row['item_name']} short {gap:g} units",
                category="WO Bottleneck",
                severity="high",
                reference_type="part",
                reference_id=row["item_code"],
            )
        )

    severity_rank = {"critical": 1, "high": 2, "medium": 3}
    needs_attention.sort(key=lambda item: severity_rank.get(item.severity, 9))

    open_pos_by_supplier = [
        SupplierOpenPoSummary(
            supplier_name=sup,
            open_count=stats["open_count"],
            overdue_or_stale_count=stats["overdue_or_stale_count"],
            on_track_count=max(0, stats["open_count"] - stats["overdue_or_stale_count"]),
        )
        for sup, stats in sorted(
            supplier_stats.items(),
            key=lambda kv: (-kv[1]["open_count"], -kv[1]["overdue_or_stale_count"], kv[0]),
        )
    ]

    return OverviewResponse(
        period_days=days,
        last_updated=last_updated or datetime.now(timezone.utc).isoformat(),
        kpis=OverviewKpis(
            open_pos=open_pos_count,
            due_this_week=due_this_week_count,
            overdue=overdue_count,
            pending_demand_qty=pending_demand_qty,
            pending_demand_lines=pending_demand_lines,
            pending_demand_projects=pending_demand_projects,
            pr_to_po_coverage_pct=pr_to_po_coverage_pct,
            pr_covered_lines=pr_covered_lines,
            pr_total_lines=pr_total_lines,
        ),
        po_status_trend=po_status_trend,
        needs_attention=needs_attention[:10],
        draft_emails_waiting=draft_emails_waiting,
        deliveries=deliveries,
        open_pos_by_supplier=open_pos_by_supplier,
    )

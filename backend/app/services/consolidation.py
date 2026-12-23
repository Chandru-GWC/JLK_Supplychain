"""Service logic for GET /api/consolidation."""

from __future__ import annotations

from collections import defaultdict
from datetime import date
from typing import Any

import psycopg

from app.models import (
    ConsolidationKpis,
    ConsolidationOutcomeSlice,
    ConsolidationPoLineRow,
    ConsolidationProjectRow,
    ConsolidationResponse,
    DeliveryOutcome,
    ProjectOption,
    ProjectPerformanceBar,
)
from app.services.common import (
    iso_date,
    matches_project_filter,
    split_project,
    to_float,
)

OUTCOME_ORDER: tuple[DeliveryOutcome, ...] = (
    "Delivered On Time",
    "Delivered Late",
    "Partially Delivered",
    "Pending",
    "Overdue",
)


def _classify_line(
    po_status: str,
    ordered_qty: float,
    delivered_qty: float,
    expected_date: date | None,
    actual_date: date | None,
    today: date,
) -> tuple[DeliveryOutcome, int]:
    """
    Strict delivery outcome classification:
    A line is 'Delivered On Time' or 'Delivered Late' ONLY when
    delivered_qty >= ordered_qty AND actual_delivery_date is present.
    """
    if ordered_qty > 0 and delivered_qty >= ordered_qty and actual_date is not None:
        if expected_date is None or actual_date <= expected_date:
            return "Delivered On Time", 0
        return "Delivered Late", max(0, (actual_date - expected_date).days)

    if 0 < delivered_qty < ordered_qty:
        delay = (
            max(0, (today - expected_date).days)
            if expected_date is not None and expected_date < today
            else 0
        )
        return "Partially Delivered", delay

    if po_status.upper() == "OVERDUE" or (
        expected_date is not None and expected_date < today
    ):
        delay = max(0, (today - expected_date).days) if expected_date is not None else 0
        return "Overdue", delay

    return "Pending", 0


def _is_past_due(line: ConsolidationPoLineRow) -> bool:
    """An open line past its due date, including a partial receipt."""
    return line.outcome == "Overdue" or (
        line.outcome == "Partially Delivered" and line.delay_days > 0
    )


def get_consolidation(
    conn: psycopg.Connection,
    days: int = 365,
    project: str | None = None,
    status: str | None = None,
    search: str | None = None,
) -> ConsolidationResponse:
    """Compute delivery outcome consolidation across projects and PO lines."""
    with conn.cursor() as cur:
        cur.execute("SELECT CURRENT_DATE AS today")
        today_row = cur.fetchone()
        today: date = today_row["today"] if today_row else date.today()

        where_clauses = ["upper(btrim(po.status)) NOT IN ('CANCELLED', 'CANCELED')"]
        params: list[Any] = []
        if days > 0:
            where_clauses.append(
                "po.order_date >= CURRENT_DATE - make_interval(days => %s)"
            )
            params.append(days)

        where_sql = f"WHERE {' AND '.join(where_clauses)}"

        cur.execute(
            f"""
            SELECT
                poi.po_number,
                po.order_date,
                po.status AS po_status,
                po.vendor_name,
                COALESCE(NULLIF(btrim(poi.project), ''), po.project) AS erp_project,
                COALESCE(p.project_code, po.project_code) AS project_code,
                poi.item_code,
                COALESCE(poi.item_name, poi.item_code) AS item_name,
                COALESCE(poi.qty, 0) AS ordered_qty,
                COALESCE(poi.received_qty, 0) AS delivered_qty,
                COALESCE(poi.schedule_date, po.expected_delivery_date) AS expected_delivery_date,
                COALESCE(poi.actual_delivery_date, po.actual_delivery_date) AS actual_delivery_date
            FROM erp.scm_po_items poi
            JOIN erp.scm_purchase_orders po ON po.po_number = poi.po_number
            LEFT JOIN erp.scm_projects p
                ON p.erp_name = COALESCE(NULLIF(btrim(poi.project), ''), po.project)
            {where_sql}
            ORDER BY po.order_date DESC, poi.po_number DESC, poi.idx ASC
            """,
            params,
        )
        raw_lines = cur.fetchall()

    projects_map: dict[str, str] = {}
    parsed_lines: list[tuple[ConsolidationPoLineRow, str | None]] = []

    for row in raw_lines:
        erp_proj = row["erp_project"]
        pid, pname = split_project(erp_proj, row["project_code"])
        projects_map[pid] = pname

        ordered = to_float(row["ordered_qty"])
        delivered = to_float(row["delivered_qty"])
        pending = max(0.0, ordered - delivered)
        exp_d: date | None = row["expected_delivery_date"]
        act_d: date | None = row["actual_delivery_date"]

        outcome, delay_days = _classify_line(
            po_status=row["po_status"] or "CREATED",
            ordered_qty=ordered,
            delivered_qty=delivered,
            expected_date=exp_d,
            actual_date=act_d,
            today=today,
        )

        # Clear actual_delivery_date display if not fully delivered per strict rule?
        # Keep raw actual_delivery_date for partial receipts visibility in table, while
        # outcome remains strictly 'Partially Delivered'.
        line_obj = ConsolidationPoLineRow(
            po_number=row["po_number"],
            po_date=iso_date(row["order_date"]),
            project_id=pid,
            project_name=pname,
            supplier_name=row["vendor_name"],
            part_id=row["item_code"],
            part_name=row["item_name"],
            ordered_qty=round(ordered, 2),
            delivered_qty=round(delivered, 2),
            pending_qty=round(pending, 2),
            expected_delivery_date=iso_date(exp_d),
            actual_delivery_date=iso_date(act_d),
            delay_days=delay_days,
            outcome=outcome,
        )
        parsed_lines.append((line_obj, erp_proj))

    # Scope by project and search
    needle = (search or "").strip().lower()
    scoped_lines: list[ConsolidationPoLineRow] = []
    for ln, erp_proj in parsed_lines:
        if not matches_project_filter(project, ln.project_id, ln.project_name, erp_proj):
            continue
        if needle:
            haystack = " ".join(
                [
                    ln.po_number,
                    ln.project_id,
                    ln.project_name,
                    ln.supplier_name,
                    ln.part_id,
                    ln.part_name,
                ]
            ).lower()
            if needle not in haystack:
                continue
        scoped_lines.append(ln)

    # KPIs and outcome breakdown
    total_ordered = round(sum(ln.ordered_qty for ln in scoped_lines), 2)
    total_delivered = round(sum(ln.delivered_qty for ln in scoped_lines), 2)
    total_pending = round(sum(ln.pending_qty for ln in scoped_lines), 2)
    total_overdue_count = sum(1 for ln in scoped_lines if _is_past_due(ln))

    on_time_count = sum(1 for ln in scoped_lines if ln.outcome == "Delivered On Time")
    late_delivered_count = sum(
        1 for ln in scoped_lines if ln.outcome == "Delivered Late"
    )
    completed_and_overdue = on_time_count + late_delivered_count + total_overdue_count
    on_time_pct = (
        round((on_time_count / completed_and_overdue) * 100.0, 1)
        if completed_and_overdue > 0
        else 0.0
    )

    outcome_counts: dict[DeliveryOutcome, int] = {o: 0 for o in OUTCOME_ORDER}
    outcome_qtys: dict[DeliveryOutcome, float] = {o: 0.0 for o in OUTCOME_ORDER}
    for ln in scoped_lines:
        outcome_counts[ln.outcome] += 1
        outcome_qtys[ln.outcome] += ln.ordered_qty

    outcome_breakdown = [
        ConsolidationOutcomeSlice(
            outcome=o,
            count=outcome_counts[o],
            qty=round(outcome_qtys[o], 2),
        )
        for o in OUTCOME_ORDER
    ]

    # Project aggregations
    proj_buckets: dict[str, dict[str, Any]] = defaultdict(
        lambda: {
            "project_name": "",
            "pos": set(),
            "overdue_pos": set(),
            "ordered": 0.0,
            "delivered": 0.0,
            "pending": 0.0,
            "on_time": 0,
            "late_or_overdue": 0,
            "pending_or_partial": 0,
            "delays": [],
        }
    )

    for ln in scoped_lines:
        b = proj_buckets[ln.project_id]
        b["project_name"] = ln.project_name
        b["pos"].add(ln.po_number)
        b["ordered"] += ln.ordered_qty
        b["delivered"] += ln.delivered_qty
        b["pending"] += ln.pending_qty

        if ln.outcome == "Delivered On Time":
            b["on_time"] += 1
        elif ln.outcome == "Delivered Late" or _is_past_due(ln):
            b["late_or_overdue"] += 1
            if _is_past_due(ln):
                b["overdue_pos"].add(ln.po_number)
        else:
            b["pending_or_partial"] += 1

        if ln.delay_days > 0:
            b["delays"].append(ln.delay_days)

    by_project: list[ConsolidationProjectRow] = []
    project_performance_chart: list[ProjectPerformanceBar] = []

    for pid, b in proj_buckets.items():
        denom = b["on_time"] + b["late_or_overdue"]
        proj_on_time_pct = (
            round((b["on_time"] / denom) * 100.0, 1) if denom > 0 else 0.0
        )
        delays: list[int] = b["delays"]
        avg_delay = round(sum(delays) / len(delays), 1) if delays else 0.0
        max_delay = max(delays) if delays else 0
        overdue_pos_cnt = len(b["overdue_pos"])

        if overdue_pos_cnt > 0 or max_delay > 5 or (denom > 0 and proj_on_time_pct < 70.0):
            delay_status = "Delayed"
        elif avg_delay > 0 or (denom > 0 and proj_on_time_pct < 90.0):
            delay_status = "At Risk"
        else:
            delay_status = "On Track"

        by_project.append(
            ConsolidationProjectRow(
                project_id=pid,
                project_name=b["project_name"],
                total_pos=len(b["pos"]),
                total_ordered_qty=round(b["ordered"], 2),
                total_delivered_qty=round(b["delivered"], 2),
                total_pending_qty=round(b["pending"], 2),
                overdue_pos=overdue_pos_cnt,
                on_time_pct=proj_on_time_pct,
                avg_delay_days=avg_delay,
                max_delay_days=max_delay,
                delay_status=delay_status,
            )
        )
        project_performance_chart.append(
            ProjectPerformanceBar(
                project_id=pid,
                project_name=b["project_name"],
                on_time=b["on_time"],
                late_or_overdue=b["late_or_overdue"],
                pending_or_partial=b["pending_or_partial"],
                on_time_pct=proj_on_time_pct,
            )
        )

    by_project.sort(key=lambda r: (-r.overdue_pos, -r.max_delay_days, r.project_id))
    project_performance_chart.sort(
        key=lambda r: (-(r.late_or_overdue + r.on_time + r.pending_or_partial), r.project_id)
    )

    status_filter = (status or "").strip().lower()
    by_product_po = (
        [ln for ln in scoped_lines if ln.outcome.lower() == status_filter]
        if status_filter
        else scoped_lines
    )
    if status_filter:
        matching = {ln.project_id for ln in by_product_po}
        by_project = [row for row in by_project if row.project_id in matching]

    return ConsolidationResponse(
        period_days=days,
        kpis=ConsolidationKpis(
            total_ordered_qty=total_ordered,
            total_delivered_qty=total_delivered,
            total_pending_qty=total_pending,
            total_overdue_count=total_overdue_count,
            on_time_delivery_pct=on_time_pct,
        ),
        outcome_breakdown=outcome_breakdown,
        project_performance_chart=project_performance_chart,
        projects=[
            ProjectOption(project_id=pid, project_name=pname)
            for pid, pname in sorted(projects_map.items())
        ],
        by_project=by_project,
        by_product_po=by_product_po,
    )

"""Non-double-counting waterfall inventory and PO allocator for PR-to-PO checks."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from datetime import date
from typing import Any

import psycopg

from app.models import MaterialAvailabilityStatus
from app.services.common import ERP_PRIORITY_RANK, iso_date, split_project, to_float


@dataclass
class AllocatedPrLine:
    pr_item_id: int
    pr_id: int
    pr_number: str
    pr_date: str | None
    schedule_date: date | None
    erp_project: str
    project_id: str
    project_name: str
    item_key: str
    part_id: str
    part_name: str
    uom: str
    total_required_qty: float
    wip_stock_qty: float
    rm_stock_qty: float
    open_po_qty: float
    available_qty: float
    shortage_qty: float
    coverage_pct: float
    status: MaterialAvailabilityStatus


@dataclass
class _PoPoolEntry:
    id: int
    po_number: str
    item_key: str
    material_request: str
    project: str
    uom: str
    open_remaining: float
    received_qty: float


def compute_status(
    total_required: float,
    available: float,
    shortage: float,
) -> MaterialAvailabilityStatus:
    """Compute material coverage status from allocated quantities."""
    if shortage <= 1e-9 or total_required <= 0:
        return "Fully Covered"
    if available > 1e-9:
        return "Partially Covered"
    return "Short"


def allocate_pr_lines(
    conn: psycopg.Connection,
    days: int = 30,
) -> tuple[list[AllocatedPrLine], dict[str, int]]:
    """
    Run the non-double-counting waterfall allocator across all PR lines.

    Every line competes for the same stock and PO quantity; `days` only limits
    which lines are returned, so a line's coverage does not depend on the window.

    Returns:
      - list of AllocatedPrLine in deterministic priority order
      - dict mapping project_id -> open/total work order count
    """
    with conn.cursor() as cur:
        # 1. Fetch all PR lines, flagging those inside the requested period
        cur.execute(
            """
            SELECT
                pri.id AS pr_item_id,
                pri.pr_id,
                pr.pr_number,
                pr.transaction_date,
                pr.schedule_date,
                pr.status AS pr_status,
                COALESCE(NULLIF(btrim(pri.erp_project), ''), pr.project_name) AS erp_project,
                p.project_code,
                p.erp_priority,
                pp.position AS priority_position,
                pri.part_name,
                pri.part_number,
                pri.item_key,
                pri.quantity_requested,
                pri.quantity_ordered,
                pri.status AS pr_item_status,
                (
                    %(days)s = 0
                    OR COALESCE(pr.transaction_date, pr.created_at::date)
                        >= CURRENT_DATE - make_interval(days => %(days)s)
                ) AS in_window
            FROM erp.scm_pr_items pri
            JOIN erp.scm_purchase_requisitions pr ON pr.id = pri.pr_id
            LEFT JOIN erp.scm_projects p
                ON p.erp_name = COALESCE(NULLIF(btrim(pri.erp_project), ''), pr.project_name)
            LEFT JOIN scm.project_priorities pp
                ON pp.project = COALESCE(NULLIF(btrim(pri.erp_project), ''), pr.project_name)
            """,
            {"days": days},
        )
        raw_pr_lines = cur.fetchall()

        # 2. Fetch warehouse stock grouped by item_key and warehouse_type
        cur.execute(
            """
            SELECT
                upper(btrim(item_code)) AS item_key,
                upper(btrim(warehouse_type)) AS wh_type,
                COALESCE(SUM(GREATEST(0, available_qty)), 0) AS avail
            FROM erp.scm_warehouse_stock
            GROUP BY upper(btrim(item_code)), upper(btrim(warehouse_type))
            """
        )
        wh_rows = cur.fetchall()

        # 3. Fetch WO required items (non-cancelled/non-completed WOs)
        cur.execute(
            """
            SELECT
                wo.project,
                wori.item_key,
                COALESCE(SUM(GREATEST(0, wori.available_qty_at_wip)), 0) AS wip_avail
            FROM erp.scm_wo_required_items wori
            JOIN erp.scm_work_orders wo ON wo.wo_name = wori.wo_name
            WHERE upper(btrim(wo.status)) NOT IN ('CANCELLED', 'CANCELED')
            GROUP BY wo.project, wori.item_key
            """
        )
        wo_wip_rows = cur.fetchall()

        # 4. Fetch work order counts by project
        cur.execute(
            """
            SELECT
                wo.project,
                p.project_code,
                COUNT(*) AS wo_count
            FROM erp.scm_work_orders wo
            LEFT JOIN erp.scm_projects p ON p.erp_name = wo.project
            GROUP BY wo.project, p.project_code
            """
        )
        wo_count_rows = cur.fetchall()

        # 5. Fetch PO items that were actually ordered (not draft or cancelled)
        cur.execute(
            """
            SELECT
                poi.id,
                poi.po_number,
                poi.item_key,
                COALESCE(btrim(poi.material_request), '') AS material_request,
                COALESCE(NULLIF(btrim(poi.project), ''), po.project, '') AS project,
                COALESCE(NULLIF(btrim(poi.uom), ''), 'EA') AS uom,
                GREATEST(0, COALESCE(poi.qty, 0) - COALESCE(poi.received_qty, 0)) AS open_qty,
                GREATEST(0, COALESCE(poi.received_qty, 0)) AS received_qty,
                upper(btrim(po.status)) AS po_status
            FROM erp.scm_po_items poi
            JOIN erp.scm_purchase_orders po ON po.po_number = poi.po_number
            WHERE upper(btrim(po.status)) NOT IN ('CANCELLED', 'CANCELED', 'DRAFT')
            ORDER BY po.order_date ASC, poi.po_number ASC, poi.idx ASC
            """
        )
        po_rows = cur.fetchall()

    # Build WO count map keyed by project_id
    wo_counts: dict[str, int] = defaultdict(int)
    for row in wo_count_rows:
        pid, _ = split_project(row["project"], row["project_code"])
        wo_counts[pid] += int(row["wo_count"] or 0)

    # Build shared stock pools by item_key
    wip_pool: dict[str, float] = defaultdict(float)
    rm_pool: dict[str, float] = defaultdict(float)
    for row in wh_rows:
        ikey = row["item_key"]
        avail = to_float(row["avail"])
        if row["wh_type"] == "WIP":
            wip_pool[ikey] += avail
        else:
            rm_pool[ikey] += avail

    # Project-specific WO WIP hints (still bounded by shared wip_pool to prevent double counting)
    wo_wip_by_proj_item: dict[tuple[str, str], float] = {}
    for row in wo_wip_rows:
        proj = (row["project"] or "").strip()
        ikey = row["item_key"]
        avail = to_float(row["wip_avail"])
        wo_wip_by_proj_item[(proj, ikey)] = avail
        # If WO WIP exists in an environment where warehouse_stock lacked WIP row, seed wip_pool
        if ikey not in wip_pool and avail > 0:
            wip_pool[ikey] = avail

    # Build PO pools by item_key
    po_entries_by_item: dict[str, list[_PoPoolEntry]] = defaultdict(list)
    uom_by_item: dict[str, str] = {}
    delivered_by_pr_item: dict[tuple[str, str], float] = defaultdict(float)

    for row in po_rows:
        ikey = row["item_key"]
        uom = row["uom"] or "EA"
        uom_by_item.setdefault(ikey, uom)
        mr = row["material_request"]
        received = to_float(row["received_qty"])
        if mr and received > 0:
            delivered_by_pr_item[(mr, ikey)] += received

        open_qty = to_float(row["open_qty"])
        if open_qty > 0 and row["po_status"] != "DELIVERED":
            po_entries_by_item[ikey].append(
                _PoPoolEntry(
                    id=int(row["id"]),
                    po_number=row["po_number"],
                    item_key=ikey,
                    material_request=mr,
                    project=row["project"],
                    uom=uom,
                    open_remaining=open_qty,
                    received_qty=received,
                )
            )

    # Deterministic priority order:
    # scm.project_priorities.position, erp.scm_projects.erp_priority,
    # schedule_date, transaction_date, pr_id, pr_item_id
    def sort_key(r: dict[str, Any]) -> tuple[Any, ...]:
        pos = r["priority_position"]
        pos_key = int(pos) if pos is not None else 999999
        erp_pri = ERP_PRIORITY_RANK.get((r["erp_priority"] or "").strip().upper(), 99)
        sched = r["schedule_date"] or date(9999, 12, 31)
        tx = r["transaction_date"] or date(9999, 12, 31)
        return (pos_key, erp_pri, sched, tx, int(r["pr_id"]), int(r["pr_item_id"]))

    sorted_pr_lines = sorted(raw_pr_lines, key=sort_key)

    allocated: list[AllocatedPrLine] = []

    for row in sorted_pr_lines:
        ikey: str = row["item_key"]
        pr_number: str = row["pr_number"]
        erp_project: str = (row["erp_project"] or "").strip()
        project_id, project_name = split_project(erp_project, row["project_code"])
        required = to_float(row["quantity_requested"])
        need = required

        pr_status = (row["pr_status"] or "").strip().upper()
        item_status = (row["pr_item_status"] or "").strip().upper()
        is_completed = pr_status == "COMPLETED" or item_status == "COMPLETED"

        wip_alloc = 0.0
        rm_alloc = 0.0
        po_alloc = 0.0

        # Step 1a: Already-delivered qty on POs linked directly via material_request
        already_delivered = delivered_by_pr_item.get((pr_number, ikey), 0.0)
        if already_delivered > 0 and need > 0:
            take = min(need, already_delivered)
            delivered_by_pr_item[(pr_number, ikey)] -= take
            po_alloc += take
            need -= take

        # Step 1b: Project/PR-specific open PO qty
        item_po_entries = po_entries_by_item.get(ikey, [])
        if need > 0 and not is_completed:
            # First exact material_request match
            for entry in item_po_entries:
                if need <= 0:
                    break
                if entry.open_remaining > 0 and entry.material_request == pr_number:
                    take = min(need, entry.open_remaining)
                    entry.open_remaining -= take
                    po_alloc += take
                    need -= take

        if need > 0 and not is_completed:
            # Next project-level open POs not tied to a different PR
            for entry in item_po_entries:
                if need <= 0:
                    break
                if (
                    entry.open_remaining > 0
                    and not entry.material_request
                    and entry.project == erp_project
                ):
                    take = min(need, entry.open_remaining)
                    entry.open_remaining -= take
                    po_alloc += take
                    need -= take

        # Completed PR lines are already satisfied and must not drain active pools
        if is_completed and need > 0:
            po_alloc += need
            need = 0.0

        # Step 1c: Project WO WIP qty (drawn from shared WIP pool so WIP is never double-counted)
        if need > 0:
            proj_wo_wip = wo_wip_by_proj_item.get((erp_project, ikey), 0.0)
            avail_wip = wip_pool.get(ikey, 0.0)
            if proj_wo_wip > 0 and avail_wip > 0:
                take = min(need, proj_wo_wip, avail_wip)
                wip_pool[ikey] -= take
                wo_wip_by_proj_item[(erp_project, ikey)] -= take
                wip_alloc += take
                need -= take

        # Step 2: Shared unallocated pool (remaining WIP + RM + untagged open POs)
        if need > 0:
            avail_wip = wip_pool.get(ikey, 0.0)
            if avail_wip > 0:
                take = min(need, avail_wip)
                wip_pool[ikey] -= take
                wip_alloc += take
                need -= take

        if need > 0:
            avail_rm = rm_pool.get(ikey, 0.0)
            if avail_rm > 0:
                take = min(need, avail_rm)
                rm_pool[ikey] -= take
                rm_alloc += take
                need -= take

        if need > 0:
            for entry in item_po_entries:
                if need <= 0:
                    break
                if (
                    entry.open_remaining > 0
                    and not entry.material_request
                    and not entry.project
                ):
                    take = min(need, entry.open_remaining)
                    entry.open_remaining -= take
                    po_alloc += take
                    need -= take

        shortage = max(0.0, round(need, 4))
        available = round(wip_alloc + rm_alloc + po_alloc, 4)
        coverage_pct = (
            round(min(100.0, ((required - shortage) / required) * 100.0), 1)
            if required > 0
            else 100.0
        )
        status = compute_status(required, available, shortage)
        part_id = (row["part_number"] or ikey).strip()

        if not row["in_window"]:
            continue

        allocated.append(
            AllocatedPrLine(
                pr_item_id=int(row["pr_item_id"]),
                pr_id=int(row["pr_id"]),
                pr_number=pr_number,
                pr_date=iso_date(row["transaction_date"]),
                schedule_date=row["schedule_date"],
                erp_project=erp_project,
                project_id=project_id,
                project_name=project_name,
                item_key=ikey,
                part_id=part_id,
                part_name=row["part_name"],
                uom=uom_by_item.get(ikey, "EA"),
                total_required_qty=round(required, 4),
                wip_stock_qty=round(wip_alloc, 4),
                rm_stock_qty=round(rm_alloc, 4),
                open_po_qty=round(po_alloc, 4),
                available_qty=available,
                shortage_qty=shortage,
                coverage_pct=coverage_pct,
                status=status,
            )
        )

    return allocated, wo_counts

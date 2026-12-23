"""Service logic for GET /api/pr-to-po."""

from __future__ import annotations

from collections import defaultdict

import psycopg

from app.models import (
    ProjectOption,
    PrToPoCoverageSlice,
    PrToPoKpis,
    PrToPoLine,
    PrToPoProjectShortage,
    PrToPoResponse,
    PrToPoView,
)
from app.services.allocation import AllocatedPrLine, allocate_pr_lines, compute_status
from app.services.common import matches_project_filter


def _build_rows(
    lines: list[AllocatedPrLine],
    view: PrToPoView,
    wo_counts: dict[str, int],
) -> list[PrToPoLine]:
    if view == "by_requisition":
        return [
            PrToPoLine(
                id=f"{ln.pr_number}::{ln.pr_item_id}",
                pr_number=ln.pr_number,
                pr_date=ln.pr_date,
                project_id=ln.project_id,
                project_name=ln.project_name,
                part_id=ln.part_id,
                part_name=ln.part_name,
                uom=ln.uom,
                total_required_qty=round(ln.total_required_qty, 2),
                available_qty=round(ln.available_qty, 2),
                wip_stock_qty=round(ln.wip_stock_qty, 2),
                rm_stock_qty=round(ln.rm_stock_qty, 2),
                open_po_qty=round(ln.open_po_qty, 2),
                shortage_qty=round(ln.shortage_qty, 2),
                coverage_pct=ln.coverage_pct,
                status=ln.status,
                line_count=1,
            )
            for ln in lines
        ]

    if view == "by_project":
        grouped_proj: dict[str, dict] = {}
        for ln in lines:
            bucket = grouped_proj.setdefault(
                ln.project_id,
                {
                    "project_id": ln.project_id,
                    "project_name": ln.project_name,
                    "req": 0.0,
                    "wip": 0.0,
                    "rm": 0.0,
                    "po": 0.0,
                    "short": 0.0,
                    "line_count": 0,
                },
            )
            bucket["req"] += ln.total_required_qty
            bucket["wip"] += ln.wip_stock_qty
            bucket["rm"] += ln.rm_stock_qty
            bucket["po"] += ln.open_po_qty
            bucket["short"] += ln.shortage_qty
            bucket["line_count"] += 1

        rows: list[PrToPoLine] = []
        for pid, b in grouped_proj.items():
            req = round(b["req"], 2)
            wip = round(b["wip"], 2)
            rm = round(b["rm"], 2)
            po = round(b["po"], 2)
            avail = round(wip + rm + po, 2)
            short = round(b["short"], 2)
            cov = round(min(100.0, ((req - short) / req) * 100.0), 1) if req > 0 else 100.0
            rows.append(
                PrToPoLine(
                    id=pid,
                    pr_number=None,
                    pr_date=None,
                    project_id=pid,
                    project_name=b["project_name"],
                    part_id="",
                    part_name="",
                    uom="",
                    total_required_qty=req,
                    available_qty=avail,
                    wip_stock_qty=wip,
                    rm_stock_qty=rm,
                    open_po_qty=po,
                    shortage_qty=short,
                    coverage_pct=cov,
                    status=compute_status(req, avail, short),
                    work_order_count=wo_counts.get(pid, 0),
                    line_count=b["line_count"],
                )
            )
        rows.sort(key=lambda r: (-r.shortage_qty, r.project_id))
        return rows

    # Default: by_project_part
    grouped_pp: dict[tuple[str, str], dict] = {}
    for ln in lines:
        key = (ln.project_id, ln.item_key)
        bucket = grouped_pp.setdefault(
            key,
            {
                "project_id": ln.project_id,
                "project_name": ln.project_name,
                "part_id": ln.part_id,
                "part_name": ln.part_name,
                "uom": ln.uom,
                "req": 0.0,
                "wip": 0.0,
                "rm": 0.0,
                "po": 0.0,
                "short": 0.0,
                "line_count": 0,
            },
        )
        bucket["req"] += ln.total_required_qty
        bucket["wip"] += ln.wip_stock_qty
        bucket["rm"] += ln.rm_stock_qty
        bucket["po"] += ln.open_po_qty
        bucket["short"] += ln.shortage_qty
        bucket["line_count"] += 1

    rows_pp: list[PrToPoLine] = []
    for (pid, ikey), b in grouped_pp.items():
        req = round(b["req"], 2)
        wip = round(b["wip"], 2)
        rm = round(b["rm"], 2)
        po = round(b["po"], 2)
        avail = round(wip + rm + po, 2)
        short = round(b["short"], 2)
        cov = round(min(100.0, ((req - short) / req) * 100.0), 1) if req > 0 else 100.0
        rows_pp.append(
            PrToPoLine(
                id=f"{pid}::{ikey}",
                pr_number=None,
                pr_date=None,
                project_id=pid,
                project_name=b["project_name"],
                part_id=b["part_id"],
                part_name=b["part_name"],
                uom=b["uom"],
                total_required_qty=req,
                available_qty=avail,
                wip_stock_qty=wip,
                rm_stock_qty=rm,
                open_po_qty=po,
                shortage_qty=short,
                coverage_pct=cov,
                status=compute_status(req, avail, short),
                line_count=b["line_count"],
            )
        )
    rows_pp.sort(key=lambda r: (-r.shortage_qty, r.project_id, r.part_id))
    return rows_pp


def get_pr_to_po(
    conn: psycopg.Connection,
    days: int = 30,
    view: PrToPoView = "by_project_part",
    project: str | None = None,
    status: str | None = None,
    search: str | None = None,
) -> PrToPoResponse:
    """Return non-double-counted PR-to-PO material coverage analytics and rows."""
    all_lines, wo_counts = allocate_pr_lines(conn, days=days)

    # Distinct projects across the period for the filter dropdown
    project_map = {ln.project_id: ln.project_name for ln in all_lines}
    projects = [
        ProjectOption(project_id=pid, project_name=pname)
        for pid, pname in sorted(project_map.items())
    ]

    # Apply project and search filters before computing KPIs/charts
    needle = (search or "").strip().lower()
    scoped_lines: list[AllocatedPrLine] = []
    for ln in all_lines:
        if not matches_project_filter(project, ln.project_id, ln.project_name, ln.erp_project):
            continue
        if needle:
            haystack = " ".join(
                [
                    ln.pr_number,
                    ln.project_id,
                    ln.project_name,
                    ln.part_id,
                    ln.part_name,
                ]
            ).lower()
            if needle not in haystack:
                continue
        scoped_lines.append(ln)

    # KPIs and charts reflect scoped PR lines
    total_lines = len(scoped_lines)
    total_prs = len({ln.pr_number for ln in scoped_lines})
    fully_covered = sum(1 for ln in scoped_lines if ln.status == "Fully Covered")
    partially_covered = sum(
        1 for ln in scoped_lines if ln.status == "Partially Covered"
    )
    short_count = sum(1 for ln in scoped_lines if ln.status == "Short")
    remaining_to_order = round(sum(ln.shortage_qty for ln in scoped_lines), 2)
    shortage_parts_count = len(
        {ln.item_key for ln in scoped_lines if ln.shortage_qty > 0}
    )

    coverage_distribution = [
        PrToPoCoverageSlice(
            status=st,
            count=cnt,
            percentage=round((cnt / total_lines) * 100.0, 1) if total_lines > 0 else 0.0,
        )
        for st, cnt in (
            ("Fully Covered", fully_covered),
            ("Partially Covered", partially_covered),
            ("Short", short_count),
        )
    ]

    proj_shortage: dict[str, dict] = defaultdict(
        lambda: {"project_name": "", "shortage_qty": 0.0, "required_qty": 0.0}
    )
    for ln in scoped_lines:
        entry = proj_shortage[ln.project_id]
        entry["project_name"] = ln.project_name
        entry["shortage_qty"] += ln.shortage_qty
        entry["required_qty"] += ln.total_required_qty

    top_projects_by_shortage = [
        PrToPoProjectShortage(
            project_id=pid,
            project_name=vals["project_name"],
            shortage_qty=round(vals["shortage_qty"], 2),
            required_qty=round(vals["required_qty"], 2),
        )
        for pid, vals in sorted(
            proj_shortage.items(),
            key=lambda kv: (-kv[1]["shortage_qty"], -kv[1]["required_qty"], kv[0]),
        )
        if vals["shortage_qty"] > 0 or len(proj_shortage) <= 7
    ]

    # Filter lines before grouping so the table matches the line-based KPI cards
    table_lines = scoped_lines
    if status:
        status_norm = status.strip().lower()
        table_lines = [ln for ln in scoped_lines if ln.status.lower() == status_norm]
    rows = _build_rows(table_lines, view, wo_counts)

    return PrToPoResponse(
        period_days=days,
        view=view,
        kpis=PrToPoKpis(
            total_requisition_lines=total_lines,
            total_requisitions=total_prs,
            fully_covered=fully_covered,
            partially_covered=partially_covered,
            short=short_count,
            remaining_to_order_qty=remaining_to_order,
            shortage_parts_count=shortage_parts_count,
        ),
        coverage_distribution=coverage_distribution,
        top_projects_by_shortage=top_projects_by_shortage,
        projects=projects,
        rows=rows,
    )

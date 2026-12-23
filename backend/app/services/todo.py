"""Service logic for GET /api/todo and PATCH /api/todo/{id}/stage."""

from __future__ import annotations

import re
import uuid
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from typing import Any

import psycopg

from app.models import (
    TodoItem,
    TodoKpis,
    TodoResponse,
    TodoSeverity,
    TodoSeveritySlice,
    TodoStage,
    TodoTopProject,
    TodoType,
    TodoWhenNeededBucket,
    UpdateTodoStageResponse,
)
from app.services.common import iso_date, iso_datetime, split_project, to_float

CHECK_KIND_TO_TYPE: dict[str, TodoType] = {
    "late_po_line": "late_po",
    "due_soon_po": "due_soon",
    "no_po": "no_po",
    "draft_pending": "draft_approval",
}

TYPE_TO_CHECK_KINDS: dict[str, tuple[str, ...]] = {
    "late_po": ("late_po_line", "late_po"),
    "due_soon": ("due_soon_po", "due_soon"),
    "no_po": ("no_po",),
    "draft_approval": ("draft_pending", "draft_approval"),
}

SEVERITY_ORDER: tuple[TodoSeverity, ...] = ("critical", "high", "medium", "low")

_SPEC_RE = re.compile(
    r"(Length|Width|Height|Thickness|Diameter|Weight|Material|Pitch)\s*:\s*([^,;]+)",
    re.IGNORECASE,
)


def _extract_part_attributes(row: dict[str, Any]) -> dict[str, str | int | float | bool | None]:
    facts = row.get("facts") or {}
    attrs: dict[str, str | int | float | bool | None] = {}

    for key in ("material", "dimensions", "uom"):
        val = facts.get(key)
        if val is not None and str(val).strip() != "":
            attrs[key] = val

    if row.get("bom_category"):
        attrs.setdefault("category", row["bom_category"])
    if row.get("bom_manufacturer"):
        attrs.setdefault("manufacturer", row["bom_manufacturer"])
    if row.get("bom_mpn"):
        attrs.setdefault("mpn", row["bom_mpn"])

    bom_desc = row.get("bom_description") or ""
    if bom_desc:
        for match in _SPEC_RE.finditer(bom_desc):
            spec_key = match.group(1).lower()
            spec_val = match.group(2).strip()
            if spec_key not in attrs and spec_val:
                attrs[spec_key] = spec_val

    return attrs


def get_todo(
    conn: psycopg.Connection,
    days: int = 90,
    severity: str | None = None,
    item_type: str | None = None,
    search: str | None = None,
) -> TodoResponse:
    """Fetch Kanban To Do items with 90-day PO filter and BOM/ERP enrichment."""
    with conn.cursor() as cur:
        cur.execute("SELECT CURRENT_DATE AS today")
        today_row = cur.fetchone()
        today: date = today_row["today"] if today_row else date.today()

        cur.execute(
            """
            SELECT MAX(COALESCE(finished_at, started_at)) AS last_run
            FROM scm.work_item_runs
            """
        )
        run_row = cur.fetchone()
        last_checked = (
            iso_datetime(run_row["last_run"])
            if run_row and run_row["last_run"]
            else datetime.now(timezone.utc).isoformat()
        )

        cur.execute(
            "SELECT COUNT(*) AS cnt FROM scm.drafts WHERE status = 'pending_review'"
        )
        drafts_to_approve = int((cur.fetchone() or {}).get("cnt", 0))

        # 90-day PO filter: PO-backed items must satisfy order_date >= CURRENT_DATE - days
        # Resolved and dismissed items are hidden, except finished ones in Done
        where_clauses: list[str] = [
            "(wi.status = 'open' OR (wi.stage = 'done' AND wi.status <> 'dismissed'))"
        ]
        params: list[Any] = []
        if days > 0:
            where_clauses.append(
                """
                (
                    (wi.po_number IS NOT NULL AND po.order_date >= CURRENT_DATE - make_interval(days => %s))
                    OR (wi.po_number IS NULL AND COALESCE(pr.transaction_date, wi.opened_on, wi.created_at::date) >= CURRENT_DATE - make_interval(days => %s))
                )
                """
            )
            params.extend([days, days])

        where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

        cur.execute(
            f"""
            WITH current_bom AS (
                SELECT DISTINCT ON (upper(btrim(bl.part_number)))
                    upper(btrim(bl.part_number)) AS part_key,
                    bl.description AS bom_description,
                    bl.manufacturer AS bom_manufacturer,
                    bl.manufacturer_part_number AS bom_mpn,
                    bl.category AS bom_category
                FROM eng.bom_lines bl
                JOIN eng.bom_files bf ON bf.id = bl.file_id
                WHERE bf.is_current = true
                  AND bl.part_number IS NOT NULL
                ORDER BY upper(btrim(bl.part_number)), bf.source_modified_at DESC, bl.id DESC
            )
            SELECT
                wi.id,
                wi.check_kind,
                wi.source_key,
                wi.severity,
                wi.status,
                wi.project,
                wi.title,
                wi.why,
                wi.source_ref,
                wi.po_number,
                wi.pr_number,
                wi.need_by,
                wi.facts,
                wi.stage,
                wi.updated_at,
                po.order_date AS po_order_date,
                po.expected_delivery_date AS po_expected_date,
                po.vendor_name AS po_vendor_name,
                poi.item_code AS po_item_code,
                poi.item_name AS po_item_name,
                poi.qty AS po_item_qty,
                pr.transaction_date AS pr_transaction_date,
                pr.schedule_date AS pr_schedule_date,
                pri.part_number AS pr_part_number,
                pri.part_name AS pr_part_name,
                pri.quantity_requested AS pr_qty_requested,
                proj.project_code AS erp_project_code,
                proj.erp_name AS erp_project_name,
                bom.bom_description,
                bom.bom_manufacturer,
                bom.bom_mpn,
                bom.bom_category
            FROM scm.work_items wi
            LEFT JOIN erp.scm_purchase_orders po
                ON po.po_number = wi.po_number
            LEFT JOIN LATERAL (
                SELECT item_code, item_name, qty
                FROM erp.scm_po_items poi_sub
                WHERE poi_sub.po_number = wi.po_number
                  AND (
                      poi_sub.item_code = NULLIF(wi.facts->>'part_id', '')
                      OR NULLIF(wi.facts->>'part_id', '') IS NULL
                  )
                ORDER BY poi_sub.idx ASC
                LIMIT 1
            ) poi ON true
            LEFT JOIN erp.scm_purchase_requisitions pr
                ON pr.pr_number = wi.pr_number
            LEFT JOIN LATERAL (
                SELECT part_number, part_name, quantity_requested
                FROM erp.scm_pr_items pri_sub
                WHERE pri_sub.pr_id = pr.id
                  AND (
                      pri_sub.part_number = NULLIF(wi.facts->>'part_id', '')
                      OR NULLIF(wi.facts->>'part_id', '') IS NULL
                  )
                ORDER BY pri_sub.id ASC
                LIMIT 1
            ) pri ON true
            LEFT JOIN erp.scm_projects proj
                ON proj.erp_name = wi.project
            LEFT JOIN current_bom bom
                ON bom.part_key = upper(btrim(COALESCE(
                    NULLIF(wi.facts->>'part_id', ''),
                    poi.item_code,
                    pri.part_number,
                    ''
                )))
            {where_sql}
            ORDER BY
                CASE wi.severity
                    WHEN 'critical' THEN 1
                    WHEN 'high' THEN 2
                    WHEN 'medium' THEN 3
                    ELSE 4
                END,
                wi.need_by ASC NULLS LAST,
                wi.created_at ASC
            """,
            params,
        )
        rows = cur.fetchall()

    all_items: list[TodoItem] = []
    for row in rows:
        facts = row["facts"] or {}
        mapped_type: TodoType = CHECK_KIND_TO_TYPE.get(row["check_kind"], "late_po")
        raw_sev = (row["severity"] or "medium").lower()
        sev: TodoSeverity = raw_sev if raw_sev in SEVERITY_ORDER else "medium"
        raw_stage = (row["stage"] or "todo").lower()
        stage: TodoStage = (
            raw_stage
            if raw_stage in ("todo", "in_progress", "waiting_for_supplier", "done")
            else "todo"
        )

        proj_id, proj_name = split_project(
            row["erp_project_name"] or row["project"],
            row["erp_project_code"] or facts.get("project_code"),
        )
        if not (row["erp_project_name"] or row["project"]):
            proj_id_out: str | None = None
            proj_name_out: str | None = None
        else:
            proj_id_out = proj_id
            proj_name_out = proj_name

        part_id = facts.get("part_id") or row["po_item_code"] or row["pr_part_number"]
        part_name = facts.get("part_name") or row["po_item_name"] or row["pr_part_name"]
        req_qty_raw = (
            facts.get("required_qty")
            if facts.get("required_qty") is not None
            else (row["po_item_qty"] if row["po_item_qty"] is not None else row["pr_qty_requested"])
        )
        req_qty = to_float(req_qty_raw) if req_qty_raw is not None else None

        po_date = iso_date(row["po_order_date"] or facts.get("po_date"))
        due_date_obj: date | None = row["need_by"] or row["po_expected_date"] or row["pr_schedule_date"]
        due_date_str = iso_date(due_date_obj)

        days_overdue: int | None = None
        if due_date_obj is not None and due_date_obj < today and stage != "done":
            days_overdue = (today - due_date_obj).days
        elif facts.get("days_late") is not None and stage != "done":
            days_overdue = int(facts["days_late"])

        supplier_name = row["po_vendor_name"] or facts.get("supplier")

        all_items.append(
            TodoItem(
                id=str(row["id"]),
                stage=stage,
                severity=sev,
                item_type=mapped_type,
                title=row["title"],
                subtitle=row["why"],
                project_name=proj_name_out,
                project_id=proj_id_out,
                part_name=part_name,
                part_id=part_id,
                po_number=row["po_number"],
                required_qty=req_qty,
                po_date=po_date,
                due_date=due_date_str,
                days_overdue=days_overdue,
                part_attributes=_extract_part_attributes(row),
                supplier_name=supplier_name,
                updated_at=iso_datetime(row["updated_at"]),
            )
        )

    # Apply query filters to returned items
    needle = (search or "").strip().lower()
    sev_filter = (severity or "").strip().lower()
    type_filter = (item_type or "").strip().lower()
    allowed_types: set[str] | None = None
    if type_filter:
        if type_filter in TYPE_TO_CHECK_KINDS:
            allowed_types = {type_filter}
        elif type_filter in CHECK_KIND_TO_TYPE:
            allowed_types = {CHECK_KIND_TO_TYPE[type_filter]}
        else:
            allowed_types = {type_filter}

    filtered_items: list[TodoItem] = []
    for item in all_items:
        if sev_filter and item.severity != sev_filter:
            continue
        if allowed_types is not None and item.item_type not in allowed_types:
            continue
        if needle:
            haystack = " ".join(
                filter(
                    None,
                    [
                        item.title,
                        item.subtitle,
                        item.project_id,
                        item.project_name,
                        item.part_id,
                        item.part_name,
                        item.po_number,
                        item.supplier_name,
                    ],
                )
            ).lower()
            if needle not in haystack:
                continue
        filtered_items.append(item)

    # Compute KPIs and summary breakdowns over open items in the window
    open_items = [it for it in all_items if it.stage != "done"]
    total_open = len(open_items)
    late_count = sum(1 for it in open_items if it.item_type == "late_po")
    due_in_7_count = sum(1 for it in open_items if it.item_type == "due_soon")
    no_po_count = sum(1 for it in open_items if it.item_type == "no_po")

    sev_counts: dict[TodoSeverity, int] = {s: 0 for s in SEVERITY_ORDER}
    for it in open_items:
        sev_counts[it.severity] += 1

    severity_breakdown = [
        TodoSeveritySlice(
            severity=s,
            count=sev_counts[s],
            percentage=round((sev_counts[s] / total_open) * 100.0, 1)
            if total_open > 0
            else 0.0,
        )
        for s in SEVERITY_ORDER
    ]

    week_end = today + timedelta(days=7)
    two_weeks_end = today + timedelta(days=21)
    when_counts = {
        "Overdue": 0,
        "Due this week": 0,
        "Next 2 weeks": 0,
        "Later": 0,
    }
    for it in open_items:
        if not it.due_date:
            when_counts["Later"] += 1
            continue
        d = date.fromisoformat(it.due_date)
        if d < today:
            when_counts["Overdue"] += 1
        elif d <= week_end:
            when_counts["Due this week"] += 1
        elif d <= two_weeks_end:
            when_counts["Next 2 weeks"] += 1
        else:
            when_counts["Later"] += 1

    when_needed = [
        TodoWhenNeededBucket(bucket=b, count=c)
        for b, c in when_counts.items()
    ]

    proj_counts: dict[tuple[str, str], int] = defaultdict(int)
    for it in open_items:
        pid = it.project_id or "UNASSIGNED"
        pname = it.project_name or "Unassigned"
        proj_counts[(pid, pname)] += 1

    top_projects = [
        TodoTopProject(project_id=pid, project_name=pname, count=cnt)
        for (pid, pname), cnt in sorted(
            proj_counts.items(), key=lambda kv: (-kv[1], kv[0][0])
        )
    ]

    return TodoResponse(
        filter_days=days,
        last_checked=last_checked or datetime.now(timezone.utc).isoformat(),
        kpis=TodoKpis(
            late=late_count,
            due_in_7_days=due_in_7_count,
            no_po=no_po_count,
            drafts_to_approve=drafts_to_approve,
            total_open=total_open,
        ),
        severity_breakdown=severity_breakdown,
        when_needed=when_needed,
        top_projects=top_projects,
        items=filtered_items,
    )


def update_todo_stage(
    conn: psycopg.Connection,
    item_id: str,
    stage: TodoStage,
) -> UpdateTodoStageResponse | None:
    """Persist Kanban stage change for a work item UUID."""
    try:
        parsed_uuid = uuid.UUID(item_id)
    except ValueError as exc:
        raise ValueError("Invalid work item ID; expected UUID") from exc

    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE scm.work_items
            SET stage = %s,
                stage_changed_at = now(),
                stage_changed_by = 'buyer',
                updated_at = now(),
                updated_by = 'buyer'
            WHERE id = %s
            RETURNING id, stage, updated_at
            """,
            (stage, parsed_uuid),
        )
        row = cur.fetchone()
        conn.commit()

    if row is None:
        return None

    return UpdateTodoStageResponse(
        id=str(row["id"]),
        stage=row["stage"],
        updated_at=iso_datetime(row["updated_at"]) or datetime.now(timezone.utc).isoformat(),
    )

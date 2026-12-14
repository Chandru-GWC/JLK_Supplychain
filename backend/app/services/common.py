"""Shared formatting, date, project, and PO status helpers."""

from __future__ import annotations

from datetime import date, datetime
from typing import Any

from app.models import PoStatus

PO_STATUS_ORDER: tuple[PoStatus, ...] = (
    "Draft",
    "Created",
    "Sent to Supplier",
    "Acknowledged",
    "Partially Delivered",
    "Delivered",
    "Overdue",
    "Cancelled",
)

RAW_PO_STATUS_MAP: dict[str, PoStatus] = {
    "DRAFT": "Draft",
    "CREATED": "Created",
    "SENT_TO_SUPPLIER": "Sent to Supplier",
    "SENT TO SUPPLIER": "Sent to Supplier",
    "ACKNOWLEDGED": "Acknowledged",
    "PARTIALLY_DELIVERED": "Partially Delivered",
    "PARTIALLY DELIVERED": "Partially Delivered",
    "DELIVERED": "Delivered",
    "OVERDUE": "Overdue",
    "CANCELLED": "Cancelled",
    "CANCELED": "Cancelled",
}

ERP_PRIORITY_RANK: dict[str, int] = {
    "CRITICAL": 1,
    "HIGH": 2,
    "MEDIUM": 3,
    "LOW": 4,
}


def iso_date(value: date | datetime | str | None) -> str | None:
    """Convert date/datetime to ISO YYYY-MM-DD string."""
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.date().isoformat()
    if isinstance(value, date):
        return value.isoformat()
    return str(value)[:10]


def iso_datetime(value: datetime | date | str | None) -> str | None:
    """Convert datetime to ISO 8601 string."""
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, date):
        return value.isoformat()
    return str(value)


def to_float(value: Any, default: float = 0.0) -> float:
    """Safely convert DB numeric values to float."""
    if value is None:
        return default
    return float(value)


def split_project(
    erp_name: str | None, project_code: str | None = None
) -> tuple[str, str]:
    """Extract canonical (project_id, project_name) from ERP project strings."""
    raw_name = (erp_name or "").strip()
    raw_code = (project_code or "").strip()

    if " - " in raw_name:
        prefix, rest = raw_name.split(" - ", 1)
        pid = raw_code or prefix.strip()
        pname = rest.strip() or raw_name
        return pid, pname

    if raw_code and raw_name:
        return raw_code, raw_name
    if raw_code:
        return raw_code, raw_code
    if raw_name:
        return raw_name, raw_name
    return "UNASSIGNED", "Unassigned"


def matches_project_filter(
    project_filter: str | None,
    project_id: str | None,
    project_name: str | None,
    erp_name: str | None = None,
) -> bool:
    """Match a project filter against project_id, project_name, or full erp_name."""
    if not project_filter:
        return True
    needle = project_filter.strip().lower()
    candidates = [
        (project_id or "").strip().lower(),
        (project_name or "").strip().lower(),
        (erp_name or "").strip().lower(),
    ]
    return needle in candidates


def normalize_po_status(
    raw_status: str | None,
    expected_delivery_date: date | None,
    actual_delivery_date: date | None,
    ordered_qty: float,
    delivered_qty: float,
    ref_date: date,
) -> PoStatus:
    """Map ERP PO status and delivery quantities into one of the 8 canonical statuses."""
    key = (raw_status or "CREATED").strip().upper()
    mapped = RAW_PO_STATUS_MAP.get(key, "Created")

    if mapped == "Cancelled":
        return "Cancelled"
    if mapped == "Delivered":
        return "Delivered"
    if ordered_qty > 0 and delivered_qty >= ordered_qty and actual_delivery_date is not None:
        return "Delivered"
    if mapped == "Partially Delivered":
        return "Partially Delivered"
    if 0 < delivered_qty < ordered_qty:
        return "Partially Delivered"
    if mapped == "Overdue":
        return "Overdue"
    if (
        mapped != "Draft"
        and expected_delivery_date is not None
        and expected_delivery_date < ref_date
    ):
        return "Overdue"
    return mapped


def is_po_stale(
    status: PoStatus,
    order_date: date | None,
    vendor_update_at: datetime | None,
    last_followup_at: datetime | None,
    ref_date: date,
    stale_days: int = 7,
) -> bool:
    """Determine whether an open PO lacks recent supplier response or acknowledgement."""
    if status in ("Delivered", "Cancelled", "Draft"):
        return False

    latest_activity: date | None = None
    candidates: list[date] = []
    if vendor_update_at is not None:
        candidates.append(vendor_update_at.date())
    if last_followup_at is not None:
        candidates.append(last_followup_at.date())
    if order_date is not None:
        candidates.append(order_date)

    if candidates:
        latest_activity = max(candidates)

    if vendor_update_at is not None:
        return (ref_date - vendor_update_at.date()).days > stale_days

    if latest_activity is None:
        return False
    return (ref_date - latest_activity).days > stale_days

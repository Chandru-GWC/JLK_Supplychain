"""Pydantic request and response models matching frontend TypeScript contracts."""

from __future__ import annotations

from typing import Annotated, Any, Literal

from pydantic import BaseModel, Field, StringConstraints

TodoStage = Literal["todo", "in_progress", "waiting_for_supplier", "done"]
TodoSeverity = Literal["critical", "high", "medium", "low"]
TodoType = Literal["late_po", "due_soon", "no_po", "draft_approval"]

MaterialAvailabilityStatus = Literal["Fully Covered", "Partially Covered", "Short"]
PrToPoView = Literal["by_project_part", "by_project", "by_requisition"]

PoStatus = Literal[
    "Draft",
    "Created",
    "Sent to Supplier",
    "Acknowledged",
    "Partially Delivered",
    "Delivered",
    "Overdue",
    "Cancelled",
]

DeliveryOutcome = Literal[
    "Delivered On Time",
    "Delivered Late",
    "Partially Delivered",
    "Pending",
    "Overdue",
]


class HealthResponse(BaseModel):
    status: str
    database: str


class ProjectOption(BaseModel):
    project_id: str
    project_name: str


# ----------------------------------------------------------------------------
# Overview
# ----------------------------------------------------------------------------


class OverviewKpis(BaseModel):
    open_pos: int
    due_this_week: int
    overdue: int
    pending_demand_qty: float
    pending_demand_lines: int
    pending_demand_projects: int
    pr_to_po_coverage_pct: float
    pr_covered_lines: int
    pr_total_lines: int


class PoStatusTrendPoint(BaseModel):
    week_label: str
    week_start: str
    delivered: int
    delayed: int
    pending: int


class AttentionItem(BaseModel):
    id: str
    title: str
    category: str
    severity: Literal["critical", "high", "medium"]
    reference_type: Literal["po", "part", "pr"]
    reference_id: str


class OverviewDeliveryRow(BaseModel):
    po_number: str
    project_code: str | None
    project_name: str | None
    supplier_name: str
    status: str
    due_date: str | None
    days_late: int
    item_count: int
    last_followup_at: str | None


class SupplierOpenPoSummary(BaseModel):
    supplier_name: str
    open_count: int
    overdue_or_stale_count: int
    on_track_count: int


class OverviewResponse(BaseModel):
    period_days: int
    last_updated: str
    kpis: OverviewKpis
    po_status_trend: list[PoStatusTrendPoint]
    needs_attention: list[AttentionItem]
    draft_emails_waiting: int
    deliveries: list[OverviewDeliveryRow]
    open_pos_by_supplier: list[SupplierOpenPoSummary]


# ----------------------------------------------------------------------------
# To Do
# ----------------------------------------------------------------------------


class TodoItem(BaseModel):
    id: str
    stage: TodoStage
    severity: TodoSeverity
    item_type: TodoType
    title: str
    subtitle: str | None = None
    project_name: str | None = None
    project_id: str | None = None
    part_name: str | None = None
    part_id: str | None = None
    po_number: str | None = None
    required_qty: float | None = None
    po_date: str | None = None
    due_date: str | None = None
    days_overdue: int | None = None
    part_attributes: dict[str, str | int | float | bool | None] = Field(
        default_factory=dict
    )
    supplier_name: str | None = None
    updated_at: str | None = None


class TodoKpis(BaseModel):
    late: int
    due_in_7_days: int
    no_po: int
    drafts_to_approve: int
    total_open: int


class TodoSeveritySlice(BaseModel):
    severity: TodoSeverity
    count: int
    percentage: float


class TodoWhenNeededBucket(BaseModel):
    bucket: str
    count: int


class TodoTopProject(BaseModel):
    project_id: str
    project_name: str
    count: int


class TodoResponse(BaseModel):
    filter_days: int
    last_checked: str
    kpis: TodoKpis
    severity_breakdown: list[TodoSeveritySlice]
    when_needed: list[TodoWhenNeededBucket]
    top_projects: list[TodoTopProject]
    items: list[TodoItem]


class UpdateTodoStageRequest(BaseModel):
    stage: TodoStage


class UpdateTodoStageResponse(BaseModel):
    id: str
    stage: TodoStage
    updated_at: str


# ----------------------------------------------------------------------------
# PR to PO Check
# ----------------------------------------------------------------------------


class PrToPoLine(BaseModel):
    id: str
    pr_number: str | None = None
    pr_date: str | None = None
    project_id: str
    project_name: str
    part_id: str
    part_name: str
    uom: str
    total_required_qty: float
    available_qty: float
    wip_stock_qty: float
    rm_stock_qty: float
    open_po_qty: float
    shortage_qty: float
    coverage_pct: float
    status: MaterialAvailabilityStatus
    work_order_count: int | None = None
    line_count: int | None = None


class PrToPoKpis(BaseModel):
    total_requisition_lines: int
    total_requisitions: int
    fully_covered: int
    partially_covered: int
    short: int
    remaining_to_order_qty: float
    shortage_parts_count: int


class PrToPoCoverageSlice(BaseModel):
    status: MaterialAvailabilityStatus
    count: int
    percentage: float


class PrToPoProjectShortage(BaseModel):
    project_id: str
    project_name: str
    shortage_qty: float
    required_qty: float


class PrToPoResponse(BaseModel):
    period_days: int
    view: PrToPoView
    kpis: PrToPoKpis
    coverage_distribution: list[PrToPoCoverageSlice]
    top_projects_by_shortage: list[PrToPoProjectShortage]
    projects: list[ProjectOption]
    rows: list[PrToPoLine]


# ----------------------------------------------------------------------------
# PO Tracking
# ----------------------------------------------------------------------------


class PoTrackingRow(BaseModel):
    po_number: str
    po_date: str | None = None
    project_id: str | None = None
    project_name: str | None = None
    supplier_name: str
    part_id: str
    part_name: str
    item_count: int
    ordered_qty: float
    delivered_qty: float
    pending_qty: float
    expected_delivery_date: str | None = None
    actual_delivery_date: str | None = None
    days_late: int
    status: PoStatus
    vendor_status: str | None = None
    supplier_eta: str | None = None
    tracking_number: str | None = None
    carrier: str | None = None
    last_followup_at: str | None = None
    is_stale: bool


class PoTrackingKpis(BaseModel):
    open_pos: int
    overdue: int
    due_this_week: int
    in_transit: int
    on_schedule: int
    stale: int


class PoStatusBreakdownItem(BaseModel):
    status: PoStatus
    count: int


class SupplierRiskItem(BaseModel):
    supplier_name: str
    on_schedule: int
    overdue: int
    stale: int


class PoTrackingResponse(BaseModel):
    period_days: int
    kpis: PoTrackingKpis
    status_breakdown: list[PoStatusBreakdownItem]
    supplier_risk_chart: list[SupplierRiskItem]
    suppliers: list[str]
    projects: list[ProjectOption]
    rows: list[PoTrackingRow]


class PoDetailLine(BaseModel):
    line_no: int
    part_id: str
    part_name: str
    uom: str
    ordered_qty: float
    delivered_qty: float
    pending_qty: float
    expected_delivery_date: str | None = None
    actual_delivery_date: str | None = None


class PoFollowupEntry(BaseModel):
    id: int
    note: str
    channel: str
    created_by: str
    created_at: str


class PoDetailResponse(BaseModel):
    po_number: str
    po_date: str | None = None
    project_id: str | None = None
    project_name: str | None = None
    supplier_name: str
    status: PoStatus
    vendor_status: str | None = None
    vendor_update_at: str | None = None
    days_late: int = 0
    expected_delivery_date: str | None = None
    actual_delivery_date: str | None = None
    supplier_eta: str | None = None
    tracking_number: str | None = None
    carrier: str | None = None
    ordered_qty: float
    delivered_qty: float
    pending_qty: float
    lines: list[PoDetailLine]
    followups: list[PoFollowupEntry]


class CreateFollowupRequest(BaseModel):
    note: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)
    ]
    channel: Literal["email", "phone", "portal"] = "email"


class CreateFollowupResponse(BaseModel):
    id: int
    po_number: str
    note: str
    channel: str
    created_by: str
    created_at: str


# ----------------------------------------------------------------------------
# Consolidation
# ----------------------------------------------------------------------------


class ConsolidationKpis(BaseModel):
    total_ordered_qty: float
    total_delivered_qty: float
    total_pending_qty: float
    total_overdue_count: int
    on_time_delivery_pct: float


class ConsolidationOutcomeSlice(BaseModel):
    outcome: DeliveryOutcome
    count: int
    qty: float


class ProjectPerformanceBar(BaseModel):
    project_id: str
    project_name: str
    on_time: int
    late_or_overdue: int
    pending_or_partial: int
    on_time_pct: float


class ConsolidationProjectRow(BaseModel):
    project_id: str
    project_name: str
    total_pos: int
    total_ordered_qty: float
    total_delivered_qty: float
    total_pending_qty: float
    overdue_pos: int
    on_time_pct: float
    avg_delay_days: float
    max_delay_days: int
    delay_status: Literal["On Track", "At Risk", "Delayed"]


class ConsolidationPoLineRow(BaseModel):
    po_number: str
    po_date: str | None = None
    project_id: str
    project_name: str
    supplier_name: str
    part_id: str
    part_name: str
    ordered_qty: float
    delivered_qty: float
    pending_qty: float
    expected_delivery_date: str | None = None
    actual_delivery_date: str | None = None
    delay_days: int
    outcome: DeliveryOutcome


class ConsolidationResponse(BaseModel):
    period_days: int
    kpis: ConsolidationKpis
    outcome_breakdown: list[ConsolidationOutcomeSlice]
    project_performance_chart: list[ProjectPerformanceBar]
    projects: list[ProjectOption]
    by_project: list[ConsolidationProjectRow]
    by_product_po: list[ConsolidationPoLineRow]


# ----------------------------------------------------------------------------
# Similar Parts AI Analysis
# ----------------------------------------------------------------------------

SimilarMatchType = Literal["exact_match", "similar_match", "inconclusive"]
AttributeCompareStatus = Literal["match", "diff", "missing"]


class HistoricalPartOption(BaseModel):
    project_id: str
    project_name: str
    part_id: str
    part_name: str
    category: str | None = None
    description: str | None = None
    source: str


class SimilarPartsListResponse(BaseModel):
    parts: list[HistoricalPartOption]


class SimilarPartsAnalyzeRequest(BaseModel):
    project_id: str = Field(min_length=1)
    part_id: str = Field(min_length=1)
    model: str | None = None


class ToolTraceEntry(BaseModel):
    step: int
    tool: str
    args: dict[str, Any] = Field(default_factory=dict)
    result_summary: str


class AttributeComparisonRow(BaseModel):
    attribute: str
    current_value: str | None = None
    suggested_value: str | None = None
    status: AttributeCompareStatus


class SimilarPartMatch(BaseModel):
    suggested_project_id: str
    suggested_project_name: str
    suggested_part_id: str
    suggested_part_name: str
    match_type: SimilarMatchType
    similarity_score: int = Field(ge=0, le=100)
    attribute_comparison: list[AttributeComparisonRow] = Field(default_factory=list)
    ai_recommendation: str
    reason: str


class SimilarPartsAnalyzeResponse(BaseModel):
    current_project_id: str
    current_project_name: str
    current_part_id: str
    current_part_name: str
    current_description: str | None = None
    current_specs: dict[str, Any] = Field(default_factory=dict)
    model_used: str
    notice: str
    summary: str
    tool_trace: list[ToolTraceEntry] = Field(default_factory=list)
    matches: list[SimilarPartMatch] = Field(default_factory=list)


# ----------------------------------------------------------------------------
# Email & Supplier Follow-Up Outbox
# ----------------------------------------------------------------------------

EmailDraftStatus = Literal["pending_review", "approved", "sent", "rejected"]


class EmailDraftItem(BaseModel):
    id: str
    kind: str
    po_number: str | None = None
    projects: list[str] = Field(default_factory=list)
    supplier: str | None = None
    recipient_email: str | None = None
    subject: str
    body: str
    status: EmailDraftStatus
    version: int
    created_at: str
    updated_at: str
    approved_at: str | None = None
    sent_at: str | None = None
    reject_reason: str | None = None


class EmailKpis(BaseModel):
    total: int
    pending_review: int
    approved: int
    sent: int
    rejected: int
    total_followups_logged: int


class EmailListResponse(BaseModel):
    kpis: EmailKpis
    drafts: list[EmailDraftItem]
    selected_po_followups: list[PoFollowupEntry] = Field(default_factory=list)


class PreparePoEmailRequest(BaseModel):
    po_number: str = Field(min_length=1)


class UpdateEmailDraftRequest(BaseModel):
    subject: str = Field(min_length=1, max_length=500)
    body: str = Field(min_length=1, max_length=10000)


class RejectEmailRequest(BaseModel):
    reason: str | None = Field(default=None, max_length=1000)

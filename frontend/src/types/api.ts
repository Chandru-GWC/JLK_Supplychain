export type PeriodDays = 30 | 90 | 365 | 0;

export type TodoStage = 'todo' | 'in_progress' | 'waiting_for_supplier' | 'done';
export type TodoSeverity = 'critical' | 'high' | 'medium' | 'low';
export type TodoType = 'late_po' | 'due_soon' | 'no_po' | 'draft_approval';

export interface OverviewKpis {
  open_pos: number;
  due_this_week: number;
  overdue: number;
  pending_demand_qty: number;
  pending_demand_lines: number;
  pending_demand_projects: number;
  pr_to_po_coverage_pct: number;
  pr_covered_lines: number;
  pr_total_lines: number;
}

export interface PoStatusTrendPoint {
  week_label: string;
  week_start: string;
  delivered: number;
  delayed: number;
  pending: number;
}

export interface AttentionItem {
  id: string;
  title: string;
  category: string;
  severity: 'critical' | 'high' | 'medium';
  reference_type: 'po' | 'part' | 'pr';
  reference_id: string;
}

export interface OverviewDeliveryRow {
  po_number: string;
  project_code: string | null;
  project_name: string | null;
  supplier_name: string;
  status: string;
  due_date: string | null;
  days_late: number;
  item_count: number;
  last_followup_at: string | null;
}

export interface SupplierOpenPoSummary {
  supplier_name: string;
  open_count: number;
  overdue_or_stale_count: number;
  on_track_count: number;
}

export interface OverviewResponse {
  period_days: number;
  last_updated: string;
  kpis: OverviewKpis;
  po_status_trend: PoStatusTrendPoint[];
  needs_attention: AttentionItem[];
  draft_emails_waiting: number;
  deliveries: OverviewDeliveryRow[];
  open_pos_by_supplier: SupplierOpenPoSummary[];
}

export interface TodoItem {
  id: string;
  stage: TodoStage;
  severity: TodoSeverity;
  item_type: TodoType;
  title: string;
  subtitle: string | null;
  project_name: string | null;
  project_id: string | null;
  part_name: string | null;
  part_id: string | null;
  po_number: string | null;
  required_qty: number | null;
  po_date: string | null;
  due_date: string | null;
  days_overdue: number | null;
  part_attributes: Record<string, string | number | boolean | null>;
  supplier_name: string | null;
  updated_at: string | null;
}

export interface TodoResponse {
  filter_days: number;
  last_checked: string;
  kpis: {
    late: number;
    due_in_7_days: number;
    no_po: number;
    drafts_to_approve: number;
    total_open: number;
  };
  severity_breakdown: Array<{
    severity: TodoSeverity;
    count: number;
    percentage: number;
  }>;
  when_needed: Array<{
    bucket: string;
    count: number;
  }>;
  top_projects: Array<{
    project_id: string;
    project_name: string;
    count: number;
  }>;
  items: TodoItem[];
}

export interface UpdateTodoStageResponse {
  id: string;
  stage: TodoStage;
  updated_at: string;
}

export type MaterialAvailabilityStatus = 'Fully Covered' | 'Partially Covered' | 'Short';
export type PrToPoView = 'by_project_part' | 'by_project' | 'by_requisition';

export interface PrToPoLine {
  id: string;
  pr_number: string | null;
  pr_date: string | null;
  project_id: string;
  project_name: string;
  part_id: string;
  part_name: string;
  uom: string;
  total_required_qty: number;
  available_qty: number;
  wip_stock_qty: number;
  rm_stock_qty: number;
  open_po_qty: number;
  shortage_qty: number;
  coverage_pct: number;
  status: MaterialAvailabilityStatus;
  work_order_count?: number;
  line_count?: number;
}

export interface PrToPoResponse {
  period_days: number;
  view: PrToPoView;
  kpis: {
    total_requisition_lines: number;
    total_requisitions: number;
    fully_covered: number;
    partially_covered: number;
    short: number;
    remaining_to_order_qty: number;
    shortage_parts_count: number;
  };
  coverage_distribution: Array<{
    status: MaterialAvailabilityStatus;
    count: number;
    percentage: number;
  }>;
  top_projects_by_shortage: Array<{
    project_id: string;
    project_name: string;
    shortage_qty: number;
    required_qty: number;
  }>;
  projects: Array<{
    project_id: string;
    project_name: string;
  }>;
  rows: PrToPoLine[];
}

export type PoStatus =
  | 'Draft'
  | 'Created'
  | 'Sent to Supplier'
  | 'Acknowledged'
  | 'Partially Delivered'
  | 'Delivered'
  | 'Overdue'
  | 'Cancelled';

export interface PoTrackingRow {
  po_number: string;
  po_date: string | null;
  project_id: string | null;
  project_name: string | null;
  supplier_name: string;
  part_id: string;
  part_name: string;
  item_count: number;
  ordered_qty: number;
  delivered_qty: number;
  pending_qty: number;
  expected_delivery_date: string | null;
  actual_delivery_date: string | null;
  days_late: number;
  status: PoStatus;
  vendor_status?: string | null;
  supplier_eta: string | null;
  tracking_number: string | null;
  carrier: string | null;
  last_followup_at: string | null;
  is_stale: boolean;
}

export interface PoTrackingResponse {
  period_days: number;
  kpis: {
    open_pos: number;
    overdue: number;
    due_this_week: number;
    in_transit: number;
    on_schedule: number;
    stale: number;
  };
  status_breakdown: Array<{
    status: PoStatus;
    count: number;
  }>;
  supplier_risk_chart: Array<{
    supplier_name: string;
    on_schedule: number;
    overdue: number;
    stale: number;
  }>;
  suppliers: string[];
  projects: Array<{
    project_id: string;
    project_name: string;
  }>;
  rows: PoTrackingRow[];
}

export interface PoDetailLine {
  line_no: number;
  part_id: string;
  part_name: string;
  uom: string;
  ordered_qty: number;
  delivered_qty: number;
  pending_qty: number;
  expected_delivery_date: string | null;
  actual_delivery_date: string | null;
}

export interface PoFollowupEntry {
  id: number;
  note: string;
  channel: string;
  created_by: string;
  created_at: string;
}

export interface PoDetailResponse {
  po_number: string;
  po_date: string | null;
  project_id: string | null;
  project_name: string | null;
  supplier_name: string;
  status: PoStatus;
  vendor_status?: string | null;
  vendor_update_at?: string | null;
  days_late?: number;
  expected_delivery_date: string | null;
  actual_delivery_date: string | null;
  supplier_eta: string | null;
  tracking_number: string | null;
  carrier: string | null;
  ordered_qty: number;
  delivered_qty: number;
  pending_qty: number;
  lines: PoDetailLine[];
  followups: PoFollowupEntry[];
}

export interface CreateFollowupResponse {
  id: number;
  po_number: string;
  note: string;
  channel: string;
  created_by: string;
  created_at: string;
}

export type DeliveryOutcome =
  | 'Delivered On Time'
  | 'Delivered Late'
  | 'Partially Delivered'
  | 'Pending'
  | 'Overdue';

export interface ConsolidationProjectRow {
  project_id: string;
  project_name: string;
  total_pos: number;
  total_ordered_qty: number;
  total_delivered_qty: number;
  total_pending_qty: number;
  overdue_pos: number;
  on_time_pct: number;
  avg_delay_days: number;
  max_delay_days: number;
  delay_status: 'On Track' | 'At Risk' | 'Delayed';
}

export interface ConsolidationPoLineRow {
  po_number: string;
  po_date: string | null;
  project_id: string;
  project_name: string;
  supplier_name: string;
  part_id: string;
  part_name: string;
  ordered_qty: number;
  delivered_qty: number;
  pending_qty: number;
  expected_delivery_date: string | null;
  actual_delivery_date: string | null;
  delay_days: number;
  outcome: DeliveryOutcome;
}

export interface ConsolidationResponse {
  period_days: number;
  kpis: {
    total_ordered_qty: number;
    total_delivered_qty: number;
    total_pending_qty: number;
    total_overdue_count: number;
    on_time_delivery_pct: number;
  };
  outcome_breakdown: Array<{
    outcome: DeliveryOutcome;
    count: number;
    qty: number;
  }>;
  project_performance_chart: Array<{
    project_id: string;
    project_name: string;
    on_time: number;
    late_or_overdue: number;
    pending_or_partial: number;
    on_time_pct: number;
  }>;
  projects: Array<{
    project_id: string;
    project_name: string;
  }>;
  by_project: ConsolidationProjectRow[];
  by_product_po: ConsolidationPoLineRow[];
}

export interface SimilarPartOption {
  project_id: string;
  project_name: string;
  part_id: string;
  part_name: string;
  category: string | null;
  description: string | null;
  source: string;
}

export interface SimilarPartsListResponse {
  parts: SimilarPartOption[];
}

export interface SimilarPartsAnalyzeRequest {
  project_id: string;
  part_id: string;
  model?: string;
}

export type SimilarPartMatchType = 'exact_match' | 'similar_match' | 'inconclusive';
export type AttributeComparisonStatus = 'match' | 'diff' | 'missing';

export interface SimilarPartToolTraceStep {
  step: number;
  tool: string;
  args: Record<string, unknown>;
  result_summary: string;
}

export interface SimilarPartAttributeComparison {
  attribute: string;
  current_value: string | null;
  suggested_value: string | null;
  status: AttributeComparisonStatus;
}

export interface SimilarPartMatch {
  suggested_project_id: string;
  suggested_project_name: string;
  suggested_part_id: string;
  suggested_part_name: string;
  match_type: SimilarPartMatchType;
  similarity_score: number;
  attribute_comparison: SimilarPartAttributeComparison[];
  ai_recommendation: string;
  reason: string;
}

export interface SimilarPartsAnalysisResponse {
  current_project_id: string;
  current_project_name: string;
  current_part_id: string;
  current_part_name: string;
  current_description: string | null;
  current_specs: Record<string, string>;
  model_used: string;
  notice: string;
  summary: string;
  tool_trace: SimilarPartToolTraceStep[];
  matches: SimilarPartMatch[];
}

export type EmailDraftStatus = 'pending_review' | 'approved' | 'sent' | 'rejected';

export interface EmailDraftItem {
  id: string;
  kind: string;
  po_number: string | null;
  projects: string[];
  supplier: string | null;
  recipient_email: string | null;
  subject: string;
  body: string;
  status: EmailDraftStatus;
  version: number;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
  sent_at: string | null;
  reject_reason: string | null;
}

export interface EmailKpis {
  total: number;
  pending_review: number;
  approved: number;
  sent: number;
  rejected: number;
  total_followups_logged: number;
}

export interface EmailListResponse {
  kpis: EmailKpis;
  drafts: EmailDraftItem[];
  selected_po_followups: PoFollowupEntry[];
}

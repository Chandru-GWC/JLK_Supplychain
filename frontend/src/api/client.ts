import type {
  ConsolidationResponse,
  CreateFollowupResponse,
  EmailDraftItem,
  EmailListResponse,
  OverviewResponse,
  PoDetailResponse,
  PoTrackingResponse,
  PrToPoResponse,
  PrToPoView,
  SimilarPartsAnalysisResponse,
  SimilarPartsAnalyzeRequest,
  SimilarPartsListResponse,
  TodoResponse,
  TodoStage,
  UpdateTodoStageResponse,
} from '../types/api';

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (typeof body?.detail === 'string') {
        detail = body.detail;
      } else if (typeof body?.message === 'string') {
        detail = body.message;
      }
    } catch {
      // keep fallback detail
    }
    throw new ApiError(res.status, detail);
  }

  return (await res.json()) as T;
}

export function fetchOverview(days = 30): Promise<OverviewResponse> {
  return requestJson<OverviewResponse>(`/api/overview${buildQuery({ days })}`);
}

export function fetchTodo(params: {
  days?: number;
  severity?: string;
  type?: string;
  search?: string;
}): Promise<TodoResponse> {
  return requestJson<TodoResponse>(
    `/api/todo${buildQuery({
      days: params.days ?? 90,
      severity: params.severity,
      type: params.type,
      search: params.search,
    })}`
  );
}

export function updateTodoStage(
  id: string,
  stage: TodoStage
): Promise<UpdateTodoStageResponse> {
  return requestJson<UpdateTodoStageResponse>(
    `/api/todo/${encodeURIComponent(id)}/stage`,
    {
      method: 'PATCH',
      body: JSON.stringify({ stage }),
    }
  );
}

export function fetchPrToPo(params: {
  days?: number;
  view?: PrToPoView;
  project?: string;
  status?: string;
  search?: string;
}): Promise<PrToPoResponse> {
  return requestJson<PrToPoResponse>(
    `/api/pr-to-po${buildQuery({
      days: params.days ?? 30,
      view: params.view ?? 'by_project_part',
      project: params.project,
      status: params.status,
      search: params.search,
    })}`
  );
}

export function fetchPoTracking(params: {
  days?: number;
  supplier?: string;
  project?: string;
  status?: string;
  search?: string;
}): Promise<PoTrackingResponse> {
  return requestJson<PoTrackingResponse>(
    `/api/po-tracking${buildQuery({
      days: params.days ?? 90,
      supplier: params.supplier,
      project: params.project,
      status: params.status,
      search: params.search,
    })}`
  );
}

export function fetchPoDetail(poNumber: string): Promise<PoDetailResponse> {
  return requestJson<PoDetailResponse>(
    `/api/po-tracking/${encodeURIComponent(poNumber)}`
  );
}

export function createPoFollowup(
  poNumber: string,
  payload: { note: string; channel?: 'email' | 'phone' | 'portal' }
): Promise<CreateFollowupResponse> {
  return requestJson<CreateFollowupResponse>(
    `/api/po-tracking/${encodeURIComponent(poNumber)}/followup`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function fetchConsolidation(params: {
  days?: number;
  project?: string;
  status?: string;
  search?: string;
}): Promise<ConsolidationResponse> {
  return requestJson<ConsolidationResponse>(
    `/api/consolidation${buildQuery({
      days: params.days ?? 365,
      project: params.project,
      status: params.status,
      search: params.search,
    })}`
  );
}

export function fetchSimilarPartsList(params?: {
  project?: string;
  search?: string;
}): Promise<SimilarPartsListResponse> {
  return requestJson<SimilarPartsListResponse>(
    `/api/consolidation/similar-parts/parts${buildQuery({
      project: params?.project,
      search: params?.search,
    })}`
  );
}

export function analyzeSimilarParts(
  payload: SimilarPartsAnalyzeRequest
): Promise<SimilarPartsAnalysisResponse> {
  return requestJson<SimilarPartsAnalysisResponse>(
    '/api/consolidation/similar-parts/analyze',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function fetchEmails(params?: {
  status?: string;
  po?: string;
  search?: string;
}): Promise<EmailListResponse> {
  return requestJson<EmailListResponse>(
    `/api/emails${buildQuery({
      status: params?.status,
      po: params?.po,
      search: params?.search,
    })}`
  );
}

export function preparePoEmail(poNumber: string): Promise<EmailDraftItem> {
  return requestJson<EmailDraftItem>('/api/emails/prepare', {
    method: 'POST',
    body: JSON.stringify({ po_number: poNumber }),
  });
}

export function updateEmailDraft(
  draftId: string,
  payload: { subject: string; body: string }
): Promise<EmailDraftItem> {
  return requestJson<EmailDraftItem>(`/api/emails/${encodeURIComponent(draftId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function approveEmailDraft(draftId: string): Promise<EmailDraftItem> {
  return requestJson<EmailDraftItem>(
    `/api/emails/${encodeURIComponent(draftId)}/approve`,
    { method: 'POST' }
  );
}

export function sendEmailDraft(draftId: string): Promise<EmailDraftItem> {
  return requestJson<EmailDraftItem>(
    `/api/emails/${encodeURIComponent(draftId)}/send`,
    { method: 'POST' }
  );
}

export function rejectEmailDraft(
  draftId: string,
  reason?: string
): Promise<EmailDraftItem> {
  return requestJson<EmailDraftItem>(
    `/api/emails/${encodeURIComponent(draftId)}/reject`,
    {
      method: 'POST',
      body: JSON.stringify({ reason: reason ?? null }),
    }
  );
}

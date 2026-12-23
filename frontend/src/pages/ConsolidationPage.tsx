import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  HelpCircle,
  Info,
  Layers,
  Loader2,
  Package,
  Search,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  analyzeSimilarParts,
  fetchConsolidation,
  fetchSimilarPartsList,
} from '../api/client';
import {
  CoverageRing,
  EmptyState,
  ErrorBanner,
  KpiCard,
  LoadingGrid,
  PageHeader,
  PeriodSelector,
  StatusBadge,
  formatDate,
  formatNumber,
} from '../components/ui';
import { useRefreshContext } from '../context/RefreshContext';
import type {
  AttributeComparisonStatus,
  ConsolidationResponse,
  DeliveryOutcome,
  PeriodDays,
  SimilarPartMatch,
  SimilarPartMatchType,
  SimilarPartOption,
  SimilarPartsAnalysisResponse,
} from '../types/api';

const OUTCOME_COLORS: Record<DeliveryOutcome, string> = {
  'Delivered On Time': '#10B981',
  'Delivered Late': '#F59E0B',
  'Partially Delivered': '#3B82F6',
  Pending: '#6366F1',
  Overdue: '#E11D48',
};

const PREFERRED_EXAMPLE_PART_IDS = [
  'LEG-PLT-2501',
  'LEG-SHF-2501',
  'LEG-GSK-2502',
  'LEG-SPC-2509',
];

const MATCH_TYPE_META: Record<
  SimilarPartMatchType,
  { label: string; badgeClass: string; barClass: string }
> = {
  exact_match: {
    label: 'Exact Match',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    barClass: 'bg-emerald-500',
  },
  similar_match: {
    label: 'Similar Match',
    badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    barClass: 'bg-indigo-600',
  },
  inconclusive: {
    label: 'Inconclusive',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
    barClass: 'bg-amber-500',
  },
};

function partOptionKey(part: Pick<SimilarPartOption, 'project_id' | 'part_id'>): string {
  return `${part.project_id}::${part.part_id}`;
}

function matchRowKey(match: SimilarPartMatch, index: number): string {
  return `${match.suggested_project_id}::${match.suggested_part_id}::${index}`;
}

function AttributeStatusPill({ status }: { status: AttributeComparisonStatus }) {
  if (status === 'match') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
        <CheckCircle2 className="h-3 w-3 shrink-0" />
        Match
      </span>
    );
  }
  if (status === 'diff') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
        <XCircle className="h-3 w-3 shrink-0" />
        Diff
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
      <HelpCircle className="h-3 w-3 shrink-0" />
      Missing
    </span>
  );
}

type ConsolidationTab = 'by_project' | 'by_product_po' | 'similar_parts';

export function ConsolidationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [days, setDays] = useState<PeriodDays>(365);
  const [tab, setTab] = useState<ConsolidationTab>(() => {
    const t = searchParams.get('tab');
    if (t === 'by_product_po' || t === 'similar_parts') return t;
    return 'by_project';
  });
  const [projectFilter, setProjectFilter] = useState<string>(
    searchParams.get('project') ?? ''
  );
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get('status') ?? ''
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    searchParams.get('search') ?? ''
  );

  const [data, setData] = useState<ConsolidationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Similar Parts tab state
  const [partsOptions, setPartsOptions] = useState<SimilarPartOption[]>([]);
  const [partsLoading, setPartsLoading] = useState(false);
  const [partsLoadedOnce, setPartsLoadedOnce] = useState(false);
  const [partsError, setPartsError] = useState<string | null>(null);
  const [partProjectFilter, setPartProjectFilter] = useState('');
  const [partSearchInput, setPartSearchInput] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedPart, setSelectedPart] = useState<SimilarPartOption | null>(
    null
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analysis, setAnalysis] =
    useState<SimilarPartsAnalysisResponse | null>(null);
  const [expandedMatches, setExpandedMatches] = useState<
    Record<string, boolean>
  >({});
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const { refreshToken, setIsRefreshing } = useRefreshContext();

  const latestRequest = useRef(0);

  const loadData = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setIsRefreshing(true);
    setError(null);
    try {
      const res = await fetchConsolidation({
        days,
        project: projectFilter || undefined,
        status: statusFilter || undefined,
        search: searchQuery || undefined,
      });
      if (requestId !== latestRequest.current) return;
      setData(res);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load Consolidation analytics'
      );
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [days, projectFilter, statusFilter, searchQuery, setIsRefreshing]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshToken]);

  const loadSimilarParts = useCallback(async () => {
    setPartsLoading(true);
    setPartsError(null);
    try {
      const res = await fetchSimilarPartsList();
      setPartsOptions(res.parts);
      setPartsLoadedOnce(true);
    } catch (err) {
      setPartsError(
        err instanceof Error
          ? err.message
          : 'Failed to load historical parts catalog'
      );
    } finally {
      setPartsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'similar_parts' && !partsLoadedOnce && !partsLoading) {
      void loadSimilarParts();
    }
  }, [tab, partsLoadedOnce, partsLoading, loadSimilarParts]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const next = new URLSearchParams();
    if (tab !== 'by_project') next.set('tab', tab);
    if (projectFilter) next.set('project', projectFilter);
    if (statusFilter) next.set('status', statusFilter);
    if (searchQuery) next.set('search', searchQuery);
    setSearchParams(next, { replace: true });
  }, [tab, projectFilter, statusFilter, searchQuery, setSearchParams]);

  const availablePartProjects = useMemo(() => {
    const seen = new Map<string, string>();
    for (const part of partsOptions) {
      if (!seen.has(part.project_id)) {
        seen.set(part.project_id, part.project_name);
      }
    }
    return Array.from(seen.entries()).map(([project_id, project_name]) => ({
      project_id,
      project_name,
    }));
  }, [partsOptions]);

  const filteredPartOptions = useMemo(() => {
    const needle = partSearchInput.trim().toLowerCase();
    return partsOptions.filter((part) => {
      if (partProjectFilter && part.project_id !== partProjectFilter) {
        return false;
      }
      if (!needle) return true;
      return (
        part.project_id.toLowerCase().includes(needle) ||
        part.project_name.toLowerCase().includes(needle) ||
        part.part_id.toLowerCase().includes(needle) ||
        part.part_name.toLowerCase().includes(needle) ||
        (part.category ?? '').toLowerCase().includes(needle) ||
        (part.description ?? '').toLowerCase().includes(needle)
      );
    });
  }, [partsOptions, partProjectFilter, partSearchInput]);

  const quickPickExamples = useMemo(() => {
    if (partsOptions.length === 0) return [];
    const picked: SimilarPartOption[] = [];
    const seenKeys = new Set<string>();
    for (const preferredId of PREFERRED_EXAMPLE_PART_IDS) {
      const found = partsOptions.find((p) => p.part_id === preferredId);
      if (found && !seenKeys.has(partOptionKey(found))) {
        picked.push(found);
        seenKeys.add(partOptionKey(found));
      }
    }
    for (const part of partsOptions) {
      if (picked.length >= 4) break;
      const key = partOptionKey(part);
      if (!seenKeys.has(key)) {
        picked.push(part);
        seenKeys.add(key);
      }
    }
    return picked.slice(0, 4);
  }, [partsOptions]);

  const runAnalysis = useCallback(async (target: SimilarPartOption) => {
    setSelectedPart(target);
    setDropdownOpen(false);
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await analyzeSimilarParts({
        project_id: target.project_id,
        part_id: target.part_id,
      });
      setAnalysis(res);
      const initialExpanded: Record<string, boolean> = {};
      if (res.matches.length > 0) {
        initialExpanded[matchRowKey(res.matches[0], 0)] = true;
      }
      setExpandedMatches(initialExpanded);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : 'Failed to run AI part comparison'
      );
    } finally {
      setAnalyzing(false);
    }
  }, []);

  const toggleMatchExpanded = (key: string) => {
    setExpandedMatches((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <div>
      <PageHeader
        title="Delivery Performance Consolidation"
        subtitle="Consolidated delivery outcomes, on-time performance, and project delay tracking across purchase orders."
        accentColor="bg-blue-600"
        right={
          <PeriodSelector
            value={days}
            onChange={setDays}
            options={[
              { label: 'Last 90 days', value: 90 },
              { label: 'Last 12 months', value: 365 },
              { label: 'All time', value: 0 },
            ]}
          />
        }
      />

      {error && (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={loadData} />
        </div>
      )}

      {loading && !data ? (
        <LoadingGrid cards={5} withCharts />
      ) : data ? (
        <div className="space-y-5">
          {/* 1) KPIs FIRST */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <KpiCard
              label="Total Ordered"
              value={formatNumber(data.kpis.total_ordered_qty)}
              subtitle="Ordered units in period"
              icon={<Package className="h-4 w-4" />}
              tone="blue"
            />
            <KpiCard
              label="Total Delivered"
              value={formatNumber(data.kpis.total_delivered_qty)}
              subtitle="Received units verified"
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="emerald"
            />
            <KpiCard
              label="Total Pending"
              value={formatNumber(data.kpis.total_pending_qty)}
              subtitle="Remaining units open"
              icon={<Clock className="h-4 w-4" />}
              tone="amber"
            />
            <KpiCard
              label="Total Overdue"
              value={formatNumber(data.kpis.total_overdue_count)}
              subtitle="PO lines past due date"
              icon={<AlertTriangle className="h-4 w-4" />}
              tone="red"
              onClick={() => {
                setTab('by_product_po');
                setStatusFilter((prev) =>
                  prev === 'Overdue' ? '' : 'Overdue'
                );
              }}
            />
            <KpiCard
              label="On-Time Delivery"
              value={`${data.kpis.on_time_delivery_pct.toFixed(1)}%`}
              subtitle="Delivered on or before due date"
              icon={<Award className="h-4 w-4" />}
              tone="indigo"
              rightSlot={
                <CoverageRing percentage={data.kpis.on_time_delivery_pct} />
              }
            />
          </div>

          {/* 2) CHARTS SECOND */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Delivery Outcome Breakdown */}
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Delivery Outcome Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                Classification across delivered, partial, pending &amp; overdue lines
              </p>

              <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
                <div className="relative h-44 w-44 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.outcome_breakdown}
                        dataKey="count"
                        nameKey="outcome"
                        innerRadius={48}
                        outerRadius={72}
                        paddingAngle={2}
                      >
                        {data.outcome_breakdown.map((entry) => (
                          <Cell
                            key={entry.outcome}
                            fill={OUTCOME_COLORS[entry.outcome]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #E2E8F0',
                          backgroundColor: '#FFFFFF',
                          fontSize: '12px',
                          color: '#0F172A',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] text-slate-400">on-time</span>
                    <span className="tabular-nums text-base font-bold text-slate-900">
                      {data.kpis.on_time_delivery_pct.toFixed(0)}%
                    </span>
                  </div>
                </div>

                <div className="w-full flex-1 space-y-2.5 text-xs">
                  {data.outcome_breakdown.map((row) => (
                    <div
                      key={row.outcome}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: OUTCOME_COLORS[row.outcome],
                          }}
                        />
                        {row.outcome}
                      </span>
                      <span className="tabular-nums text-slate-500">
                        <strong className="text-slate-900">
                          {formatNumber(row.count)}
                        </strong>{' '}
                        <span className="text-slate-400">
                          ({formatNumber(row.qty)} qty)
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Project Delivery Performance & Delays */}
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-7">
              <div className="mb-1 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Project Delivery Performance &amp; Delays
                  </h2>
                  <p className="text-xs text-slate-500">
                    On-time vs late/overdue and pending PO lines by project
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    On Time
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    Late / Overdue
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    Pending / Partial
                  </span>
                </div>
              </div>

              {data.project_performance_chart.length === 0 ? (
                <EmptyState
                  title="No project delivery records"
                  description="Expand the time period or clear filters."
                />
              ) : (
                <div className="mt-3 h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.project_performance_chart.slice(0, 8)}
                      margin={{ top: 8, right: 10, left: -16, bottom: 8 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#E2E8F0"
                      />
                      <XAxis
                        dataKey="project_id"
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #E2E8F0',
                          backgroundColor: '#FFFFFF',
                          fontSize: '12px',
                          color: '#0F172A',
                        }}
                      />
                      <Bar
                        dataKey="on_time"
                        name="On Time"
                        stackId="perf"
                        fill="#10B981"
                      />
                      <Bar
                        dataKey="pending_or_partial"
                        name="Pending / Partial"
                        stackId="perf"
                        fill="#3B82F6"
                      />
                      <Bar
                        dataKey="late_or_overdue"
                        name="Late / Overdue"
                        stackId="perf"
                        fill="#E11D48"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* 3) TABLE BELOW */}
          <div className="rounded-xl border border-slate-200/85 bg-white shadow-2xs">
            <div className="border-b border-slate-100 p-5">
              <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                <div className="inline-flex w-fit rounded-lg border border-slate-200 bg-slate-100/80 p-0.5">
                  <button
                    type="button"
                    onClick={() => setTab('by_project')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                      tab === 'by_project'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    By Project ({data.by_project.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('by_product_po')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                      tab === 'by_product_po'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    By Product &amp; PO ({data.by_product_po.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('similar_parts')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                      tab === 'similar_parts'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles
                      className={`h-3.5 w-3.5 ${
                        tab === 'similar_parts' ? 'text-indigo-600' : 'text-indigo-500'
                      }`}
                    />
                    Similar Parts
                  </button>
                </div>

                {tab === 'similar_parts' ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-medium text-indigo-700">
                    <Info className="h-3.5 w-3.5 shrink-0" />
                    Suggest-Only AI Comparison · Engineering Approval Required
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search project, PO, part..."
                        className="w-56 rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                      />
                    </div>

                    <select
                      aria-label="Filter by project"
                      value={projectFilter}
                      onChange={(e) => setProjectFilter(e.target.value)}
                      className="max-w-[200px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="">All projects</option>
                      {data.projects.map((p) => (
                        <option key={p.project_id} value={p.project_id}>
                          {p.project_id} — {p.project_name}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by delivery outcome"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="">All outcomes</option>
                      <option value="Delivered On Time">Delivered On Time</option>
                      <option value="Delivered Late">Delivered Late</option>
                      <option value="Partially Delivered">Partially Delivered</option>
                      <option value="Pending">Pending</option>
                      <option value="Overdue">Overdue</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {tab === 'similar_parts' ? (
              <div className="space-y-5 p-5">
                {/* Selector Bar */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                    <div className="w-full lg:w-56">
                      <label
                        htmlFor="similar-parts-project-filter"
                        className="mb-1 block text-[11px] font-medium text-slate-600"
                      >
                        Project Scope
                      </label>
                      <select
                        id="similar-parts-project-filter"
                        value={partProjectFilter}
                        onChange={(e) => setPartProjectFilter(e.target.value)}
                        disabled={partsLoading}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none disabled:opacity-60"
                      >
                        <option value="">
                          All projects ({partsOptions.length} parts)
                        </option>
                        {availablePartProjects.map((proj) => (
                          <option key={proj.project_id} value={proj.project_id}>
                            {proj.project_name} ({proj.project_id})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="relative flex-1" ref={dropdownRef}>
                      <label
                        htmlFor="similar-parts-search-selector"
                        className="mb-1 block text-[11px] font-medium text-slate-600"
                      >
                        Select Part to Compare Across Historical Projects
                      </label>
                      <div className="relative flex items-center">
                        <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
                        <input
                          id="similar-parts-search-selector"
                          type="text"
                          value={
                            dropdownOpen
                              ? partSearchInput
                              : selectedPart
                                ? `${selectedPart.project_name} — ${selectedPart.part_id}: ${selectedPart.part_name}`
                                : partSearchInput
                          }
                          onFocus={() => {
                            setDropdownOpen(true);
                          }}
                          onChange={(e) => {
                            setPartSearchInput(e.target.value);
                            setDropdownOpen(true);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setDropdownOpen(false);
                            }
                          }}
                          placeholder={
                            partsLoading
                              ? 'Loading parts catalog...'
                              : 'Search by Project, Part ID, or Part Name...'
                          }
                          disabled={partsLoading}
                          className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-16 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none disabled:opacity-60"
                        />
                        <div className="absolute right-2 flex items-center gap-1">
                          {(selectedPart || partSearchInput) && (
                            <button
                              type="button"
                              aria-label="Clear selected part"
                              onClick={() => {
                                setSelectedPart(null);
                                setPartSearchInput('');
                                setDropdownOpen(true);
                              }}
                              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label="Toggle part options"
                            onClick={() => setDropdownOpen((prev) => !prev)}
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <ChevronDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {dropdownOpen && (
                        <div className="absolute z-30 mt-1.5 max-h-72 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                          <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500">
                            <span>
                              {filteredPartOptions.length} matching part
                              {filteredPartOptions.length === 1 ? '' : 's'}
                            </span>
                            <span>Format: Project — Part ID: Part Name</span>
                          </div>
                          {filteredPartOptions.length === 0 ? (
                            <div className="px-4 py-6 text-center text-xs text-slate-400">
                              No parts match your search criteria.
                            </div>
                          ) : (
                            <ul className="divide-y divide-slate-100">
                              {filteredPartOptions.slice(0, 100).map((part) => {
                                const isSelected =
                                  selectedPart &&
                                  partOptionKey(selectedPart) ===
                                    partOptionKey(part);
                                return (
                                  <li key={partOptionKey(part)}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedPart(part);
                                        setPartSearchInput('');
                                        setDropdownOpen(false);
                                      }}
                                      className={`flex w-full flex-col gap-0.5 px-3 py-2 text-left text-xs transition hover:bg-slate-50 ${
                                        isSelected ? 'bg-indigo-50/70' : ''
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-semibold text-slate-900">
                                          {part.project_name} ({part.project_id}) —{' '}
                                          <span className="text-indigo-600">
                                            {part.part_id}
                                          </span>
                                          : {part.part_name}
                                        </span>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                          {part.category && (
                                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                                              {part.category}
                                            </span>
                                          )}
                                          <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 uppercase">
                                            {part.source}
                                          </span>
                                        </div>
                                      </div>
                                      {part.description && (
                                        <span className="line-clamp-1 text-[11px] text-slate-500">
                                          {part.description}
                                        </span>
                                      )}
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!selectedPart || analyzing || partsLoading}
                      onClick={() => {
                        if (selectedPart) void runAnalysis(selectedPart);
                      }}
                      className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                    >
                      {analyzing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      Run AI Part Comparison
                    </button>
                  </div>

                  {/* Quick-pick example chips */}
                  {quickPickExamples.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3">
                      <span className="text-[11px] font-medium text-slate-500">
                        Quick-pick examples:
                      </span>
                      {quickPickExamples.map((ex) => {
                        const active =
                          selectedPart &&
                          partOptionKey(selectedPart) === partOptionKey(ex);
                        return (
                          <button
                            key={partOptionKey(ex)}
                            type="button"
                            disabled={analyzing}
                            onClick={() => void runAnalysis(ex)}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-50 ${
                              active
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50'
                            }`}
                          >
                            <span className="font-semibold">{ex.part_id}</span>
                            <span className={active ? 'text-indigo-200' : 'text-slate-400'}>·</span>
                            <span className="max-w-[160px] truncate">
                              {ex.part_name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {partsError && (
                  <ErrorBanner message={partsError} onRetry={loadSimilarParts} />
                )}

                {analyzeError && (
                  <ErrorBanner
                    message={analyzeError}
                    onRetry={
                      selectedPart ? () => void runAnalysis(selectedPart) : undefined
                    }
                  />
                )}

                {analyzing ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/60 px-6 py-12 text-center">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-indigo-600 shadow-2xs">
                      <Loader2 className="h-5 w-5 animate-spin" />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      Running LangGraph + Domo AI agent across all historical
                      projects...
                    </p>
                    <p className="mt-1 max-w-md text-xs text-slate-500">
                      Inspecting physical dimensions, material specs, and
                      historical BOM, PR, and PO records.
                    </p>
                  </div>
                ) : analysis ? (
                  <div className="space-y-4">
                    {/* Current Part Spec Card */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-start">
                        <div>
                          <div className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-indigo-600" />
                            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                              Current Part Specifications
                            </span>
                          </div>
                          <h3 className="mt-1 text-sm font-semibold text-slate-900">
                            {analysis.current_part_name}{' '}
                            <span className="font-mono text-xs font-medium text-indigo-600">
                              ({analysis.current_part_id})
                            </span>
                          </h3>
                          <p className="text-xs text-slate-500">
                            Project: {analysis.current_project_name} (
                            {analysis.current_project_id})
                          </p>
                          {analysis.current_description && (
                            <p className="mt-1.5 text-xs text-slate-600">
                              {analysis.current_description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3">
                        {Object.keys(analysis.current_specs).length === 0 ? (
                          <p className="text-xs text-slate-400">
                            No structured physical specifications extracted for
                            this part.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {Object.entries(analysis.current_specs).map(
                              ([key, val]) => (
                                <span
                                  key={key}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-800"
                                >
                                  <span className="font-medium text-slate-500">
                                    {key}:
                                  </span>
                                  <span className="font-semibold text-slate-900">
                                    {val}
                                  </span>
                                </span>
                              )
                            )}
                          </div>
                        )}
                      </div>

                      {analysis.summary && (
                        <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/40 px-3 py-2 text-xs text-slate-800">
                          <span className="font-semibold text-indigo-700">
                            AI Summary:{' '}
                          </span>
                          {analysis.summary}
                        </div>
                      )}
                    </div>

                    {/* Similar Parts Results Table & Expandable Attribute Comparison */}
                    {analysis.matches.length === 0 ? (
                      <EmptyState
                        title="No historical reuse matches found"
                        description={
                          analysis.summary ||
                          'The AI agent checked historical projects and found no comparable parts or specifications were inconclusive.'
                        }
                      />
                    ) : (
                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <div className="border-b border-slate-100 bg-slate-50/75 px-4 py-2.5 text-xs font-semibold text-slate-800">
                          Candidate Historical Matches ({analysis.matches.length})
                          — Click any row to inspect attribute comparison
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-slate-100 bg-slate-50/75 text-slate-500">
                              <tr>
                                <th className="w-8 px-3 py-2.5" />
                                <th className="px-4 py-2.5 font-medium">
                                  Current Project / Part
                                </th>
                                <th className="px-4 py-2.5 font-medium">
                                  Suggested Project / Part
                                </th>
                                <th className="px-4 py-2.5 font-medium">
                                  Match Type
                                </th>
                                <th className="px-4 py-2.5 font-medium">
                                  Similarity Score
                                </th>
                                <th className="px-4 py-2.5 font-medium">
                                  AI Recommendation &amp; Reason
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {analysis.matches.map((match, idx) => {
                                const rKey = matchRowKey(match, idx);
                                const isExpanded = !!expandedMatches[rKey];
                                const meta =
                                  MATCH_TYPE_META[match.match_type] ??
                                  MATCH_TYPE_META.inconclusive;
                                const score = Math.max(
                                  0,
                                  Math.min(100, Math.round(match.similarity_score))
                                );

                                return (
                                  <Fragment key={rKey}>
                                    <tr
                                      onClick={() => toggleMatchExpanded(rKey)}
                                      className="cursor-pointer transition hover:bg-slate-50/80"
                                    >
                                      <td className="px-3 py-3 text-slate-400">
                                        {isExpanded ? (
                                          <ChevronDown className="h-4 w-4 text-indigo-600" />
                                        ) : (
                                          <ChevronRight className="h-4 w-4" />
                                        )}
                                      </td>
                                      <td className="px-4 py-3 align-top">
                                        <div className="font-semibold text-slate-900">
                                          {analysis.current_part_name}
                                        </div>
                                        <div className="font-mono text-[11px] text-slate-600">
                                          {analysis.current_part_id}
                                        </div>
                                        <div className="text-[11px] text-slate-400">
                                          {analysis.current_project_name}
                                        </div>
                                      </td>
                                      <td className="px-4 py-3 align-top">
                                        <div className="font-semibold text-slate-900">
                                          {match.suggested_part_name}
                                        </div>
                                        <div className="font-mono text-[11px] font-medium text-indigo-600">
                                          {match.suggested_part_id}
                                        </div>
                                        <div className="text-[11px] text-slate-400">
                                          {match.suggested_project_name} (
                                          {match.suggested_project_id})
                                        </div>
                                      </td>
                                      <td className="px-4 py-3 align-top">
                                        <span
                                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.badgeClass}`}
                                        >
                                          {meta.label}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 align-top">
                                        <div className="flex items-center gap-2">
                                          <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                                            <div
                                              className={`h-full rounded-full ${meta.barClass}`}
                                              style={{ width: `${score}%` }}
                                            />
                                          </div>
                                          <span className="tabular-nums font-semibold text-slate-900">
                                            {score}%
                                          </span>
                                        </div>
                                      </td>
                                      <td className="max-w-md px-4 py-3 align-top">
                                        <div className="font-semibold text-slate-900">
                                          {match.ai_recommendation}
                                        </div>
                                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                                          {match.reason}
                                        </p>
                                      </td>
                                    </tr>

                                    {isExpanded && (
                                      <tr className="bg-slate-50/60">
                                        <td colSpan={6} className="px-6 py-4">
                                          <div className="rounded-xl border border-slate-200 bg-white p-4">
                                            <div className="mb-3 flex flex-col justify-between gap-2 border-b border-slate-100 pb-2.5 sm:flex-row sm:items-center">
                                              <h4 className="text-xs font-semibold text-slate-900">
                                                Attribute Comparison:{' '}
                                                <span className="font-mono text-slate-500">
                                                  {analysis.current_part_id}
                                                </span>{' '}
                                                vs{' '}
                                                <span className="font-mono text-indigo-600">
                                                  {match.suggested_part_id}
                                                </span>
                                              </h4>
                                              <span className="text-[11px] text-slate-400">
                                                {
                                                  match.attribute_comparison
                                                    .length
                                                }{' '}
                                                attributes compared
                                              </span>
                                            </div>

                                            {match.attribute_comparison.length ===
                                            0 ? (
                                              <p className="text-xs text-slate-400">
                                                No attribute-level comparison
                                                rows returned for this match.
                                              </p>
                                            ) : (
                                              <div className="overflow-x-auto">
                                                <table className="w-full text-left text-xs">
                                                  <thead className="bg-slate-50/75 text-slate-500">
                                                    <tr>
                                                      <th className="px-3 py-2 font-medium">
                                                        Attribute
                                                      </th>
                                                      <th className="px-3 py-2 font-medium">
                                                        Current Part (
                                                        {analysis.current_part_id}
                                                        )
                                                      </th>
                                                      <th className="px-3 py-2 font-medium">
                                                        Suggested Part (
                                                        {match.suggested_part_id}
                                                        )
                                                      </th>
                                                      <th className="px-3 py-2 font-medium">
                                                        Status
                                                      </th>
                                                    </tr>
                                                  </thead>
                                                  <tbody className="divide-y divide-slate-100">
                                                    {match.attribute_comparison.map(
                                                      (attr) => (
                                                        <tr
                                                          key={attr.attribute}
                                                          className="hover:bg-slate-50/80"
                                                        >
                                                          <td className="px-3 py-2 font-medium text-slate-900">
                                                            {attr.attribute}
                                                          </td>
                                                          <td className="px-3 py-2 text-slate-600">
                                                            {attr.current_value ?? (
                                                              <span className="text-slate-400 italic">
                                                                Missing
                                                              </span>
                                                            )}
                                                          </td>
                                                          <td className="px-3 py-2 text-slate-600">
                                                            {attr.suggested_value ?? (
                                                              <span className="text-slate-400 italic">
                                                                Missing
                                                              </span>
                                                            )}
                                                          </td>
                                                          <td className="px-3 py-2">
                                                            <AttributeStatusPill
                                                              status={attr.status}
                                                            />
                                                          </td>
                                                        </tr>
                                                      )
                                                    )}
                                                  </tbody>
                                                </table>
                                              </div>
                                            )}

                                            <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
                                              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5">
                                                <div className="text-[11px] font-semibold text-slate-500 uppercase">
                                                  AI Recommendation
                                                </div>
                                                <div className="mt-0.5 text-xs font-medium text-slate-900">
                                                  {match.ai_recommendation}
                                                </div>
                                              </div>
                                              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5">
                                                <div className="text-[11px] font-semibold text-slate-500 uppercase">
                                                  Reason for Recommendation
                                                </div>
                                                <div className="mt-0.5 text-xs text-slate-600">
                                                  {match.reason}
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        </td>
                                      </tr>
                                    )}
                                  </Fragment>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <EmptyState
                    title="Select a part to check historical reuse opportunities"
                    description="Choose any part from the searchable selector above (or click a quick-pick example) and run the AI Part Comparison agent. Results are read-only suggestions requiring engineering approval."
                  />
                )}
              </div>
            ) : tab === 'by_project' ? (
              data.by_project.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No project consolidation records"
                    description="Adjust filters or expand the selected period."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/75 text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-medium">Project</th>
                        <th className="px-4 py-3 text-right font-medium">POs</th>
                        <th className="px-4 py-3 text-right font-medium">Ordered</th>
                        <th className="px-4 py-3 text-right font-medium">Delivered</th>
                        <th className="px-4 py-3 text-right font-medium">Pending</th>
                        <th className="px-4 py-3 text-right font-medium">Overdue POs</th>
                        <th className="px-4 py-3 text-right font-medium">On-Time %</th>
                        <th className="px-4 py-3 text-right font-medium">Avg / Max Delay</th>
                        <th className="px-4 py-3 font-medium">Delay Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.by_project.map((row) => (
                        <tr key={row.project_id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">
                              {row.project_name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {row.project_id}
                            </div>
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-medium text-slate-600">
                            {formatNumber(row.total_pos)}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-medium text-slate-900">
                            {formatNumber(row.total_ordered_qty)}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-medium text-emerald-700">
                            {formatNumber(row.total_delivered_qty)}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-medium text-amber-700">
                            {formatNumber(row.total_pending_qty)}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-semibold text-rose-600">
                            {formatNumber(row.overdue_pos)}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-semibold text-slate-900">
                            {row.on_time_pct.toFixed(1)}%
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right text-slate-500">
                            {row.avg_delay_days.toFixed(1)}d / {row.max_delay_days}d
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={row.delay_status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : data.by_product_po.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No PO line records match filters"
                  description="Adjust filters or expand the selected period."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/75 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">PO Number / Date</th>
                      <th className="px-4 py-3 font-medium">Project</th>
                      <th className="px-4 py-3 font-medium">Supplier</th>
                      <th className="px-4 py-3 font-medium">Part</th>
                      <th className="px-4 py-3 text-right font-medium">Ordered</th>
                      <th className="px-4 py-3 text-right font-medium">Delivered</th>
                      <th className="px-4 py-3 text-right font-medium">Pending</th>
                      <th className="px-4 py-3 font-medium">Expected vs Actual</th>
                      <th className="px-4 py-3 text-right font-medium">Delay</th>
                      <th className="px-4 py-3 font-medium">Classification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.by_product_po.map((row) => (
                      <tr
                        key={`${row.po_number}-${row.part_id}`}
                        className="hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">
                            {row.po_number}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatDate(row.po_date)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="max-w-[160px] truncate font-medium text-slate-900">
                            {row.project_name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {row.project_id}
                          </div>
                        </td>
                        <td className="max-w-[160px] truncate px-4 py-3 text-slate-600">
                          {row.supplier_name}
                        </td>
                        <td className="px-4 py-3">
                          <div className="max-w-[160px] truncate font-medium text-slate-900">
                            {row.part_name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {row.part_id}
                          </div>
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right font-medium text-slate-900">
                          {formatNumber(row.ordered_qty)}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right font-medium text-emerald-700">
                          {formatNumber(row.delivered_qty)}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right font-medium text-amber-700">
                          {formatNumber(row.pending_qty)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-slate-600">
                            Exp: {formatDate(row.expected_delivery_date)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Act: {formatDate(row.actual_delivery_date)}
                          </div>
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right font-semibold">
                          {row.delay_days > 0 ? (
                            <span className="text-rose-600">
                              +{row.delay_days}d
                            </span>
                          ) : (
                            <span className="text-emerald-600">0d</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={row.outcome} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Layers,
  PieChart as PieChartIcon,
  Search,
  ShoppingCart,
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
import { fetchPrToPo } from '../api/client';
import {
  EmptyState,
  ErrorBanner,
  KpiCard,
  LoadingGrid,
  PageHeader,
  PeriodSelector,
  StatusBadge,
  formatDate,
  formatNumber,
  parsePeriodDays,
} from '../components/ui';
import { useRefreshContext } from '../context/RefreshContext';
import type {
  MaterialAvailabilityStatus,
  PeriodDays,
  PrToPoResponse,
  PrToPoView,
} from '../types/api';

const STATUS_COLORS: Record<MaterialAvailabilityStatus, string> = {
  'Fully Covered': '#10B981',
  'Partially Covered': '#D97706',
  Short: '#E11D48',
};

export function PrToPoPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [days, setDays] = useState<PeriodDays>(() =>
    parsePeriodDays(searchParams.get('days'), 30)
  );
  const [view, setView] = useState<PrToPoView>('by_project_part');
  const [projectFilter, setProjectFilter] = useState<string>(
    searchParams.get('project') ?? ''
  );
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get('status') ?? ''
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    searchParams.get('search') ?? ''
  );

  const [data, setData] = useState<PrToPoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { refreshToken, setIsRefreshing } = useRefreshContext();

  const latestRequest = useRef(0);

  const loadData = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setIsRefreshing(true);
    setError(null);
    try {
      const res = await fetchPrToPo({
        days,
        view,
        project: projectFilter || undefined,
        status: statusFilter || undefined,
        search: searchQuery || undefined,
      });
      if (requestId !== latestRequest.current) return;
      setData(res);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(
        err instanceof Error ? err.message : 'Failed to load PR to PO check'
      );
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [days, view, projectFilter, statusFilter, searchQuery, setIsRefreshing]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshToken]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (days !== 30) next.set('days', String(days));
    if (projectFilter) next.set('project', projectFilter);
    if (statusFilter) next.set('status', statusFilter);
    if (searchQuery) next.set('search', searchQuery);
    setSearchParams(next, { replace: true });
  }, [days, projectFilter, statusFilter, searchQuery, setSearchParams]);

  return (
    <div>
      <PageHeader
        title="PR to PO Check"
        subtitle="Requisition coverage from floor WIP, RM stock and open purchase orders — without double-counting shared inventory."
        accentColor="bg-emerald-600"
        right={
          <PeriodSelector
            value={days}
            onChange={setDays}
            options={[
              { label: 'Last 30 days', value: 30 },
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
              label="Total Requisition Lines"
              value={formatNumber(data.kpis.total_requisition_lines)}
              subtitle={`${formatNumber(data.kpis.total_requisitions)} requisitions`}
              icon={<ClipboardList className="h-4 w-4" />}
              tone="indigo"
            />
            <KpiCard
              label="Fully Covered"
              value={formatNumber(data.kpis.fully_covered)}
              subtitle={
                data.kpis.total_requisition_lines > 0
                  ? `${((data.kpis.fully_covered / data.kpis.total_requisition_lines) * 100).toFixed(1)}% of lines`
                  : '0% of lines'
              }
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="emerald"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'Fully Covered' ? '' : 'Fully Covered'
                )
              }
            />
            <KpiCard
              label="Partially Covered"
              value={formatNumber(data.kpis.partially_covered)}
              subtitle={
                data.kpis.total_requisition_lines > 0
                  ? `${((data.kpis.partially_covered / data.kpis.total_requisition_lines) * 100).toFixed(1)}% of lines`
                  : '0% of lines'
              }
              icon={<PieChartIcon className="h-4 w-4" />}
              tone="amber"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'Partially Covered' ? '' : 'Partially Covered'
                )
              }
            />
            <KpiCard
              label="Short"
              value={formatNumber(data.kpis.short)}
              subtitle={
                data.kpis.total_requisition_lines > 0
                  ? `${((data.kpis.short / data.kpis.total_requisition_lines) * 100).toFixed(1)}% of lines`
                  : '0% of lines'
              }
              icon={<AlertCircle className="h-4 w-4" />}
              tone="red"
              onClick={() =>
                setStatusFilter((prev) => (prev === 'Short' ? '' : 'Short'))
              }
            />
            <KpiCard
              label="Remaining to Order"
              value={formatNumber(data.kpis.remaining_to_order_qty)}
              subtitle={`units across ${formatNumber(data.kpis.shortage_parts_count)} parts`}
              icon={<ShoppingCart className="h-4 w-4" />}
              tone="blue"
            />
          </div>

          {/* 2) CHARTS SECOND */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Coverage Status Distribution */}
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Coverage Status Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Breakdown of requisition demand lines by material availability
              </p>

              <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
                <div className="relative h-44 w-44 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.coverage_distribution}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={48}
                        outerRadius={72}
                        paddingAngle={2}
                      >
                        {data.coverage_distribution.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={STATUS_COLORS[entry.status]}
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
                    <span className="text-[10px] text-slate-400">lines</span>
                    <span className="tabular-nums text-lg font-bold text-slate-900">
                      {formatNumber(data.kpis.total_requisition_lines)}
                    </span>
                  </div>
                </div>

                <div className="w-full flex-1 space-y-3 text-xs">
                  {data.coverage_distribution.map((item) => (
                    <div key={item.status}>
                      <div className="mb-1 flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor: STATUS_COLORS[item.status],
                            }}
                          />
                          {item.status}
                        </span>
                        <span className="tabular-nums text-slate-500">
                          <strong className="text-slate-900">
                            {formatNumber(item.count)}
                          </strong>{' '}
                          ({item.percentage.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: STATUS_COLORS[item.status],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Top Projects by Shortage */}
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Top Projects by Shortage
                  </h2>
                  <p className="text-xs text-slate-500">
                    Required procurement units remaining after WIP, RM &amp; open PO allocation
                  </p>
                </div>
              </div>

              {data.top_projects_by_shortage.length === 0 ? (
                <EmptyState
                  title="No shortages found"
                  description="All active project requisitions are fully covered."
                />
              ) : (
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.top_projects_by_shortage.slice(0, 7)}
                      margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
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
                        dataKey="required_qty"
                        name="Required Qty"
                        fill="#CBD5E1"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="shortage_qty"
                        name="Shortage (To Order)"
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
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Material Coverage &amp; Shortage Table
                  </h2>
                  <p className="text-xs text-slate-500">
                    Inspect requisition coverage and net procurement quantity needed
                  </p>
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-3.5 rounded-full bg-emerald-600" />
                    Stock (WIP + RM)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-3.5 rounded-full bg-blue-500" />
                    Open PO
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-3.5 rounded-full bg-rose-400" />
                    Remaining to order
                  </span>
                </div>
              </div>

              {/* View Tabs & Filters */}
              <div className="mt-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                <div className="inline-flex w-fit rounded-lg border border-slate-200 bg-slate-100/80 p-0.5">
                  {[
                    { key: 'by_project_part' as const, label: 'By Project & Part' },
                    { key: 'by_project' as const, label: 'By Project' },
                    { key: 'by_requisition' as const, label: 'By Requisition' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setView(tab.key)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                        view === tab.key
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search project, part, PR..."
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
                    aria-label="Filter by coverage status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">All statuses ({data.rows.length})</option>
                    <option value="Fully Covered">Fully Covered</option>
                    <option value="Partially Covered">Partially Covered</option>
                    <option value="Short">Short</option>
                  </select>
                </div>
              </div>
            </div>

            {data.rows.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No matching requisition rows"
                  description="Try adjusting your project, status, or search filter."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/75 text-slate-500">
                    <tr>
                      {view === 'by_requisition' && (
                        <th className="px-4 py-3 font-medium">PR Number</th>
                      )}
                      <th className="px-4 py-3 font-medium">Project</th>
                      <th className="px-4 py-3 font-medium">
                        {view === 'by_project' ? 'Scope / Lines' : 'Part'}
                      </th>
                      <th className="px-4 py-3 text-right font-medium">
                        Total Required
                      </th>
                      <th className="px-4 py-3 text-right font-medium">
                        Available (WIP / RM / Open PO)
                      </th>
                      <th className="px-4 py-3 text-right font-medium">
                        Shortage (To Order)
                      </th>
                      <th className="px-4 py-3 font-medium">Coverage</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.rows.map((row) => {
                      const req = Math.max(row.total_required_qty, 1);
                      const stockPct = Math.min(
                        100,
                        ((row.wip_stock_qty + row.rm_stock_qty) / req) * 100
                      );
                      const poPct = Math.min(
                        100 - stockPct,
                        (row.open_po_qty / req) * 100
                      );
                      const shortPct = Math.max(0, 100 - stockPct - poPct);

                      return (
                        <tr key={row.id} className="hover:bg-slate-50/80">
                          {view === 'by_requisition' && (
                            <td className="px-4 py-3">
                              <div className="font-medium text-slate-900">
                                {row.pr_number ?? '—'}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {formatDate(row.pr_date)}
                              </div>
                            </td>
                          )}
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {row.project_name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {row.project_id}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {view === 'by_project' ? (
                              <div className="inline-flex items-center gap-1.5 text-slate-600">
                                <Layers className="h-3.5 w-3.5 text-slate-400" />
                                <span>
                                  {row.work_order_count ?? 0} WO ·{' '}
                                  {row.line_count ?? 0} lines
                                </span>
                              </div>
                            ) : (
                              <>
                                <div className="font-medium text-slate-900">
                                  {row.part_name}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {row.part_id} · {row.uom}
                                </div>
                              </>
                            )}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-semibold text-slate-900">
                            {formatNumber(row.total_required_qty)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div
                              title={`WIP: ${formatNumber(row.wip_stock_qty)} | RM: ${formatNumber(row.rm_stock_qty)} | Open PO: ${formatNumber(row.open_po_qty)}`}
                              className="group relative inline-block cursor-help"
                            >
                              <div className="tabular-nums font-semibold text-slate-900">
                                {formatNumber(row.available_qty)}
                              </div>
                              <div className="tabular-nums text-[10px] text-slate-400">
                                WIP {formatNumber(row.wip_stock_qty)} · RM{' '}
                                {formatNumber(row.rm_stock_qty)} · PO{' '}
                                {formatNumber(row.open_po_qty)}
                              </div>
                            </div>
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-semibold text-rose-600">
                            {row.shortage_qty > 0
                              ? formatNumber(row.shortage_qty)
                              : '0'}
                          </td>
                          <td className="min-w-[140px] px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                                {stockPct > 0 && (
                                  <div
                                    className="bg-emerald-600"
                                    style={{ width: `${stockPct}%` }}
                                  />
                                )}
                                {poPct > 0 && (
                                  <div
                                    className="bg-blue-500"
                                    style={{ width: `${poPct}%` }}
                                  />
                                )}
                                {shortPct > 0 && (
                                  <div
                                    className="bg-rose-300"
                                    style={{ width: `${shortPct}%` }}
                                  />
                                )}
                              </div>
                              <span className="tabular-nums w-9 text-right text-[11px] font-medium text-slate-600">
                                {Math.round(row.coverage_pct)}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={row.status} />
                          </td>
                        </tr>
                      );
                    })}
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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  ClipboardList,
  Clock,
  GitFork,
  Hourglass,
  Mail,
  MessageSquare,
  Truck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchOverview } from '../api/client';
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
import type { OverviewResponse, PeriodDays } from '../types/api';

export function OverviewPage() {
  const [days, setDays] = useState<PeriodDays>(30);
  const [deliveryFilter, setDeliveryFilter] = useState<'overdue' | 'all' | 'due_soon'>('overdue');
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { refreshToken, setIsRefreshing } = useRefreshContext();

  const latestRequest = useRef(0);

  const loadData = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setIsRefreshing(true);
    setError(null);
    try {
      const res = await fetchOverview(days);
      if (requestId !== latestRequest.current) return;
      setData(res);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load overview');
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [days, setIsRefreshing]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshToken]);

  const filteredDeliveries = useMemo(() => {
    if (!data) return [];
    if (deliveryFilter === 'all') return data.deliveries;
    if (deliveryFilter === 'overdue') {
      return data.deliveries.filter(
        (d) => d.status === 'Overdue' || d.days_late > 0
      );
    }
    return data.deliveries.filter(
      (d) => d.status !== 'Overdue' && d.days_late <= 0
    );
  }, [data, deliveryFilter]);

  const overdueCount = useMemo(() => {
    if (!data) return 0;
    return data.deliveries.filter(
      (d) => d.status === 'Overdue' || d.days_late > 0
    ).length;
  }, [data]);

  return (
    <div>
      <PageHeader
        title="Supply Chain Overview"
        subtitle="Open orders, delivery risk and supplier load for the selected period."
        accentColor="bg-orange-500"
        right={
          <PeriodSelector
            value={days}
            onChange={setDays}
            options={[
              { label: 'Last 30 days', value: 30 },
              { label: 'Last 90 days', value: 90 },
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
        <LoadingGrid cards={4} withCharts />
      ) : data ? (
        <div className="space-y-5">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Open POs"
              value={formatNumber(data.kpis.open_pos)}
              subtitle={`${formatNumber(data.kpis.due_this_week)} due this week`}
              icon={<Truck className="h-4 w-4" />}
              tone="blue"
              onClick={() => navigate(`/po-tracking?days=${days}`)}
            />
            <KpiCard
              label="Overdue"
              value={formatNumber(data.kpis.overdue)}
              subtitle="Past due date, not delivered"
              icon={<Clock className="h-4 w-4" />}
              tone="red"
              onClick={() => navigate(`/po-tracking?status=Overdue&days=${days}`)}
            />
            <KpiCard
              label="Pending demand"
              value={formatNumber(data.kpis.pending_demand_qty, 1)}
              subtitle={`${formatNumber(data.kpis.pending_demand_lines)} lines · ${formatNumber(data.kpis.pending_demand_projects)} projects`}
              icon={<ClipboardList className="h-4 w-4" />}
              tone="amber"
              onClick={() => navigate(`/pr-to-po?days=${days}`)}
            />
            <KpiCard
              label="PR to PO coverage"
              value={`${Math.round(data.kpis.pr_to_po_coverage_pct)}%`}
              subtitle={`${formatNumber(data.kpis.pr_covered_lines)} of ${formatNumber(data.kpis.pr_total_lines)} lines covered`}
              icon={<GitFork className="h-4 w-4" />}
              tone="indigo"
              rightSlot={
                <CoverageRing percentage={data.kpis.pr_to_po_coverage_pct} />
              }
              onClick={() => navigate(`/pr-to-po?days=${days}`)}
            />
          </div>

          {/* Trend Chart + Needs Attention */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-8">
              <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    PO status trend
                  </h2>
                  <p className="text-xs text-slate-500">
                    Purchase orders by due week
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
                    Delivered
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#E11D48]" />
                    Delayed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#F97316]" />
                    Pending
                  </span>
                </div>
              </div>

              {data.po_status_trend.length === 0 ? (
                <EmptyState
                  title="No trend points in range"
                  description="Try expanding the date filter to view PO weekly trends."
                />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={data.po_status_trend}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="gradDelivered" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradDelayed" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#E11D48" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#E11D48" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradPending" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#F97316" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#E2E8F0"
                      />
                      <XAxis
                        dataKey="week_label"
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
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="delivered"
                        name="Delivered"
                        stroke="#2563EB"
                        strokeWidth={2}
                        fill="url(#gradDelivered)"
                      />
                      <Area
                        type="monotone"
                        dataKey="delayed"
                        name="Delayed"
                        stroke="#E11D48"
                        strokeWidth={2}
                        fill="url(#gradDelayed)"
                      />
                      <Area
                        type="monotone"
                        dataKey="pending"
                        name="Pending"
                        stroke="#F97316"
                        strokeWidth={2}
                        fill="url(#gradPending)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Needs Attention */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-4">
              <div>
                <div className="mb-3 flex items-start justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Needs attention
                    </h2>
                    <p className="text-xs text-slate-500">
                      {data.needs_attention.length} items flagged in this period
                    </p>
                  </div>
                  <Link
                    to="/todo"
                    className="text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    View all
                  </Link>
                </div>

                {data.needs_attention.length === 0 ? (
                  <EmptyState
                    title="All clear"
                    description="No critical delay risks or bottlenecks flagged."
                  />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.needs_attention.slice(0, 5).map((item) => {
                      const targetUrl =
                        item.reference_type === 'po'
                          ? `/po-tracking?search=${encodeURIComponent(item.reference_id)}&days=0`
                          : `/pr-to-po?search=${encodeURIComponent(item.reference_id)}&days=0`;

                      return (
                        <li key={item.id}>
                          <Link
                            to={targetUrl}
                            className="flex items-center justify-between gap-3 rounded-md px-1.5 py-2.5 transition hover:bg-slate-50/80"
                          >
                            <div className="flex min-w-0 items-start gap-2.5">
                              {item.category.toLowerCase().includes('bottleneck') ? (
                                <Hourglass className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                              ) : item.severity === 'critical' ? (
                                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                              ) : (
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-slate-900">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {item.category}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <Link
                to="/email?status=pending_review"
                className="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50"
              >
                <span className="inline-flex items-center gap-2">
                  <Mail className="h-4 w-4 text-blue-600" />
                  {formatNumber(data.draft_emails_waiting)} supplier emails waiting for review
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            </div>
          </div>

          {/* Deliveries Table + Open POs by Supplier */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200/85 bg-white shadow-2xs lg:col-span-8">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-200/80 px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Deliveries
                  </h2>
                  <p className="text-xs text-slate-500">
                    Open purchase orders that need a buyer&apos;s attention
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <select
                    aria-label="Filter deliveries"
                    value={deliveryFilter}
                    onChange={(e) =>
                      setDeliveryFilter(
                        e.target.value as 'overdue' | 'all' | 'due_soon'
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="overdue">Overdue ({overdueCount})</option>
                    <option value="due_soon">On Schedule / Pending</option>
                    <option value="all">All ({data.deliveries.length})</option>
                  </select>
                  <Link
                    to={`/po-tracking?days=${days}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    Open PO Tracking
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {filteredDeliveries.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No matching deliveries"
                    description="Try switching the delivery filter above or expanding the period."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/75 text-slate-500">
                      <tr>
                        <th className="px-5 py-2.5 font-semibold">PO no.</th>
                        <th className="px-4 py-2.5 font-semibold">Supplier</th>
                        <th className="px-4 py-2.5 font-semibold">Status</th>
                        <th className="px-4 py-2.5 font-semibold">Due date</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Items</th>
                        <th className="px-5 py-2.5 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredDeliveries.slice(0, 8).map((row) => (
                        <tr key={row.po_number} className="hover:bg-slate-50/80">
                          <td className="px-5 py-3">
                            <div className="font-medium text-slate-900">
                              {row.po_number}
                            </div>
                            {row.project_code && (
                              <div className="text-[11px] text-slate-500">
                                {row.project_code}
                              </div>
                            )}
                          </td>
                          <td className="max-w-[200px] truncate px-4 py-3 font-medium text-slate-900">
                            {row.supplier_name}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={row.status} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-slate-900">
                              {formatDate(row.due_date)}
                            </div>
                            {row.days_late > 0 && (
                              <div className="text-[11px] font-medium text-rose-600">
                                {row.days_late} days late
                              </div>
                            )}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-medium text-slate-900">
                            {row.item_count}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/email?po=${encodeURIComponent(row.po_number)}&compose=1`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <MessageSquare className="h-3 w-3" />
                              Follow up
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Open POs by supplier */}
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-4">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Open POs by supplier
                  </h2>
                  <p className="text-xs text-slate-500">
                    Top suppliers by open order count
                  </p>
                </div>
                <Link
                  to={`/po-tracking?days=${days}`}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  View all
                </Link>
              </div>

              <div className="mb-4 flex items-center gap-4 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
                  On track
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#E11D48]" />
                  Overdue or stale
                </span>
              </div>

              {data.open_pos_by_supplier.length === 0 ? (
                <EmptyState
                  title="No supplier open POs"
                  description="No open purchase orders recorded for this period."
                />
              ) : (
                <div className="space-y-3.5">
                  {(() => {
                    const maxOpen = Math.max(
                      ...data.open_pos_by_supplier.map((s) => s.open_count),
                      1
                    );
                    return data.open_pos_by_supplier.slice(0, 7).map((sup) => {
                      const onTrackPct = (sup.on_track_count / maxOpen) * 100;
                      const latePct =
                        (sup.overdue_or_stale_count / maxOpen) * 100;

                      return (
                        <div key={sup.supplier_name}>
                          <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-medium text-slate-900">
                              {sup.supplier_name}
                            </span>
                            <span className="shrink-0 tabular-nums text-[11px] text-slate-500">
                              {sup.open_count} open
                              {sup.overdue_or_stale_count > 0 && (
                                <span className="text-rose-600">
                                  {' '}
                                  · {sup.overdue_or_stale_count} late
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            {onTrackPct > 0 && (
                              <div
                                className="bg-[#2563EB]"
                                style={{ width: `${onTrackPct}%` }}
                              />
                            )}
                            {latePct > 0 && (
                              <div
                                className="bg-[#E11D48]"
                                style={{ width: `${latePct}%` }}
                              />
                            )}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

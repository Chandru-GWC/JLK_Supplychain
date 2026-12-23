import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Hourglass,
  Mail,
  Search,
  Send,
  Truck,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  createPoFollowup,
  fetchPoDetail,
  fetchPoTracking,
} from '../api/client';
import {
  EmptyState,
  ErrorBanner,
  KpiCard,
  LoadingGrid,
  PageHeader,
  PeriodSelector,
  StatusBadge,
  formatDate,
  formatDateTime,
  formatNumber,
  parsePeriodDays,
} from '../components/ui';
import { useRefreshContext } from '../context/RefreshContext';
import type {
  PeriodDays,
  PoDetailResponse,
  PoStatus,
  PoTrackingResponse,
} from '../types/api';

const PO_STATUSES: PoStatus[] = [
  'Draft',
  'Created',
  'Sent to Supplier',
  'Acknowledged',
  'Partially Delivered',
  'Delivered',
  'Overdue',
  'Cancelled',
];

const STATUS_BAR_COLORS: Record<PoStatus, string> = {
  Draft: '#94A3B8',
  Created: '#64748B',
  'Sent to Supplier': '#6366F1',
  Acknowledged: '#2563EB',
  'Partially Delivered': '#D97706',
  Delivered: '#10B981',
  Overdue: '#E11D48',
  Cancelled: '#CBD5E1',
};

interface TrackerStep {
  id: string;
  label: string;
  detail: string;
  timestamp: string | null;
  state: 'completed' | 'active' | 'delayed' | 'cancelled' | 'upcoming';
  blink: boolean;
}

function buildVendorTimelineSteps(detail: PoDetailResponse): {
  steps: TrackerStep[];
  isDelayed: boolean;
  vendorStatusLabel: string;
} {
  const vendorRaw = (detail.vendor_status ?? '').trim();
  const vsLower = vendorRaw.toLowerCase();
  const daysLate = detail.days_late ?? 0;
  const etaSlipped = Boolean(
    detail.supplier_eta &&
      detail.expected_delivery_date &&
      detail.supplier_eta > detail.expected_delivery_date
  );
  const isDelayed =
    detail.status !== 'Delivered' &&
    detail.status !== 'Cancelled' &&
    (detail.status === 'Overdue' ||
      daysLate > 0 ||
      etaSlipped ||
      vsLower.includes('delay') ||
      vsLower.includes('hold') ||
      vsLower.includes('no response') ||
      vsLower.includes('backorder'));

  const hasTracking = Boolean(detail.tracking_number);
  const inTransitLike =
    hasTracking ||
    vsLower.includes('transit') ||
    vsLower.includes('shipped') ||
    detail.status === 'Partially Delivered';

  if (detail.status === 'Cancelled') {
    return {
      isDelayed: false,
      vendorStatusLabel: vendorRaw || 'Cancelled',
      steps: [
        {
          id: 'created',
          label: 'PO Created',
          detail: `Order placed (${formatDate(detail.po_date)})`,
          timestamp: detail.po_date,
          state: 'completed',
          blink: false,
        },
        {
          id: 'cancelled',
          label: 'Order Cancelled',
          detail: vendorRaw || 'Purchase order cancelled',
          timestamp: null,
          state: 'cancelled',
          blink: false,
        },
      ],
    };
  }

  const isDelivered = detail.status === 'Delivered';
  const isDraft = detail.status === 'Draft';
  const isCreated = detail.status === 'Created';
  const isSent = detail.status === 'Sent to Supplier';
  const isAckOrProd =
    detail.status === 'Acknowledged' ||
    vsLower.includes('confirm') ||
    vsLower.includes('production') ||
    Boolean(detail.supplier_eta);

  const sentDone = !isDraft && !isCreated && !isSent;
  const ackDone =
    isDelivered || inTransitLike || isDelayed || (isAckOrProd && !isSent);

  const steps: TrackerStep[] = [
    {
      id: 'created',
      label: isDraft ? 'PO Drafted' : 'PO Created',
      detail: isDraft
        ? 'Awaiting buyer release'
        : `Issued to ${detail.supplier_name}`,
      timestamp: detail.po_date,
      state: isDraft || isCreated ? 'active' : 'completed',
      blink: isDraft || isCreated,
    },
    {
      id: 'sent',
      label: 'Sent to Supplier',
      detail: isSent
        ? vendorRaw || 'Awaiting supplier acknowledgement'
        : sentDone
          ? 'Dispatched to supplier'
          : 'Pending dispatch',
      timestamp: null,
      state: isSent ? 'active' : sentDone ? 'completed' : 'upcoming',
      blink: isSent && !isDelayed,
    },
    {
      id: 'acknowledged',
      label: vsLower.includes('production')
        ? 'In Production'
        : 'Supplier Confirmed',
      detail:
        vendorRaw && (vsLower.includes('confirm') || vsLower.includes('production'))
          ? vendorRaw
          : detail.supplier_eta
            ? `Supplier ETA: ${formatDate(detail.supplier_eta)}`
            : ackDone
              ? 'Confirmed by vendor'
              : 'Waiting for confirmation',
      timestamp: detail.supplier_eta,
      state:
        isDelivered || inTransitLike || isDelayed
          ? 'completed'
          : detail.status === 'Acknowledged'
            ? 'active'
            : 'upcoming',
      blink:
        detail.status === 'Acknowledged' && !inTransitLike && !isDelayed,
    },
  ];

  if (isDelayed) {
    const delayReasons: string[] = [];
    if (vendorRaw) delayReasons.push(vendorRaw);
    if (daysLate > 0) delayReasons.push(`${daysLate} days past due`);
    if (etaSlipped && detail.supplier_eta) {
      delayReasons.push(`Revised ETA ${formatDate(detail.supplier_eta)}`);
    }
    steps.push({
      id: 'delayed',
      label: 'Delayed',
      detail: delayReasons.join(' · ') || 'Delivery delayed past expected date',
      timestamp: detail.supplier_eta ?? detail.expected_delivery_date,
      state: 'delayed',
      blink: true,
    });
  }

  steps.push({
    id: 'transit',
    label:
      detail.status === 'Partially Delivered'
        ? 'Partially Shipped / In Transit'
        : 'In Transit',
    detail: detail.tracking_number
      ? `${detail.carrier ? `${detail.carrier} · ` : ''}${detail.tracking_number}`
      : isDelivered
        ? 'Shipment arrived'
        : 'Awaiting carrier dispatch',
    timestamp: null,
    state: isDelivered
      ? 'completed'
      : inTransitLike
        ? isDelayed
          ? 'delayed'
          : 'active'
        : 'upcoming',
    blink: inTransitLike && !isDelivered && !isDelayed,
  });

  steps.push({
    id: 'delivered',
    label: 'Delivered',
    detail: isDelivered
      ? detail.actual_delivery_date
        ? `Received on ${formatDate(detail.actual_delivery_date)}${
            daysLate > 0 ? ` (${daysLate}d late)` : ''
          }`
        : 'Full quantity received'
      : `Expected ${formatDate(detail.expected_delivery_date)}`,
    timestamp: detail.actual_delivery_date ?? detail.expected_delivery_date,
    state: isDelivered ? 'completed' : 'upcoming',
    blink: false,
  });

  return {
    steps,
    isDelayed,
    vendorStatusLabel:
      vendorRaw || (isDelayed ? 'Delayed' : detail.status),
  };
}

export function PoTrackingPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [days, setDays] = useState<PeriodDays>(() =>
    parsePeriodDays(searchParams.get('days'), 90)
  );
  const [supplierFilter, setSupplierFilter] = useState<string>(
    searchParams.get('supplier') ?? ''
  );
  const [projectFilter, setProjectFilter] = useState<string>(
    searchParams.get('project') ?? ''
  );
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get('status') ?? ''
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    searchParams.get('search') ?? ''
  );

  const [data, setData] = useState<PoTrackingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Detail & Follow-up Drawer
  const [selectedPo, setSelectedPo] = useState<string | null>(null);
  const [detail, setDetail] = useState<PoDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [followupNote, setFollowupNote] = useState('');
  const [followupChannel, setFollowupChannel] = useState<'email' | 'phone' | 'portal'>('email');
  const [submittingFollowup, setSubmittingFollowup] = useState(false);
  const [followupError, setFollowupError] = useState<string | null>(null);
  // Which PO the drawer shows, and counters used to ignore stale responses.
  const drawerPo = useRef<string | null>(null);
  const drawerSession = useRef(0);
  const detailRequest = useRef(0);

  const { refreshToken, setIsRefreshing } = useRefreshContext();

  const latestRequest = useRef(0);

  const loadData = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setIsRefreshing(true);
    setError(null);
    try {
      const res = await fetchPoTracking({
        days,
        supplier: supplierFilter || undefined,
        project: projectFilter || undefined,
        status: statusFilter || undefined,
        search: searchQuery || undefined,
      });
      if (requestId !== latestRequest.current) return;
      setData(res);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(
        err instanceof Error ? err.message : 'Failed to load PO Tracking'
      );
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [days, supplierFilter, projectFilter, statusFilter, searchQuery, setIsRefreshing]);

  // Lets async actions reload with the filters current when they finish.
  const loadDataRef = useRef(loadData);

  useEffect(() => {
    loadDataRef.current = loadData;
  }, [loadData]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshToken]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (days !== 90) next.set('days', String(days));
    if (supplierFilter) next.set('supplier', supplierFilter);
    if (projectFilter) next.set('project', projectFilter);
    if (statusFilter) next.set('status', statusFilter);
    if (searchQuery) next.set('search', searchQuery);
    setSearchParams(next, { replace: true });
  }, [days, supplierFilter, projectFilter, statusFilter, searchQuery, setSearchParams]);

  function resetFollowupForm() {
    drawerSession.current += 1;
    setFollowupNote('');
    setFollowupChannel('email');
    setFollowupError(null);
    setSubmittingFollowup(false);
  }

  function closeDrawer() {
    drawerPo.current = null;
    detailRequest.current += 1;
    resetFollowupForm();
    setSelectedPo(null);
  }

  async function openDrawer(poNumber: string) {
    if (drawerPo.current !== poNumber) resetFollowupForm();
    drawerPo.current = poNumber;
    const requestId = ++detailRequest.current;
    setSelectedPo(poNumber);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const res = await fetchPoDetail(poNumber);
      if (requestId !== detailRequest.current) return;
      setDetail(res);
    } catch (err) {
      if (requestId !== detailRequest.current) return;
      setDetailError(
        err instanceof Error ? err.message : 'Failed to load PO details'
      );
    } finally {
      if (requestId === detailRequest.current) setDetailLoading(false);
    }
  }

  async function handleFollowupSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedPo || !followupNote.trim()) return;
    const poNumber = selectedPo;
    const session = drawerSession.current;
    setSubmittingFollowup(true);
    setFollowupError(null);
    try {
      const created = await createPoFollowup(poNumber, {
        note: followupNote.trim(),
        channel: followupChannel,
      });
      if (session === drawerSession.current) setFollowupNote('');
      setDetail((prev) =>
        prev && prev.po_number === poNumber
          ? {
              ...prev,
              followups: [
                created,
                ...prev.followups.filter((fu) => fu.id !== created.id),
              ],
            }
          : prev
      );
      void loadDataRef.current();
    } catch (err) {
      if (session !== drawerSession.current) return;
      setFollowupError(
        err instanceof Error ? err.message : 'Failed to log follow-up'
      );
    } finally {
      if (session === drawerSession.current) setSubmittingFollowup(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="PO Tracking"
        subtitle="Delivery status, supplier ETAs, shipment tracking, and follow-ups for purchase orders."
        accentColor="bg-indigo-600"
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
        <LoadingGrid cards={6} withCharts />
      ) : data ? (
        <div className="space-y-5">
          {/* 1) KPIs FIRST */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <KpiCard
              label="Open POs"
              value={formatNumber(data.kpis.open_pos)}
              subtitle="Not yet delivered, in range"
              icon={<ClipboardList className="h-4 w-4" />}
              tone="blue"
            />
            <KpiCard
              label="Overdue"
              value={formatNumber(data.kpis.overdue)}
              subtitle="Past due, not delivered"
              icon={<Clock className="h-4 w-4" />}
              tone="red"
              onClick={() =>
                setStatusFilter((prev) => (prev === 'Overdue' ? '' : 'Overdue'))
              }
            />
            <KpiCard
              label="Due this week"
              value={formatNumber(data.kpis.due_this_week)}
              subtitle="Due in the next 7 days"
              icon={<CalendarClock className="h-4 w-4" />}
              tone="amber"
            />
            <KpiCard
              label="In transit"
              value={formatNumber(data.kpis.in_transit)}
              subtitle="Shipped with tracking"
              icon={<Truck className="h-4 w-4" />}
              tone="indigo"
            />
            <KpiCard
              label="On schedule"
              value={formatNumber(data.kpis.on_schedule)}
              subtitle="ETA on or before due date"
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="emerald"
            />
            <KpiCard
              label="Stale"
              value={formatNumber(data.kpis.stale)}
              subtitle="No recent supplier update"
              icon={<Hourglass className="h-4 w-4" />}
              tone="amber"
            />
          </div>

          {/* 2) CHARTS SECOND */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* PO Status Breakdown */}
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-6">
              <h2 className="text-sm font-semibold text-slate-900">
                PO Status Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                Purchase orders across all 8 lifecycle stages
              </p>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.status_breakdown}
                    margin={{ top: 8, right: 8, left: -18, bottom: 16 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E2E8F0"
                    />
                    <XAxis
                      dataKey="status"
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      interval={0}
                      angle={-18}
                      textAnchor="end"
                      height={44}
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
                    <Bar dataKey="count" name="PO Count" radius={[4, 4, 0, 0]}>
                      {data.status_breakdown.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_BAR_COLORS[entry.status] ?? '#2563EB'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Delivery & Supplier Risk */}
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs lg:col-span-6">
              <div className="mb-1 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Delivery &amp; Supplier Risk
                  </h2>
                  <p className="text-xs text-slate-500">
                    On-schedule vs overdue and stale orders by supplier
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-blue-600" />
                    On schedule
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    Overdue
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Stale
                  </span>
                </div>
              </div>
              {data.supplier_risk_chart.length === 0 ? (
                <EmptyState
                  title="No supplier risk data"
                  description="No POs match the current period filter."
                />
              ) : (
                <div className="mt-3 h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.supplier_risk_chart.slice(0, 7)}
                      margin={{ top: 8, right: 8, left: -18, bottom: 16 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#E2E8F0"
                      />
                      <XAxis
                        dataKey="supplier_name"
                        tick={{ fontSize: 10, fill: '#64748B' }}
                        tickFormatter={(v: string) =>
                          v.length > 14 ? `${v.slice(0, 14)}…` : v
                        }
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={44}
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
                        dataKey="on_schedule"
                        name="On Schedule"
                        stackId="risk"
                        fill="#2563EB"
                      />
                      <Bar
                        dataKey="stale"
                        name="Stale"
                        stackId="risk"
                        fill="#D97706"
                      />
                      <Bar
                        dataKey="overdue"
                        name="Overdue"
                        stackId="risk"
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
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Purchase Orders
                </h2>
                <p className="text-xs text-slate-500">
                  Select a purchase order to inspect line items, tracking, and follow-up history
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search PO, part or tracking no..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <select
                  aria-label="Filter by supplier"
                  value={supplierFilter}
                  onChange={(e) => setSupplierFilter(e.target.value)}
                  className="max-w-[200px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">All suppliers</option>
                  {data.suppliers.map((sup) => (
                    <option key={sup} value={sup}>
                      {sup}
                    </option>
                  ))}
                </select>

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
                  aria-label="Filter by PO status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">All ({data.rows.length})</option>
                  {PO_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {data.rows.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No matching purchase orders"
                  description="Try clearing filters or selecting a wider time period."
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
                      <th className="px-4 py-3 font-medium">Qty (Ord / Del / Pend)</th>
                      <th className="px-4 py-3 font-medium">Expected / Actual</th>
                      <th className="px-4 py-3 font-medium">PO Status</th>
                      <th className="px-4 py-3 font-medium">Supplier ETA / Tracking</th>
                      <th className="px-4 py-3 text-right font-medium">Follow-up</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.rows.map((row) => {
                      const pctDelivered =
                        row.ordered_qty > 0
                          ? Math.min(100, (row.delivered_qty / row.ordered_qty) * 100)
                          : 0;
                      return (
                        <tr
                          key={`${row.po_number}-${row.part_id}`}
                          onClick={() => void openDrawer(row.po_number)}
                          className="cursor-pointer hover:bg-slate-50/80"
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
                              {row.project_name ?? '—'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {row.project_id ?? 'No project'}
                            </div>
                          </td>
                          <td className="max-w-[170px] truncate px-4 py-3 font-medium text-slate-700">
                            {row.supplier_name}
                          </td>
                          <td className="px-4 py-3">
                            <div className="max-w-[160px] truncate font-medium text-slate-900">
                              {row.part_name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {row.part_id}
                              {row.item_count > 1 && ` (+${row.item_count - 1} more)`}
                            </div>
                          </td>
                          <td className="min-w-[140px] px-4 py-3">
                            <div className="tabular-nums text-[11px] font-medium text-slate-600">
                              {formatNumber(row.ordered_qty)} /{' '}
                              <span className="text-emerald-700">
                                {formatNumber(row.delivered_qty)}
                              </span>{' '}
                              /{' '}
                              <span className="text-amber-700">
                                {formatNumber(row.pending_qty)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${
                                  row.status === 'Overdue'
                                    ? 'bg-rose-500'
                                    : row.delivered_qty >= row.ordered_qty
                                      ? 'bg-emerald-500'
                                      : 'bg-blue-600'
                                }`}
                                style={{ width: `${Math.max(pctDelivered, 8)}%` }}
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-slate-900">
                              Exp: {formatDate(row.expected_delivery_date)}
                            </div>
                            {row.actual_delivery_date ? (
                              <div className="text-[11px] text-emerald-700">
                                Act: {formatDate(row.actual_delivery_date)}
                              </div>
                            ) : row.days_late > 0 ? (
                              <div className="text-[11px] font-medium text-rose-600">
                                {row.days_late} days late
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400">
                                Act: —
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={row.status} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-slate-900">
                              {row.supplier_eta
                                ? `ETA ${formatDate(row.supplier_eta)}`
                                : '—'}
                            </div>
                            {row.vendor_status && (
                              <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                                {row.vendor_status}
                              </div>
                            )}
                            {row.tracking_number && (
                              <div className="text-[11px] font-mono text-slate-400">
                                {row.carrier ? `${row.carrier}: ` : ''}
                                {row.tracking_number}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(
                                  `/email?po=${encodeURIComponent(row.po_number)}&compose=1`
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:text-blue-600"
                            >
                              <Mail className="h-3 w-3" />
                              Follow up
                            </button>
                            {row.last_followup_at && (
                              <div className="mt-0.5 text-[10px] text-slate-400">
                                {formatDate(row.last_followup_at)}
                              </div>
                            )}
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

      {/* PO Detail & Follow-up Slide-over Drawer */}
      {selectedPo && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {selectedPo}
                </h3>
                <p className="text-xs text-slate-500">
                  Purchase order line items, delivery tracking &amp; follow-ups
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedPo;
                    closeDrawer();
                    navigate(`/email?po=${encodeURIComponent(target)}&compose=1`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Follow-up Mail
                </button>
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close drawer"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {detailLoading ? (
                <div className="animate-pulse space-y-3">
                  <div className="h-20 rounded-xl bg-slate-100" />
                  <div className="h-40 rounded-xl bg-slate-100" />
                </div>
              ) : detailError ? (
                <ErrorBanner
                  message={detailError}
                  onRetry={() => void openDrawer(selectedPo)}
                />
              ) : detail ? (
                <>
                  {/* Summary Grid */}
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
                    <div>
                      <span className="text-slate-500">Supplier</span>
                      <p className="font-semibold text-slate-900">
                        {detail.supplier_name}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Status</span>
                      <div className="mt-0.5">
                        <StatusBadge status={detail.status} />
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Project</span>
                      <p className="font-medium text-slate-900">
                        {detail.project_name ?? '—'}{' '}
                        {detail.project_id ? `(${detail.project_id})` : ''}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Expected / Actual</span>
                      <p className="font-medium text-slate-900">
                        {formatDate(detail.expected_delivery_date)} /{' '}
                        {formatDate(detail.actual_delivery_date)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Supplier ETA</span>
                      <p className="font-medium text-slate-900">
                        {formatDate(detail.supplier_eta)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Tracking</span>
                      <p className="font-mono text-slate-900">
                        {detail.tracking_number
                          ? `${detail.carrier ? `${detail.carrier} · ` : ''}${detail.tracking_number}`
                          : 'Not assigned'}
                      </p>
                    </div>
                  </div>

                  {/* Top-to-Bottom Straight-Line Vendor Status Map Tracker */}
                  {(() => {
                    const { steps, isDelayed, vendorStatusLabel } =
                      buildVendorTimelineSteps(detail);
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="mb-3.5 flex items-center justify-between gap-2">
                          <div>
                            <h4 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                              Vendor Status Tracker
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              Live progression from po_tracker vendor_status
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              isDelayed
                                ? 'border-rose-200 bg-rose-50 text-rose-700'
                                : detail.status === 'Delivered'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-blue-200 bg-blue-50 text-blue-700'
                            }`}
                          >
                            {isDelayed && (
                              <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-600" />
                              </span>
                            )}
                            {vendorStatusLabel}
                          </span>
                        </div>

                        <ol className="relative ml-2">
                          {steps.map((step, idx) => {
                            const isLast = idx === steps.length - 1;
                            const nextStep = steps[idx + 1];
                            const lineColor =
                              step.state === 'delayed' || nextStep?.state === 'delayed'
                                ? 'bg-rose-300'
                                : step.state === 'completed' &&
                                    nextStep &&
                                    nextStep.state !== 'upcoming'
                                  ? 'bg-emerald-400'
                                  : 'bg-slate-200';

                            return (
                              <li
                                key={step.id}
                                className={`relative flex items-start gap-3.5 ${
                                  isLast ? 'pb-0' : 'pb-5'
                                }`}
                              >
                                {!isLast && (
                                  <span
                                    aria-hidden="true"
                                    className={`absolute top-3.5 left-[6.5px] h-[calc(100%-6px)] w-0.5 ${lineColor}`}
                                  />
                                )}

                                <div className="relative z-10 mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                                  {step.blink && (
                                    <span
                                      className={`absolute inline-flex h-4 w-4 animate-ping rounded-full opacity-75 ${
                                        step.state === 'delayed'
                                          ? 'bg-rose-500'
                                          : 'bg-blue-500'
                                      }`}
                                    />
                                  )}
                                  <span
                                    className={`relative inline-flex h-3 w-3 rounded-full border-2 border-white shadow-2xs ${
                                      step.state === 'delayed'
                                        ? 'bg-rose-600 ring-2 ring-rose-200'
                                        : step.state === 'completed'
                                          ? 'bg-emerald-500'
                                          : step.state === 'active'
                                            ? 'bg-blue-600 ring-2 ring-blue-200'
                                            : step.state === 'cancelled'
                                              ? 'bg-slate-400'
                                              : 'bg-slate-200'
                                    }`}
                                  />
                                </div>

                                <div className="min-w-0 flex-1 leading-tight">
                                  <div className="flex items-center justify-between gap-2">
                                    <span
                                      className={`text-xs font-semibold ${
                                        step.state === 'delayed'
                                          ? 'text-rose-700'
                                          : step.state === 'upcoming'
                                            ? 'text-slate-400'
                                            : 'text-slate-900'
                                      }`}
                                    >
                                      {step.label}
                                    </span>
                                    {step.timestamp && (
                                      <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                                        {formatDate(step.timestamp)}
                                      </span>
                                    )}
                                  </div>
                                  <p
                                    className={`mt-0.5 text-[11px] ${
                                      step.state === 'delayed'
                                        ? 'font-medium text-rose-600'
                                        : step.state === 'upcoming'
                                          ? 'text-slate-400'
                                          : 'text-slate-500'
                                    }`}
                                  >
                                    {step.detail}
                                  </p>
                                </div>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    );
                  })()}

                  {/* PO Lines */}
                  <div>
                    <h4 className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                      Line Items ({detail.lines.length})
                    </h4>
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50/75 text-slate-500">
                          <tr>
                            <th className="px-3 py-2 font-medium">Part</th>
                            <th className="px-3 py-2 text-right font-medium">Ord</th>
                            <th className="px-3 py-2 text-right font-medium">Del</th>
                            <th className="px-3 py-2 text-right font-medium">Pend</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {detail.lines.map((ln) => (
                            <tr key={`${ln.line_no}-${ln.part_id}`}>
                              <td className="px-3 py-2">
                                <div className="font-medium text-slate-900">
                                  {ln.part_name}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {ln.part_id} · {ln.uom}
                                </div>
                              </td>
                              <td className="tabular-nums px-3 py-2 text-right text-slate-900">
                                {formatNumber(ln.ordered_qty)}
                              </td>
                              <td className="tabular-nums px-3 py-2 text-right text-emerald-700">
                                {formatNumber(ln.delivered_qty)}
                              </td>
                              <td className="tabular-nums px-3 py-2 text-right text-amber-700">
                                {formatNumber(ln.pending_qty)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Log Follow-up Form */}
                  <form
                    onSubmit={(e) => void handleFollowupSubmit(e)}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <h4 className="text-xs font-semibold text-slate-900">
                      Log Supplier Follow-up
                    </h4>
                    <div className="mt-2.5 flex items-center gap-2">
                      <select
                        aria-label="Follow-up channel"
                        value={followupChannel}
                        onChange={(e) =>
                          setFollowupChannel(
                            e.target.value as 'email' | 'phone' | 'portal'
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="email">Email</option>
                        <option value="phone">Phone</option>
                        <option value="portal">Supplier Portal</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={followupNote}
                        onChange={(e) => setFollowupNote(e.target.value)}
                        placeholder="Enter follow-up summary or updated ETA note..."
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={submittingFollowup || !followupNote.trim()}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        <Send className="h-3 w-3" />
                        Send
                      </button>
                    </div>
                    {followupError && (
                      <p role="alert" className="mt-2 text-xs text-rose-700">
                        {followupError}
                      </p>
                    )}
                  </form>

                  {/* Follow-up History */}
                  <div>
                    <h4 className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                      Follow-up History ({detail.followups.length})
                    </h4>
                    {detail.followups.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No follow-ups recorded for this purchase order yet.
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {detail.followups.map((fu) => (
                          <li
                            key={fu.id}
                            className="rounded-lg border border-slate-200 bg-white p-3 text-xs"
                          >
                            <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
                              <span className="font-medium capitalize text-slate-700">
                                {fu.channel} · {fu.created_by}
                              </span>
                              <span>{formatDateTime(fu.created_at)}</span>
                            </div>
                            <p className="text-slate-800">{fu.note}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  LayoutGrid,
  List,
  Mail,
  PackageX,
  Search,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { fetchTodo, updateTodoStage } from '../api/client';
import {
  EmptyState,
  ErrorBanner,
  KpiCard,
  LoadingGrid,
  PageHeader,
  StatusBadge,
  formatDate,
  formatDateTime,
  formatNumber,
} from '../components/ui';
import { useRefreshContext } from '../context/RefreshContext';
import type {
  TodoItem,
  TodoResponse,
  TodoSeverity,
  TodoStage,
} from '../types/api';

const STAGE_COLUMNS: Array<{
  key: TodoStage;
  label: string;
  accent: string;
}> = [
  { key: 'todo', label: 'To Do', accent: 'border-t-slate-400' },
  { key: 'in_progress', label: 'In Progress', accent: 'border-t-blue-500' },
  {
    key: 'waiting_for_supplier',
    label: 'Waiting for Supplier',
    accent: 'border-t-amber-500',
  },
  { key: 'done', label: 'Done', accent: 'border-t-emerald-500' },
];

const SEVERITY_COLORS: Record<TodoSeverity, string> = {
  critical: '#E11D48',
  high: '#D97706',
  medium: '#2563EB',
  low: '#94A3B8',
};

const TYPE_LABELS: Record<string, string> = {
  late_po: 'Late PO line',
  due_soon: 'Due in 7 days',
  no_po: 'No PO yet',
  draft_approval: 'Draft to approve',
};

export function ToDoPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [severityFilter, setSeverityFilter] = useState<string>(
    searchParams.get('severity') ?? ''
  );
  const [typeFilter, setTypeFilter] = useState<string>(
    searchParams.get('type') ?? ''
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    searchParams.get('search') ?? ''
  );

  const [data, setData] = useState<TodoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<TodoStage | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const { refreshToken, setIsRefreshing } = useRefreshContext();

  const latestRequest = useRef(0);

  const loadData = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setIsRefreshing(true);
    setError(null);
    try {
      const res = await fetchTodo({
        days: 90,
        severity: severityFilter || undefined,
        type: typeFilter || undefined,
        search: searchQuery || undefined,
      });
      if (requestId !== latestRequest.current) return;
      setData(res);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load To Do board');
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [severityFilter, typeFilter, searchQuery, setIsRefreshing]);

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
    if (severityFilter) next.set('severity', severityFilter);
    if (typeFilter) next.set('type', typeFilter);
    if (searchQuery) next.set('search', searchQuery);
    setSearchParams(next, { replace: true });
  }, [severityFilter, typeFilter, searchQuery, setSearchParams]);

  async function handleStageChange(itemId: string, targetStage: TodoStage) {
    if (!data) return;
    const existing = data.items.find((it) => it.id === itemId);
    if (!existing || existing.stage === targetStage) return;

    setMutationError(null);
    setUpdatingId(itemId);

    // Optimistic update
    setData({
      ...data,
      items: data.items.map((it) =>
        it.id === itemId ? { ...it, stage: targetStage } : it
      ),
    });

    try {
      const res = await updateTodoStage(itemId, targetStage);
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((it) =>
                it.id === itemId
                  ? { ...it, stage: res.stage, updated_at: res.updated_at }
                  : it
              ),
            }
          : prev
      );
      // Refresh KPIs and charts; existing data stays on screen meanwhile.
      void loadDataRef.current();
    } catch (err) {
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((it) =>
                it.id === itemId ? { ...it, stage: existing.stage } : it
              ),
            }
          : prev
      );
      setMutationError(
        err instanceof Error ? err.message : 'Could not update work item stage'
      );
    } finally {
      setUpdatingId((prev) => (prev === itemId ? null : prev));
    }
  }

  function onDragStart(e: DragEvent<HTMLDivElement>, id: string) {
    setDraggedId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  }

  function onDropColumn(e: DragEvent<HTMLDivElement>, stage: TodoStage) {
    e.preventDefault();
    setDragOverStage(null);
    const rawId = e.dataTransfer.getData('text/plain');
    const itemId = rawId || draggedId;
    setDraggedId(null);
    if (itemId) {
      void handleStageChange(itemId, stage);
    }
  }

  const itemsByStage = useMemo(() => {
    const grouped: Record<TodoStage, TodoItem[]> = {
      todo: [],
      in_progress: [],
      waiting_for_supplier: [],
      done: [],
    };
    if (!data) return grouped;
    for (const item of data.items) {
      if (grouped[item.stage]) {
        grouped[item.stage].push(item);
      } else {
        grouped.todo.push(item);
      }
    }
    return grouped;
  }, [data]);

  const severityCounts = useMemo(() => {
    const map: Record<TodoSeverity, number> = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };
    if (!data) return map;
    for (const row of data.severity_breakdown) {
      map[row.severity] = row.count;
    }
    return map;
  }, [data]);

  return (
    <div>
      <PageHeader
        title="To Do"
        subtitle={
          data
            ? `Open buyer actions from the most recent ${data.filter_days} days PO filter. Last checked ${formatDateTime(data.last_checked)}.`
            : 'Open buyer actions from the most recent 90 days PO filter.'
        }
        accentColor="bg-blue-600"
        right={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
              <Filter className="h-3 w-3" />
              Most recent 90 days PO filter
            </span>
            {data && (
              <>
                <StatusBadge
                  status="critical"
                  label={`${formatNumber(severityCounts.critical)} critical`}
                />
                <StatusBadge
                  status="high"
                  label={`${formatNumber(severityCounts.high)} high`}
                />
                <StatusBadge
                  status="medium"
                  label={`${formatNumber(severityCounts.medium)} medium`}
                />
              </>
            )}
          </div>
        }
      />

      {error && (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={loadData} />
        </div>
      )}

      {mutationError && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {mutationError}
        </div>
      )}

      {loading && !data ? (
        <LoadingGrid cards={4} withCharts />
      ) : data ? (
        <div className="space-y-5">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Late"
              value={formatNumber(data.kpis.late)}
              subtitle="PO lines past the agreed due date"
              icon={<Clock className="h-4 w-4" />}
              tone="red"
              onClick={() =>
                setTypeFilter((prev) => (prev === 'late_po' ? '' : 'late_po'))
              }
            />
            <KpiCard
              label="Due in 7 days"
              value={formatNumber(data.kpis.due_in_7_days)}
              subtitle="PO lines due this week"
              icon={<CalendarClock className="h-4 w-4" />}
              tone="amber"
              onClick={() =>
                setTypeFilter((prev) => (prev === 'due_soon' ? '' : 'due_soon'))
              }
            />
            <KpiCard
              label="No PO"
              value={formatNumber(data.kpis.no_po)}
              subtitle="Requisition lines not on any PO"
              icon={<PackageX className="h-4 w-4" />}
              tone="amber"
              onClick={() =>
                setTypeFilter((prev) => (prev === 'no_po' ? '' : 'no_po'))
              }
            />
            <KpiCard
              label="Drafts to approve"
              value={formatNumber(data.kpis.drafts_to_approve)}
              subtitle="Supplier emails waiting in outbox"
              icon={<Mail className="h-4 w-4" />}
              tone="indigo"
              onClick={() =>
                setTypeFilter((prev) =>
                  prev === 'draft_approval' ? '' : 'draft_approval'
                )
              }
            />
          </div>

          {/* 3 Summary Cards */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Severity Donut */}
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-semibold text-slate-900">Severity</h2>
              <p className="text-xs text-slate-500">
                How urgent the open items are
              </p>
              <div className="mt-4 flex items-center gap-4">
                <div className="relative h-36 w-36 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.severity_breakdown}
                        dataKey="count"
                        nameKey="severity"
                        innerRadius={42}
                        outerRadius={62}
                        paddingAngle={2}
                      >
                        {data.severity_breakdown.map((entry) => (
                          <Cell
                            key={entry.severity}
                            fill={SEVERITY_COLORS[entry.severity]}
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
                    <span className="text-[10px] text-slate-400">open items</span>
                    <span className="tabular-nums text-base font-bold text-slate-900">
                      {formatNumber(data.kpis.total_open)}
                    </span>
                  </div>
                </div>
                <div className="flex-1 space-y-2 text-xs">
                  {data.severity_breakdown.map((row) => (
                    <div
                      key={row.severity}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="inline-flex items-center gap-2 capitalize text-slate-700">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: SEVERITY_COLORS[row.severity],
                          }}
                        />
                        {row.severity}
                      </span>
                      <span className="tabular-nums text-slate-500">
                        <strong className="font-semibold text-slate-900">
                          {formatNumber(row.count)}
                        </strong>{' '}
                        <span className="text-slate-400">
                          {row.percentage.toFixed(1)}%
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* When it's needed */}
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-semibold text-slate-900">
                When it&apos;s needed
              </h2>
              <p className="text-xs text-slate-500">
                Open items by need-by date
              </p>
              <div className="mt-4 space-y-3">
                {(() => {
                  const maxVal = Math.max(
                    ...data.when_needed.map((w) => w.count),
                    1
                  );
                  return data.when_needed.map((row) => {
                    const isOverdue = row.bucket.toLowerCase() === 'overdue';
                    const pct = Math.max(
                      row.count > 0 ? 4 : 0,
                      (row.count / maxVal) * 100
                    );
                    return (
                      <div key={row.bucket}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">
                            {row.bucket}
                          </span>
                          <span className="tabular-nums font-medium text-slate-500">
                            {formatNumber(row.count)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              isOverdue ? 'bg-[#E11D48]' : 'bg-[#2563EB]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Top projects */}
            <div className="rounded-xl border border-slate-200/85 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-semibold text-slate-900">
                Top projects
              </h2>
              <p className="text-xs text-slate-500">
                Where the open items are
              </p>
              <div className="mt-4 space-y-3">
                {data.top_projects.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No active project items in window.
                  </p>
                ) : (
                  (() => {
                    const maxProj = Math.max(
                      ...data.top_projects.map((p) => p.count),
                      1
                    );
                    return data.top_projects.slice(0, 5).map((proj) => {
                      const pct = Math.max(
                        proj.count > 0 ? 5 : 0,
                        (proj.count / maxProj) * 100
                      );
                      return (
                        <div key={proj.project_id}>
                          <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-medium text-slate-700">
                              {proj.project_name}
                            </span>
                            <span className="shrink-0 tabular-nums font-medium text-slate-500">
                              {formatNumber(proj.count)}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#2563EB]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()
                )}
              </div>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex w-fit rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode('board')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === 'board'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Board
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === 'list'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by PO, project, part..."
                  className="w-52 rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter by severity"
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="">All severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              <select
                aria-label="Filter by item type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="">All types</option>
                <option value="late_po">Late PO</option>
                <option value="due_soon">Due in 7 days</option>
                <option value="no_po">No PO</option>
                <option value="draft_approval">Drafts to approve</option>
              </select>
            </div>
          </div>

          {/* Kanban Board View */}
          {viewMode === 'board' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {STAGE_COLUMNS.map((col) => {
                const colItems = itemsByStage[col.key];
                const isDropTarget = dragOverStage === col.key;

                return (
                  <div
                    key={col.key}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverStage(col.key);
                    }}
                    onDragLeave={() => setDragOverStage(null)}
                    onDrop={(e) => onDropColumn(e, col.key)}
                    className={`flex min-h-[380px] flex-col rounded-xl border border-t-2 p-3 transition ${col.accent} ${
                      isDropTarget
                        ? 'border-blue-400 bg-blue-50/50'
                        : 'border-slate-200/80 bg-slate-100/70'
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between px-1">
                      <h3 className="text-xs font-semibold text-slate-900">
                        {col.label}
                      </h3>
                      <span className="tabular-nums rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 shadow-2xs">
                        {colItems.length}
                      </span>
                    </div>

                    {colItems.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white/60 p-6 text-center text-xs text-slate-400">
                        Drag items here
                      </div>
                    ) : (
                      <div className="max-h-[640px] space-y-2 overflow-y-auto pr-0.5">
                        {colItems.map((item) => (
                          <div
                            key={item.id}
                            draggable
                            onDragStart={(e) => onDragStart(e, item.id)}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setDragOverStage(null);
                            }}
                            className={`cursor-grab rounded-lg border border-slate-200/90 bg-white p-2.5 shadow-2xs transition hover:border-blue-300 active:cursor-grabbing ${
                              updatingId === item.id ? 'opacity-60' : ''
                            }`}
                          >
                            <div className="mb-1.5 flex items-center justify-between gap-1.5">
                              <div className="flex min-w-0 items-center gap-1.5">
                                <StatusBadge
                                  status={item.severity}
                                  label={
                                    item.severity.charAt(0).toUpperCase() +
                                    item.severity.slice(1)
                                  }
                                />
                                <span className="truncate whitespace-nowrap text-[10px] font-medium text-slate-500">
                                  {TYPE_LABELS[item.item_type] ?? item.item_type}
                                </span>
                              </div>
                              <select
                                aria-label={`Move ${item.title} stage`}
                                value={item.stage}
                                disabled={updatingId === item.id}
                                onChange={(e) =>
                                  void handleStageChange(
                                    item.id,
                                    e.target.value as TodoStage
                                  )
                                }
                                className="shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                              >
                                {STAGE_COLUMNS.map((opt) => (
                                  <option key={opt.key} value={opt.key}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <h4
                              title={item.title}
                              className="line-clamp-1 text-xs font-semibold leading-tight text-slate-900"
                            >
                              {item.title}
                            </h4>
                            {item.subtitle && (
                              <p
                                title={item.subtitle}
                                className="mt-0.5 line-clamp-1 text-[11px] leading-tight text-slate-500"
                              >
                                {item.subtitle}
                              </p>
                            )}

                            <div className="mt-1.5 space-y-1 border-t border-slate-100 pt-1.5 text-[11px] leading-tight">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-slate-800" title={`${item.project_name ?? 'Unassigned'} (${item.project_id ?? ''})`}>
                                  <span className="text-slate-400">Proj: </span>
                                  <span className="font-medium">{item.project_name ?? 'Unassigned'}</span>
                                </span>
                                {item.project_id && (
                                  <span className="shrink-0 font-mono text-[10px] text-slate-400">
                                    {item.project_id}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-slate-800" title={`${item.part_name ?? '—'} (${item.part_id ?? ''})`}>
                                  <span className="text-slate-400">Part: </span>
                                  <span className="font-medium">{item.part_name ?? '—'}</span>
                                </span>
                                {item.part_id && (
                                  <span className="shrink-0 font-mono text-[10px] text-slate-400">
                                    {item.part_id}
                                  </span>
                                )}
                              </div>

                              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 pt-0.5 text-[10px]">
                                <div className="flex items-center gap-1 truncate">
                                  <FileText className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                                  <span className="truncate font-medium text-slate-800">
                                    {item.po_number ?? 'No PO'}
                                  </span>
                                </div>
                                <div className="text-right tabular-nums text-slate-500">
                                  Qty:{' '}
                                  <strong className="font-semibold text-slate-900">
                                    {item.required_qty !== null
                                      ? formatNumber(item.required_qty)
                                      : '—'}
                                  </strong>
                                </div>
                                <div className="truncate text-slate-500">
                                  PO: {formatDate(item.po_date)}
                                </div>
                                <div
                                  className={`truncate text-right ${
                                    item.days_overdue && item.days_overdue > 0
                                      ? 'font-medium text-rose-600'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  Due: {formatDate(item.due_date)}
                                </div>
                              </div>
                            </div>

                            {Object.keys(item.part_attributes ?? {}).length > 0 && (
                              <div className="mt-1.5 flex items-center gap-1 overflow-hidden border-t border-slate-100 pt-1.5">
                                {Object.entries(item.part_attributes)
                                  .filter(([, v]) => v !== null && v !== '')
                                  .slice(0, 3)
                                  .map(([k, v]) => (
                                    <span
                                      key={k}
                                      title={`${k}: ${String(v)}`}
                                      className="max-w-[115px] truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600"
                                    >
                                      {k}: <strong className="font-medium">{String(v)}</strong>
                                    </span>
                                  ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="rounded-xl border border-slate-200/85 bg-white shadow-2xs">
              {data.items.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No work items match filters"
                    description="Adjust severity, type, or search query to see items."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/75 text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Severity</th>
                        <th className="px-4 py-3 font-semibold">Action Item</th>
                        <th className="px-4 py-3 font-semibold">Project</th>
                        <th className="px-4 py-3 font-semibold">Part</th>
                        <th className="px-4 py-3 font-semibold">PO Number</th>
                        <th className="px-4 py-3 text-right font-semibold">Req. Qty</th>
                        <th className="px-4 py-3 font-semibold">PO Date</th>
                        <th className="px-4 py-3 font-semibold">Stage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.items.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3">
                            <StatusBadge
                              status={item.severity}
                              label={
                                item.severity.charAt(0).toUpperCase() +
                                item.severity.slice(1)
                              }
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {TYPE_LABELS[item.item_type] ?? item.item_type}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {item.project_name ?? '—'}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {item.project_id ?? ''}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">
                              {item.part_name ?? '—'}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {item.part_id ?? ''}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {item.po_number ?? 'No PO'}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-semibold text-slate-900">
                            {item.required_qty !== null
                              ? formatNumber(item.required_qty)
                              : '—'}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {formatDate(item.po_date)}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              aria-label={`Stage for ${item.title}`}
                              value={item.stage}
                              disabled={updatingId === item.id}
                              onChange={(e) =>
                                void handleStageChange(
                                  item.id,
                                  e.target.value as TodoStage
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                            >
                              {STAGE_COLUMNS.map((opt) => (
                                <option key={opt.key} value={opt.key}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Helper note at bottom */}
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              Drag any card between columns or use its stage selector to move it. Changes persist via the workflow API.
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

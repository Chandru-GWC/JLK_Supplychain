import type { ReactNode } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type { PeriodDays } from '../types/api';

export function formatNumber(val: number | null | undefined, decimals = 0): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

export function parsePeriodDays(
  value: string | null,
  fallback: PeriodDays
): PeriodDays {
  const match = ([30, 90, 365, 0] as const).find((d) => String(d) === value);
  return match ?? fallback;
}

// 'YYYY-MM-DD' alone is parsed as UTC by Date, so build it as a local date.
function parseDate(dateStr: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  return m
    ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    : new Date(dateStr);
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = parseDate(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = parseDate(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface PageHeaderProps {
  title: string;
  subtitle: string;
  accentColor?: string;
  right?: ReactNode;
}

export function PageHeader({
  title,
  subtitle,
  accentColor = 'bg-orange-500',
  right,
}: PageHeaderProps) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <div className={`mb-1.5 h-1 w-6 rounded-full ${accentColor}`} />
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>
      </div>
      {right && <div className="flex flex-wrap items-center gap-2.5">{right}</div>}
    </div>
  );
}

interface PeriodSelectorProps {
  value: PeriodDays;
  onChange: (days: PeriodDays) => void;
  options?: Array<{ label: string; value: PeriodDays }>;
}

const DEFAULT_PERIOD_OPTIONS: Array<{ label: string; value: PeriodDays }> = [
  { label: 'Last 30 days', value: 30 },
  { label: 'Last 90 days', value: 90 },
  { label: 'Last 12 months', value: 365 },
  { label: 'All time', value: 0 },
];

export function PeriodSelector({
  value,
  onChange,
  options = DEFAULT_PERIOD_OPTIONS,
}: PeriodSelectorProps) {
  return (
    <div
      role="group"
      aria-label="Select time period"
      className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs"
    >
      <Calendar className="mr-0.5 ml-1.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              active
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export type KpiTone = 'blue' | 'red' | 'amber' | 'emerald' | 'indigo' | 'slate';

const TONE_MAP: Record<KpiTone, string> = {
  blue: 'bg-blue-50 text-blue-600 border-blue-100',
  red: 'bg-rose-50 text-rose-600 border-rose-100',
  amber: 'bg-amber-50 text-amber-600 border-amber-100',
  emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
};

interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  tone?: KpiTone;
  rightSlot?: ReactNode;
  onClick?: () => void;
}

export function KpiCard({
  label,
  value,
  subtitle,
  icon,
  tone = 'blue',
  rightSlot,
  onClick,
}: KpiCardProps) {
  const baseClass =
    'flex w-full flex-col justify-between rounded-xl border border-slate-200/85 bg-white p-4 text-left shadow-2xs transition';
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${TONE_MAP[tone]}`}
        >
          {icon}
        </span>
      </div>
      <div className="mt-2.5 flex items-end justify-between gap-3">
        <div>
          <div className="tabular-nums text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </div>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        {rightSlot}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} cursor-pointer hover:border-blue-300 hover:shadow-sm`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
}

export function CoverageRing({ percentage }: { percentage: number }) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <svg className="h-10 w-10 shrink-0 -rotate-90" viewBox="0 0 40 40">
      <circle
        cx="20"
        cy="20"
        r={radius}
        fill="none"
        stroke="#E2E8F0"
        strokeWidth="4"
      />
      <circle
        cx="20"
        cy="20"
        r={radius}
        fill="none"
        stroke="#2563EB"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
      />
    </svg>
  );
}

const BADGE_VARIANTS: Record<string, string> = {
  // PO Statuses & Outcomes
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  'Delivered Late': 'bg-amber-50 text-amber-800 border-amber-200',
  'Partially Delivered': 'bg-amber-50 text-amber-800 border-amber-200',
  'Delivered On Time': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'On Track': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'At Risk': 'bg-amber-50 text-amber-800 border-amber-200',
  Delayed: 'bg-rose-50 text-rose-700 border-rose-200',
  Acknowledged: 'bg-blue-50 text-blue-700 border-blue-200',
  'Sent to Supplier': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Created: 'bg-slate-100 text-slate-700 border-slate-200',
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Cancelled: 'bg-slate-100 text-slate-500 border-slate-200 line-through',
  // Material Availability
  'Fully Covered': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Partially Covered': 'bg-amber-50 text-amber-800 border-amber-200',
  Short: 'bg-rose-50 text-rose-700 border-rose-200',
  // Severities
  critical: 'bg-rose-50 text-rose-700 border-rose-200',
  high: 'bg-amber-50 text-amber-800 border-amber-200',
  medium: 'bg-blue-50 text-blue-700 border-blue-200',
  low: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const classes =
    BADGE_VARIANTS[status] ?? 'bg-slate-100 text-slate-700 border-slate-200';

  const isNegative =
    status === 'Overdue' ||
    status === 'Short' ||
    status === 'Delayed' ||
    status === 'critical';
  const isPositive =
    status === 'Delivered' ||
    status === 'Delivered On Time' ||
    status === 'Fully Covered' ||
    status === 'On Track';
  const isWarning =
    status === 'Partially Delivered' ||
    status === 'Partially Covered' ||
    status === 'Delivered Late' ||
    status === 'At Risk' ||
    status === 'high';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${classes}`}
    >
      {isNegative && <XCircle className="h-3 w-3 shrink-0" />}
      {isPositive && <CheckCircle2 className="h-3 w-3 shrink-0" />}
      {isWarning && <Clock className="h-3 w-3 shrink-0" />}
      {label ?? status}
    </span>
  );
}

const GRID_COLS_CLASS: Record<number, string> = {
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-5',
  6: 'lg:grid-cols-6',
};

export function LoadingGrid({
  cards = 4,
  withCharts = true,
}: {
  cards?: number;
  withCharts?: boolean;
}) {
  const lgCols = GRID_COLS_CLASS[Math.min(Math.max(cards, 4), 6)] ?? 'lg:grid-cols-4';
  return (
    <div className="space-y-5 animate-pulse">
      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${lgCols}`}>
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-slate-200/80 bg-white p-4"
          >
            <div className="h-3 w-24 rounded bg-slate-100" />
            <div className="mt-4 h-7 w-20 rounded bg-slate-100" />
            <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      {withCharts && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-64 rounded-xl border border-slate-200/80 bg-white" />
          <div className="h-64 rounded-xl border border-slate-200/80 bg-white" />
        </div>
      )}
      <div className="h-72 rounded-xl border border-slate-200/80 bg-white" />
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-rose-900 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div>
          <p className="text-sm font-semibold">Unable to load supply chain data</p>
          <p className="mt-0.5 text-xs text-rose-700">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200/80 bg-white px-6 py-12 text-center">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 max-w-md text-xs text-slate-500">{description}</p>
    </div>
  );
}

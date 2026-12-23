import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileText,
  Inbox,
  Mail,
  Save,
  Search,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import {
  approveEmailDraft,
  fetchEmails,
  preparePoEmail,
  rejectEmailDraft,
  sendEmailDraft,
  updateEmailDraft,
} from '../api/client';
import {
  EmptyState,
  ErrorBanner,
  KpiCard,
  LoadingGrid,
  PageHeader,
  formatDateTime,
  formatNumber,
} from '../components/ui';
import { useRefreshContext } from '../context/RefreshContext';
import type {
  EmailDraftItem,
  EmailDraftStatus,
  EmailListResponse,
} from '../types/api';

const STATUS_TABS: Array<{ key: '' | EmailDraftStatus; label: string }> = [
  { key: '', label: 'All' },
  { key: 'pending_review', label: 'Pending Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'sent', label: 'Sent' },
  { key: 'rejected', label: 'Rejected' },
];

const STATUS_META: Record<
  EmailDraftStatus,
  { label: string; badgeClass: string }
> = {
  pending_review: {
    label: 'Pending Review',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  approved: {
    label: 'Approved',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  sent: {
    label: 'Sent',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
  },
};

export function EmailPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const poParam = searchParams.get('po') ?? '';
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get('status') ?? ''
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    searchParams.get('search') ?? ''
  );

  // A draft is composed only when the user arrived through a "Follow up" button.
  const composePo = useRef(
    searchParams.get('compose') === '1' ? poParam.trim() : ''
  );
  const latestRequest = useRef(0);
  const [composeError, setComposeError] = useState<string | null>(null);

  const [data, setData] = useState<EmailListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftSubject, setDraftSubject] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { refreshToken, setIsRefreshing } = useRefreshContext();

  const loadEmails = useCallback(
    async (preferSelectId?: string | null) => {
      const requestId = ++latestRequest.current;
      setLoading(true);
      setIsRefreshing(true);
      setError(null);
      try {
        let preparedId = preferSelectId ?? null;
        if (composePo.current && composePo.current === poParam.trim()) {
          try {
            preparedId = (await preparePoEmail(composePo.current)).id;
            setComposeError(null);
          } catch (err) {
            setComposeError(
              err instanceof Error ? err.message : 'Failed to prepare email'
            );
          }
          composePo.current = '';
        }

        const res = await fetchEmails({
          status: statusFilter || undefined,
          po: poParam.trim() || undefined,
          search: searchQuery.trim() || undefined,
        });
        if (requestId !== latestRequest.current) return;
        setData(res);

        setSelectedId((prev) => {
          if (preparedId && res.drafts.some((d) => d.id === preparedId)) {
            return preparedId;
          }
          if (prev && res.drafts.some((d) => d.id === prev)) {
            return prev;
          }
          return res.drafts[0]?.id ?? null;
        });
      } catch (err) {
        if (requestId !== latestRequest.current) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load supplier emails'
        );
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [poParam, statusFilter, searchQuery, setIsRefreshing]
  );

  useEffect(() => {
    void loadEmails();
  }, [loadEmails, refreshToken]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (poParam) next.set('po', poParam);
    if (statusFilter) next.set('status', statusFilter);
    if (searchQuery) next.set('search', searchQuery);
    setSearchParams(next, { replace: true });
  }, [poParam, statusFilter, searchQuery, setSearchParams]);

  const selectedDraft: EmailDraftItem | null =
    data?.drafts.find((d) => d.id === selectedId) ?? data?.drafts[0] ?? null;

  useEffect(() => {
    if (selectedDraft) {
      setDraftSubject(selectedDraft.subject);
      setDraftBody(selectedDraft.body);
      setActionError(null);
    } else {
      setDraftSubject('');
      setDraftBody('');
    }
  }, [selectedDraft?.id, selectedDraft?.subject, selectedDraft?.body]);

  const isDirty =
    selectedDraft !== null &&
    (draftSubject !== selectedDraft.subject || draftBody !== selectedDraft.body);
  const canEdit =
    selectedDraft !== null &&
    (selectedDraft.status === 'pending_review' ||
      selectedDraft.status === 'approved');

  async function handleSave() {
    if (!selectedDraft) return;
    setActionBusy(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const updated = await updateEmailDraft(selectedDraft.id, {
        subject: draftSubject,
        body: draftBody,
      });
      setActionNotice(
        selectedDraft.status === 'approved' && updated.status !== 'approved'
          ? 'Draft changes saved. It needs approval again.'
          : 'Draft changes saved.'
      );
      await loadEmails(updated.id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save draft'
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleApprove() {
    if (!selectedDraft) return;
    setActionBusy(true);
    setActionError(null);
    setActionNotice(null);
    try {
      if (isDirty) {
        await updateEmailDraft(selectedDraft.id, {
          subject: draftSubject,
          body: draftBody,
        });
      }
      const updated = await approveEmailDraft(selectedDraft.id);
      setActionNotice('Email draft approved.');
      await loadEmails(updated.id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to approve draft'
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleSend() {
    if (!selectedDraft || isDirty) return;
    setActionBusy(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const updated = await sendEmailDraft(selectedDraft.id);
      setActionNotice(
        updated.po_number
          ? `Marked as sent and logged for ${updated.po_number}.`
          : 'Marked as sent.'
      );
      await loadEmails(updated.id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to mark as sent'
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleReject() {
    if (!selectedDraft) return;
    setActionBusy(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const updated = await rejectEmailDraft(
        selectedDraft.id,
        'Dismissed by buyer'
      );
      setActionNotice('Draft marked as rejected.');
      await loadEmails(updated.id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reject draft'
      );
    } finally {
      setActionBusy(false);
    }
  }

  function clearPoFilter() {
    const next = new URLSearchParams(searchParams);
    next.delete('po');
    setSearchParams(next, { replace: true });
  }

  return (
    <div>
      <PageHeader
        title="Supplier Email & Follow-ups"
        subtitle="Review and approve supplier follow-ups, send them from your mail client, then mark them as sent."
        accentColor="bg-orange-500"
        right={
          poParam ? (
            <button
              type="button"
              onClick={clearPoFilter}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-600 px-3 py-1.5 text-xs font-medium text-white shadow-2xs transition hover:bg-blue-700"
            >
              <span>Filtered to {poParam}</span>
              <X className="h-3.5 w-3.5" />
            </button>
          ) : undefined
        }
      />

      {composeError && (
        <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
          {composeError}
        </div>
      )}

      {error && (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={() => void loadEmails()} />
        </div>
      )}

      {loading && !data ? (
        <LoadingGrid cards={4} withCharts={false} />
      ) : data ? (
        <div className="space-y-5">
          {/* 1) KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Pending Review"
              value={formatNumber(data.kpis.pending_review)}
              subtitle="Drafts awaiting buyer approval"
              icon={<Clock className="h-4 w-4" />}
              tone="amber"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'pending_review' ? '' : 'pending_review'
                )
              }
            />
            <KpiCard
              label="Approved"
              value={formatNumber(data.kpis.approved)}
              subtitle="Ready for you to send"
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="blue"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'approved' ? '' : 'approved'
                )
              }
            />
            <KpiCard
              label="Sent"
              value={formatNumber(data.kpis.sent)}
              subtitle="Marked as sent by a buyer"
              icon={<Send className="h-4 w-4" />}
              tone="emerald"
              onClick={() =>
                setStatusFilter((prev) => (prev === 'sent' ? '' : 'sent'))
              }
            />
            <KpiCard
              label="Follow-ups Logged"
              value={formatNumber(data.kpis.total_followups_logged)}
              subtitle="Total PO outreach entries"
              icon={<Mail className="h-4 w-4" />}
              tone="slate"
            />
          </div>

          {/* 2) Filter Bar + Split Mail Workspace */}
          <div className="rounded-xl border border-slate-200/85 bg-white shadow-2xs">
            <div className="border-b border-slate-200/80 p-4">
              <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                <div className="inline-flex w-fit flex-wrap rounded-lg border border-slate-200 bg-slate-100/80 p-0.5">
                  {STATUS_TABS.map((t) => {
                    const active = statusFilter === t.key;
                    const count =
                      t.key === ''
                        ? data.kpis.total
                        : data.kpis[t.key];
                    return (
                      <button
                        key={t.key || 'all'}
                        type="button"
                        onClick={() => setStatusFilter(t.key)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t.label} ({formatNumber(count)})
                      </button>
                    );
                  })}
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search supplier, PO, subject..."
                    className="w-64 rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {data.drafts.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No emails match your filters"
                  description="Clear the search or status filter, or click Follow up on any PO in PO Tracking to compose an email."
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left Column: Email List */}
                <div className="max-h-[680px] divide-y divide-slate-100 overflow-y-auto border-b border-slate-200/80 lg:col-span-5 lg:border-r lg:border-b-0">
                  {data.drafts.map((item) => {
                    const isSelected = selectedDraft?.id === item.id;
                    const meta = STATUS_META[item.status] ?? STATUS_META.pending_review;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          setActionNotice(null);
                          setActionError(null);
                        }}
                        className={`flex w-full flex-col gap-1.5 p-4 text-left transition ${
                          isSelected
                            ? 'bg-blue-50/70 ring-1 ring-inset ring-blue-200'
                            : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            {item.po_number && (
                              <span className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-700">
                                <FileText className="h-2.5 w-2.5" />
                                {item.po_number}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500">
                            {formatDateTime(item.sent_at ?? item.updated_at)}
                          </span>
                        </div>

                        <div className="text-xs font-semibold text-slate-900">
                          {item.subject}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                          <span className="truncate font-medium">
                            {item.supplier ?? 'Internal Supply Chain Digest'}
                          </span>
                          {item.projects.length > 0 && (
                            <span className="max-w-[160px] truncate text-slate-500">
                              {item.projects[0]}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Right Column: Email Detail & Composer */}
                <div className="p-5 lg:col-span-7">
                  {selectedDraft ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                STATUS_META[selectedDraft.status].badgeClass
                              }`}
                            >
                              {STATUS_META[selectedDraft.status].label}
                            </span>
                            {selectedDraft.po_number && (
                              <Link
                                to={`/po-tracking?search=${encodeURIComponent(
                                  selectedDraft.po_number
                                )}&days=0`}
                                className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-blue-700 hover:border-blue-300"
                              >
                                {selectedDraft.po_number}
                                <ArrowUpRight className="h-3 w-3" />
                              </Link>
                            )}
                            <span className="text-[11px] text-slate-500">
                              v{selectedDraft.version}
                            </span>
                          </div>

                          <div className="text-xs text-slate-600">
                            <span className="font-semibold text-slate-900">
                              To:{' '}
                            </span>
                            {selectedDraft.supplier ?? 'Internal Team'}
                            {selectedDraft.recipient_email && (
                              <span className="ml-1.5 font-mono text-[11px] text-slate-500">
                                &lt;{selectedDraft.recipient_email}&gt;
                              </span>
                            )}
                          </div>

                          {selectedDraft.projects.length > 0 && (
                            <div className="text-xs text-slate-600">
                              <span className="font-semibold text-slate-900">
                                Project:{' '}
                              </span>
                              {selectedDraft.projects.join(', ')}
                            </div>
                          )}
                        </div>

                        <div className="text-right text-[11px] text-slate-500">
                          <div>
                            Updated {formatDateTime(selectedDraft.updated_at)}
                          </div>
                          {selectedDraft.sent_at && (
                            <div className="font-medium text-emerald-700">
                              Sent {formatDateTime(selectedDraft.sent_at)}
                            </div>
                          )}
                        </div>
                      </div>

                      {actionNotice && (
                        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                          <span className="inline-flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            {actionNotice}
                          </span>
                          <button
                            type="button"
                            onClick={() => setActionNotice(null)}
                            className="text-emerald-700 hover:text-emerald-900"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      {actionError && (
                        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
                          {actionError}
                        </div>
                      )}

                      <div className="space-y-3">
                        <div>
                          <label
                            htmlFor="email-subject"
                            className="mb-1 block text-[11px] font-semibold text-slate-600"
                          >
                            Subject
                          </label>
                          <input
                            id="email-subject"
                            type="text"
                            value={draftSubject}
                            disabled={!canEdit || actionBusy}
                            onChange={(e) => setDraftSubject(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none disabled:opacity-75"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="email-body"
                            className="mb-1 block text-[11px] font-semibold text-slate-600"
                          >
                            Message Body
                          </label>
                          <textarea
                            id="email-body"
                            rows={10}
                            value={draftBody}
                            disabled={!canEdit || actionBusy}
                            onChange={(e) => setDraftBody(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none disabled:opacity-75"
                          />
                        </div>
                      </div>

                      {canEdit && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={!isDirty || actionBusy}
                              onClick={() => void handleSave()}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                            >
                              <Save className="h-3.5 w-3.5" />
                              Save Draft
                            </button>

                            {selectedDraft.status === 'pending_review' && (
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => void handleApprove()}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => void handleReject()}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={
                              actionBusy ||
                              isDirty ||
                              selectedDraft.status !== 'approved'
                            }
                            title="This app does not deliver email. Send it from your mail client, then record it here."
                            onClick={() => void handleSend()}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-blue-700 disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Mark as Sent
                          </button>
                        </div>
                      )}

                      {poParam && data.selected_po_followups.length > 0 && (
                        <div className="mt-4 border-t border-slate-200/80 pt-4">
                          <h3 className="mb-2 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                            Previous Follow-ups on {poParam} (
                            {data.selected_po_followups.length})
                          </h3>
                          <ul className="space-y-2">
                            {data.selected_po_followups.map((fu) => (
                              <li
                                key={fu.id}
                                className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
                              >
                                <div className="mb-0.5 flex items-center justify-between text-[11px] text-slate-500">
                                  <span className="font-medium capitalize text-slate-900">
                                    {fu.channel} · {fu.created_by}
                                  </span>
                                  <span>{formatDateTime(fu.created_at)}</span>
                                </div>
                                <p className="text-slate-600">{fu.note}</p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex h-64 flex-col items-center justify-center text-center text-xs text-slate-500">
                      <Inbox className="mb-2 h-6 w-6 text-slate-300" />
                      Select an email from the list to view or edit.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

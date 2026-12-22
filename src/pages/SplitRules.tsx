// SplitRules page.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { History, Pause, Pencil, Play, Plus, Search, Trash2, Zap } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { formatMoney } from '../lib/format';
import type { Income, Paged, RuleSummary, SplitRule } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { KycGate } from '../components/common';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '../components/ui/States';
import { Pagination } from '../components/ui/Foundation';
import { RunNowModal } from '../components/RunNowModal';
import { useToast } from '../components/ui/Toast';

type StatusFilter = 'all' | 'active' | 'paused';

const SEGMENT_COLORS = ['#33A7F5', '#2AD4C8', '#171918', '#17415D', '#2548B8', '#4BA9F5', '#8B3DF5', '#F5582A', '#22A447'];

function formatListDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    const day = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'Africa/Lagos',
    }).format(date);
    const time = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Africa/Lagos',
    })
      .format(date)
      .replace(' ', '');
    return `${day} | ${time}`;
  } catch {
    return iso;
  }
}

/** Split rules list page. */
export default function SplitRules() {
  const { kycApproved, user } = useAuth();
  const kycOk = kycApproved || user?.kycStatus === 'approved';
  const queryClient = useQueryClient();
  const toast = useToast();

  const [status, setStatus] = useState<StatusFilter>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [runOpen, setRunOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SplitRule | null>(null);

  const summaryQ = useQuery({
    queryKey: ['split-rules', 'summary'],
    queryFn: () => api<RuleSummary>('/split-rules/summary'),
  });
  const rulesQ = useQuery({
    queryKey: ['split-rules', 'list', status, search, page],
    queryFn: () =>
      api<Paged<SplitRule>>('/split-rules', { query: { status, search: search || undefined, page, limit: 10 } }),
  });
  const incomeQ = useQuery({
    queryKey: ['income'],
    queryFn: () => api<{ income: Income | null }>('/setup/income'),
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['split-rules'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['wallets'] }),
      queryClient.invalidateQueries({ queryKey: ['beneficiaries'] }),
    ]);
  };

  const toggleMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: 'active' | 'paused' }) =>
      api(`/split-rules/${id}`, { method: 'PATCH', body: { status: nextStatus } }),
    onSuccess: async (_res, vars) => {
      await invalidate();
      toast.success(
        vars.nextStatus === 'paused' ? 'Rule paused' : 'Rule resumed',
        vars.nextStatus === 'paused' ? 'It will be skipped on future split runs.' : 'It will run in priority order on the next split.',
      );
    },
    onError: (err) => toast.error('Could not update rule', errorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/split-rules/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await invalidate();
      toast.success('Rule deleted', 'Past split executions and transactions are kept.');
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error('Could not delete rule', errorMessage(err));
      setDeleteTarget(null);
    },
  });

  const summary = summaryQ.data;
  const income = incomeQ.data?.income;
  const rules = rulesQ.data?.data ?? [];
  const baseline = income?.monthlyAmount ?? summary?.baselineSalary ?? null;
  const segments = summary?.segments ?? [];

  const money = (value: number) => formatMoney(value, 'NGN', { decimals: false });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Split Rules"
        actions={
          <>
            <ButtonLink to="/app/split-runs" variant="secondary" leftIcon={<History className="size-4" />}>
              History
            </ButtonLink>
            <Button variant="secondary" onClick={() => setRunOpen(true)} leftIcon={<Zap className="size-4" />}>
              Run Now
            </Button>
            <ButtonLink to="/app/split-rules/new" leftIcon={<Plus className="size-4" />}>
              Add New Rule
            </ButtonLink>
          </>
        }
      />

      {!kycOk && (
        <KycGate
          title="Identity verification required to activate split rules"
          description="You can set your salary income and wallets now. Once your identity verification is approved, you can add rules and run splits."
          compact
        />
      )}

      {/* Summary panel */}
      <section className="panel overflow-hidden p-4 sm:p-6" aria-labelledby="allocation-summary-title">
        <h2 id="allocation-summary-title" className="sr-only">
          Salary allocation summary
        </h2>
        {summaryQ.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : summaryQ.isError ? (
          <ErrorState error={summaryQ.error} onRetry={() => summaryQ.refetch()} compact />
        ) : (
          <div className="rounded-2xl bg-gradient-to-b from-[#EAF6FF] via-[#F3FAFF] to-transparent p-2 sm:px-4 sm:py-5">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-[13px] text-ink-500">Monthly Salary Baseline</p>
                <p className="mt-2 text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink-900 sm:text-[32px]">
                  {baseline ? money(baseline) : '—'}
                </p>
                {!baseline && (
                  <Link to="/app/settings?tab=salary" className="mt-2 inline-block text-[13px] font-medium text-brand-500 hover:underline">
                    Set your salary income
                  </Link>
                )}
              </div>
              <dl className="flex flex-wrap gap-x-10 gap-y-3">
                <div>
                  <dt className="text-[13px] text-ink-500">Total Allocated</dt>
                  <dd className="mt-1.5 text-xl font-semibold tabular-nums text-ink-900">{money(summary?.totalAllocated ?? 0)}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-500">Spend Account Remainder</dt>
                  <dd className={cn('mt-1.5 text-xl font-semibold tabular-nums', summary?.overAllocated ? 'text-danger-600' : 'text-success-600')}>
                    {money(summary?.remainder ?? 0)}
                  </dd>
                </div>
              </dl>
            </div>

            {summary?.overAllocated && (
              <InlineAlert tone="danger" className="mt-5" title="Your active rules allocate more than your salary">
                Rules that cannot be fully funded are skipped at run time. Reduce an amount or percentage so your plan fits within your salary.
              </InlineAlert>
            )}

            <div className="mt-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[15px] font-medium text-ink-900">
                  Allocation Progress: <span className="text-ink-600">{summary?.allocatedPercent ?? 0}% of Salary</span>
                </p>
                <p className="text-[13px] text-ink-500">{money(summary?.remainder ?? 0)} unallocated</p>
              </div>

              <div
                className="mt-3 flex h-4 w-full items-center gap-1"
                role="img"
                aria-label={`Allocation: ${summary?.allocatedPercent ?? 0}% allocated across ${segments.length || summary?.activeRules || 0} rules, ${summary?.remainderPercent ?? 0}% unallocated`}
              >
                {(segments.length > 0 ? segments : []).map((seg, i) => {
                  const amount = seg.amount || 0;
                  const width = baseline && baseline > 0 ? Math.min(100, (amount / baseline) * 100) : seg.percent ?? 0;
                  return (
                    <span
                      key={seg.ruleId || seg.id || i}
                      title={`${seg.name || seg.label || 'Rule'}: ${money(amount)}`}
                      className="h-full rounded-full"
                      style={{ width: `${width}%`, backgroundColor: seg.color || SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
                    />
                  );
                })}
                {segments.length === 0 && (summary?.totalAllocated ?? 0) > 0 && (
                  <span
                    className="h-full rounded-full bg-brand-500"
                    style={{ width: `${baseline && baseline > 0 ? Math.min(100, ((summary?.totalAllocated ?? 0) / baseline) * 100) : 100}%` }}
                  />
                )}
                <span className="h-full flex-1 rounded-full bg-ink-200/70" />
              </div>

              {segments.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                  {segments.map((seg, i) => (
                    <li key={seg.ruleId || seg.id || i} className="inline-flex items-center gap-2 text-[13px] text-ink-800">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: seg.color || SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
                        aria-hidden="true"
                      />
                      {seg.name || seg.label || 'Rule'}
                    </li>
                  ))}
                  <li className="inline-flex items-center gap-2 text-[13px] text-ink-500">
                    <span className="size-2.5 rounded-full bg-ink-200" aria-hidden="true" />
                    Spend Balance
                  </li>
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Rules table */}
        <section className="mt-4 overflow-hidden rounded-2xl border border-ink-200 bg-white" aria-labelledby="all-rules-title">
          <div className="flex flex-col gap-3 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <h2 id="all-rules-title" className="text-[17px] font-medium text-ink-900">
            All Salary Rules
          </h2>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <form
              role="search"
              className="relative w-full sm:w-[236px]"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(searchInput.trim());
                setPage(1);
              }}
            >
              <label htmlFor="rules-search" className="sr-only">
                Search split rules
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <input
                id="rules-search"
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (!e.target.value) {
                    setSearch('');
                    setPage(1);
                  }
                }}
                placeholder="Search"
                className="h-10 w-full rounded-xl border border-ink-200 bg-ink-50/50 pl-10 pr-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              />
            </form>
            <div className="inline-flex w-fit items-center rounded-xl bg-ink-100 p-1" role="tablist" aria-label="Filter rules by status">
              {(['all', 'active', 'paused'] as StatusFilter[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={status === value}
                  onClick={() => {
                    setStatus(value);
                    setPage(1);
                  }}
                  className={cn(
                    'inline-flex h-8 items-center rounded-lg px-3.5 text-[13px] font-medium capitalize transition',
                    status === value ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900',
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        </div>

        {rulesQ.isLoading ? (
          <div className="space-y-2 border-t border-ink-100 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : rulesQ.isError ? (
          <div className="border-t border-ink-100 p-5">
            <ErrorState error={rulesQ.error} onRetry={() => rulesQ.refetch()} compact />
          </div>
        ) : rules.length === 0 ? (
          <div className="border-t border-ink-100">
            <EmptyState
              title={search || status !== 'all' ? 'No rules match' : 'No split rules yet'}
              description={
                search || status !== 'all'
                  ? 'Try a different search term or filter.'
                  : kycOk
                    ? 'Create your first rule: choose a destination, a fixed amount or a percentage, and a priority.'
                    : 'Once your identity verification is approved, you can create rules that split your salary automatically.'
              }
              action={
                kycOk ? (
                  <ButtonLink to="/app/split-rules/new" leftIcon={<Plus className="size-4" />}>
                    Create your first rule
                  </ButtonLink>
                ) : (
                  <ButtonLink to="/app/kyc">Complete verification</ButtonLink>
                )
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto border-t border-ink-100 md:block">
              <table className="w-full min-w-[920px] text-left">
                <thead className="bg-ink-50/40">
                  <tr>
                    <th className="table-th">Rule Name</th>
                    <th className="table-th">Destination</th>
                    <th className="table-th">Method</th>
                    <th className="table-th">Date Created</th>
                    <th className="table-th">Allocated This Month</th>
                    <th className="table-th text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {rules.map((rule) => {
                    const destinationPaused = !!rule.destination?.paused && rule.destinationType === 'beneficiary';
                    const notOperational = rule.status === 'active' && destinationPaused;
                    const destinationHref = rule.destination?.id
                      ? rule.destinationType === 'wallet'
                        ? `/app/wallets/${rule.destination.id}`
                        : `/app/beneficiaries/${rule.destination.id}`
                      : null;
                    return (
                      <tr key={rule.id} className="transition hover:bg-ink-50/50">
                        <td className="table-td">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link to={`/app/split-rules/${rule.id}/edit`} className="text-[13px] font-medium text-ink-900 hover:text-brand-700 hover:underline">
                              {rule.name}
                            </Link>
                            {rule.status !== 'active' && (
                              <Badge tone="neutral">{rule.status === 'paused' ? 'Paused' : rule.status}</Badge>
                            )}
                            {notOperational && <Badge tone="warning">Destination paused</Badge>}
                          </div>
                        </td>
                        <td className="table-td whitespace-nowrap text-[13px]">
                          {(() => {
                            const destTag =
                              rule.destinationType === 'wallet'
                                ? 'wallet'
                                : rule.destination?.label ||
                                  (rule.destination as { bankName?: string } | undefined)?.bankName ||
                                  'beneficiary';
                            const label = (
                              <>
                                {rule.destination?.name}{' '}
                                <span className="text-ink-500">({destTag})</span>
                              </>
                            );
                            return destinationHref ? (
                              <Link to={destinationHref} className="text-ink-800 hover:text-brand-700 hover:underline">
                                {label}
                              </Link>
                            ) : (
                              <span className="text-ink-800">{label}</span>
                            );
                          })()}
                        </td>
                        <td className="table-td whitespace-nowrap text-[13px] text-ink-800">{rule.displayValue}</td>
                        <td className="table-td whitespace-nowrap text-[13px] text-ink-600">{formatListDate(rule.createdAt)}</td>
                        <td className="table-td whitespace-nowrap text-[13px] font-medium tabular-nums text-ink-900">
                          {formatMoney(rule.allocatedThisMonth ?? 0, 'NGN', { decimals: false })}
                        </td>
                        <td className="table-td">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => toggleMutation.mutate({ id: rule.id, nextStatus: rule.status === 'active' ? 'paused' : 'active' })}
                              disabled={toggleMutation.isPending && toggleMutation.variables?.id === rule.id}
                              className="inline-flex size-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 disabled:opacity-50"
                              aria-label={rule.status === 'active' ? `Pause ${rule.name}` : `Resume ${rule.name}`}
                              title={rule.status === 'active' ? 'Pause rule' : 'Resume rule'}
                            >
                              {rule.status === 'active' ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
                            </button>
                            <Link
                              to={`/app/split-rules/${rule.id}/edit`}
                              className="inline-flex size-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
                              aria-label={`Edit ${rule.name}`}
                              title="Edit rule"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(rule)}
                              className="inline-flex size-8 items-center justify-center rounded-lg text-danger-500 transition hover:bg-danger-50 hover:text-danger-600"
                              aria-label={`Delete ${rule.name}`}
                              title="Delete rule"
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-ink-100 border-t border-ink-100 md:hidden">
              {rules.map((rule) => (
                <li key={rule.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/app/split-rules/${rule.id}/edit`} className="block truncate text-sm font-semibold text-ink-900">
                        {rule.name}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-ink-500">
                        {rule.destination?.name} · {rule.displayValue}
                      </p>
                      <p className="mt-1 text-xs text-ink-500">
                        {formatMoney(rule.allocatedThisMonth ?? 0, 'NGN', { decimals: false })} allocated this month
                        {rule.status !== 'active' ? ' · Paused' : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleMutation.mutate({ id: rule.id, nextStatus: rule.status === 'active' ? 'paused' : 'active' })}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100"
                        aria-label={rule.status === 'active' ? `Pause ${rule.name}` : `Resume ${rule.name}`}
                      >
                        {rule.status === 'active' ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
                      </button>
                      <Link
                        to={`/app/split-rules/${rule.id}/edit`}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100"
                        aria-label={`Edit ${rule.name}`}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(rule)}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-danger-500 transition hover:bg-danger-50"
                        aria-label={`Delete ${rule.name}`}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {rulesQ.data && (
              <div className="border-t border-ink-100 px-4 py-4 sm:px-6">
                <Pagination
                  page={rulesQ.data.pagination.page}
                  pages={rulesQ.data.pagination.pages}
                  total={rulesQ.data.pagination.total}
                  limit={rulesQ.data.pagination.limit}
                  onPage={setPage}
                />
              </div>
            )}
          </>
        )}
        </section>
      </section>

      <RunNowModal open={runOpen} onClose={() => setRunOpen(false)} />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
        title={deleteTarget ? `Delete “${deleteTarget.name}”?` : 'Delete rule'}
        description="The rule will stop running and be removed from your active rules. Historical executions and transactions are kept."
        confirmLabel="Delete rule"
      >
        {deleteTarget && (
          <p className="text-sm leading-6 text-ink-600">
            Destination: <span className="font-medium text-ink-900">{deleteTarget.destination?.name}</span>. You can create a new rule for this destination later.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CalendarClock,
  History,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Split,
  Trash2,
  Zap,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { formatDate, formatMoney } from '../lib/format';
import type { DashboardSummary, Income, Paged, RuleSummary, SplitRule } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { KycGate, StatusBadge } from '../components/common';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '../components/ui/States';
import { FilterPills } from '../components/ui/Tabs';
import { Pagination } from '../components/ui/Foundation';
import { RunNowModal } from '../components/RunNowModal';
import { useToast } from '../components/ui/Toast';

type StatusFilter = 'all' | 'active' | 'paused';

const SEGMENT_FALLBACK_COLORS = ['#33A7F5', '#8B3DF5', '#F5582A', '#22A447', '#EC4899', '#F5B82A', '#14B8A6', '#E5484D'];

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
  const dashboardQ = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => api<DashboardSummary>('/dashboard/summary'),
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
      toast.success(vars.nextStatus === 'paused' ? 'Rule paused' : 'Rule resumed', vars.nextStatus === 'paused' ? 'It will be skipped on future split runs.' : 'It will run in priority order on the next split.');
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
  const nextDate = income?.nextPayday || dashboardQ.data?.nextSplitRun?.date || null;
  const fundAvailable = dashboardQ.data?.nextSplitRun?.fundStatus === 'available';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Split Rules"
        description="Your instructions for dividing your salary. When salary is confirmed, active rules run in priority order."
        actions={
          <>
            <ButtonLink to="/app/split-runs" variant="secondary" leftIcon={<History className="size-4" />}>
              Split history
            </ButtonLink>
            <ButtonLink to="/app/split-rules/new" leftIcon={<Plus className="size-4" />}>
              Add split rule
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

      {/* Next split + summary */}
      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="card flex flex-col p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">Next expected salary &amp; split</h2>
              <p className="mt-0.5 text-[13px] text-ink-500">Estimated from your payday — never confirmation of salary.</p>
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <CalendarClock className="size-5" aria-hidden="true" />
            </span>
          </div>
          {nextDate ? (
            <>
              <p className="mt-4 text-xl font-semibold tracking-[-0.01em] text-ink-900 sm:text-2xl">{formatDate(nextDate, 'long')}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge tone="neutral" dot>
                  Expected, not confirmed
                </Badge>
                {fundAvailable ? (
                  <Badge tone="success" dot>
                    Salary funds available
                  </Badge>
                ) : (
                  <Badge tone="pending" dot>
                    Salary still awaited
                  </Badge>
                )}
              </div>
              <p className="mt-3 text-[13px] leading-5 text-ink-500">
                {fundAvailable
                  ? 'Eligible, unallocated salary is in your salary account. Run Now splits it with your active rules.'
                  : 'Automatic splits only begin after a qualifying salary payment is confirmed and available. If salary has not arrived by this date, nothing runs.'}
              </p>
            </>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-ink-200 bg-ink-50/60 px-4 py-5 text-center">
              <p className="text-sm font-semibold text-ink-800">No salary date set yet</p>
              <p className="mt-1 text-[13px] leading-5 text-ink-500">Set your expected payday to see your next split date.</p>
              <ButtonLink to="/app/settings?tab=salary" size="sm" variant="secondary" className="mt-3">
                Set salary date
              </ButtonLink>
            </div>
          )}
          <div className="mt-5 flex flex-1 flex-col justify-end gap-2 border-t border-ink-100 pt-4 sm:flex-row">
            <Button onClick={() => setRunOpen(true)} className="w-full sm:w-auto" leftIcon={<Zap className="size-4" />}>
              Run Now
            </Button>
            <ButtonLink to="/app/split-runs" variant="ghost" className="w-full sm:w-auto" rightIcon={<History className="size-4" />}>
              View previous runs
            </ButtonLink>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">Monthly salary allocation</h2>
              <p className="mt-0.5 text-[13px] text-ink-500">
                {baseline ? (
                  <>
                    Based on your expected salary of <span className="font-medium text-ink-700">{formatMoney(baseline)}</span>.
                  </>
                ) : (
                  'Add your salary income to see how your rules fit.'
                )}
              </p>
            </div>
            <Badge tone={summary?.overAllocated ? 'danger' : 'info'}>{summary?.activeRules ?? 0} active</Badge>
          </div>

          {summaryQ.isLoading ? (
            <div className="mt-5 space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : summaryQ.isError ? (
            <ErrorState error={summaryQ.error} onRetry={() => summaryQ.refetch()} compact />
          ) : (
            <>
              {summary?.overAllocated && (
                <InlineAlert tone="danger" className="mt-4" title="Your active rules allocate more than your salary">
                  Rules that cannot be fully funded are skipped at run time. Reduce an amount or percentage so your plan fits within your salary.
                </InlineAlert>
              )}
              <div className="mt-5">
                <div className="flex h-3.5 overflow-hidden rounded-full bg-ink-100">
                  {summary && summary.segments && summary.segments.length > 0 ? (
                    summary.segments.map((seg, i) => {
                      const amount = seg.amount || 0;
                      const width = baseline && baseline > 0 ? Math.min(100, (amount / baseline) * 100) : seg.percent ?? 0;
                      return (
                        <span
                          key={seg.ruleId || seg.id || i}
                          title={`${seg.name || seg.label || 'Rule'}: ${formatMoney(amount)}`}
                          style={{ width: `${width}%`, backgroundColor: seg.color || SEGMENT_FALLBACK_COLORS[i % SEGMENT_FALLBACK_COLORS.length] }}
                        />
                      );
                    })
                  ) : (
                    summary && summary.totalAllocated > 0 && (
                      <span
                        className="bg-brand-500"
                        style={{ width: `${baseline && baseline > 0 ? Math.min(100, (summary.totalAllocated / baseline) * 100) : 100}%` }}
                      />
                    )
                  )}
                  {(baseline ?? 0) > 0 && <span className="flex-1 bg-ink-200" />}
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-ink-500">Total allocated</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums text-ink-900">{formatMoney(summary?.totalAllocated ?? 0)}</dd>
                    <dd className="text-xs text-ink-500">{summary?.allocatedPercent ?? 0}% of salary</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-500">To beneficiaries</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums text-ink-900">{formatMoney(summary?.toBeneficiaries ?? 0)}</dd>
                    <dd className="text-xs text-ink-500">External transfers</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-500">Remainder</dt>
                    <dd className={cn('mt-0.5 text-lg font-semibold tabular-nums', summary?.overAllocated ? 'text-danger-600' : 'text-ink-900')}>
                      {formatMoney(summary?.remainder ?? 0)}
                    </dd>
                    <dd className="text-xs text-ink-500">{summary?.remainderPercent ?? 0}% stays in your salary account</dd>
                  </div>
                </dl>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Rules list */}
      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">Your rules</h2>
            <p className="mt-0.5 text-[13px] text-ink-500">Priority 1 runs first. Equal priorities run in the order they were created.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <FilterPills
              ariaLabel="Filter rules by status"
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
              items={[
                { value: 'all', label: 'All' },
                { value: 'active', label: 'Active', count: summary?.activeRules },
                { value: 'paused', label: 'Paused' },
              ]}
            />
            <form
              role="search"
              className="relative w-full sm:w-56"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(searchInput.trim());
                setPage(1);
              }}
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search rule or destination"
                aria-label="Search split rules"
                className="input-base h-10 pl-9 text-sm"
              />
            </form>
          </div>
        </div>

        {rulesQ.isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        ) : rulesQ.isError ? (
          <div className="p-5">
            <ErrorState error={rulesQ.error} onRetry={() => rulesQ.refetch()} compact />
          </div>
        ) : rules.length === 0 ? (
          <EmptyState
            icon={<Split className="size-6" />}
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
        ) : (
          <>
            <ul className="divide-y divide-ink-100">
              {rules.map((rule) => {
                const destinationPaused = !!rule.destination?.paused && rule.destinationType === 'beneficiary';
                const notOperational = rule.status === 'active' && destinationPaused;
                return (
                  <li key={rule.id} className="p-4 transition hover:bg-ink-50/40 sm:px-5 sm:py-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                        <span
                          className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl text-[11px] font-semibold leading-none"
                          style={{
                            backgroundColor: `${rule.destination?.color || '#33A7F5'}1A`,
                            color: rule.destination?.color || '#1773B8',
                          }}
                          aria-label={`Priority ${rule.priority}`}
                        >
                          <span className="text-[9px] font-medium uppercase tracking-wide opacity-70">Prio</span>
                          <span className="mt-0.5 text-sm font-bold">#{rule.priority}</span>
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/app/split-rules/${rule.id}/edit`}
                              className="truncate text-[15px] font-semibold text-ink-900 hover:text-brand-700"
                            >
                              {rule.name}
                            </Link>
                            <StatusBadge status={rule.status} icon={false} />
                            {notOperational && (
                              <Badge tone="warning" icon>
                                Destination paused
                              </Badge>
                            )}
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-500">
                            <Link
                              to={
                                rule.destination?.id
                                  ? rule.destinationType === 'wallet'
                                    ? `/app/wallets/${rule.destination.id}`
                                    : `/app/beneficiaries/${rule.destination.id}`
                                  : '/app/split-rules'
                              }
                              className="inline-flex items-center gap-1.5 font-medium text-ink-700 hover:text-brand-700 hover:underline"
                            >
                              <span className="size-2 rounded-full" style={{ backgroundColor: rule.destination?.color || '#33A7F5' }} aria-hidden="true" />
                              {rule.destination?.name}
                            </Link>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">{rule.destinationType}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {rule.method === 'percentage' ? 'Percentage' : 'Fixed amount'} · <span className="font-medium text-ink-800">{rule.displayValue}</span>
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pl-14 sm:pl-[60px] lg:justify-end lg:pl-0">
                        <div className="text-left lg:text-right">
                          <p className="text-xs text-ink-500">Expected per salary</p>
                          <p className="text-sm font-semibold tabular-nums text-ink-900">{formatMoney(rule.plannedAmount)}</p>
                          {rule.allocatedThisMonth > 0 && (
                            <p className="text-[11px] text-ink-500">{formatMoney(rule.allocatedThisMonth)} allocated this month</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <ButtonLink
                            to={`/app/split-rules/${rule.id}/edit`}
                            variant="ghost"
                            size="sm"
                            leftIcon={<Pencil className="size-3.5" />}
                            aria-label={`Edit ${rule.name}`}
                          >
                            Edit
                          </ButtonLink>
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={toggleMutation.isPending && toggleMutation.variables?.id === rule.id}
                            onClick={() => toggleMutation.mutate({ id: rule.id, nextStatus: rule.status === 'active' ? 'paused' : 'active' })}
                            leftIcon={rule.status === 'active' ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                          >
                            {rule.status === 'active' ? 'Pause' : 'Resume'}
                          </Button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rule)}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-danger-50 hover:text-danger-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger-500/20"
                            aria-label={`Delete ${rule.name}`}
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            {rulesQ.data && (
              <div className="px-4 pb-4 sm:px-5">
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

      <p className="flex items-start gap-2 text-xs leading-5 text-ink-500">
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        A split rule is your instruction; a split execution is the actual processing of your rules against available salary funds. See both separately in{' '}
        <Link to="/app/split-runs" className="font-medium text-brand-600 hover:underline">
          Split history
        </Link>
        .
      </p>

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

// SplitRuns page.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Clock3, History } from 'lucide-react';
import { api } from '../lib/api';
import { cn } from '../lib/cn';
import { formatDate, formatMoney, formatTimeAgo } from '../lib/format';
import { normalizeRun, runStatusLabel, runStatusTone } from '../lib/splitRuns';
import type { Paged, SplitRun } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { Badge } from '../components/ui/Badge';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { Pagination } from '../components/ui/Foundation';

/** Split runs list page. */
export default function SplitRuns() {
  const [page, setPage] = useState(1);
  const runsQ = useQuery({
    queryKey: ['split-runs', 'history', page],
    queryFn: () => api<Paged<SplitRun>>('/split-runs', { query: { page, limit: 10 } }),
  });

  const runs = (runsQ.data?.data ?? []).map(normalizeRun);

  return (
    <div>
      <PageHeader
        title="Split history"
        description="Every split execution — automatic payday runs and manual Run Now runs — with what happened to each rule."
        backTo="/app/split-rules"
        backLabel="Back to split rules"
        actions={
          <ButtonLink to="/app/split-rules" variant="secondary" leftIcon={<History className="size-4" />}>
            Manage split rules
          </ButtonLink>
        }
      />

      {runsQ.isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
      ) : runsQ.isError ? (
        <ErrorState error={runsQ.error} onRetry={() => runsQ.refetch()} />
      ) : runs.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Clock3 className="size-6" />}
            title="No split runs yet"
            description="When salary is confirmed and your active rules run — or when you tap Run Now — each execution and its breakdown will be listed here."
            action={
              <ButtonLink to="/app/split-rules" variant="secondary">
                Go to split rules
              </ButtonLink>
            }
          />
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {runs.map((run) => (
              <li key={run.id || run.reference}>
                <Link
                  to={run.id ? `/app/split-runs/${run.id}` : '/app/split-runs'}
                  className="card group block p-5 transition hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-pop focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={runStatusTone(run.status)} icon>
                          {runStatusLabel(run.status)}
                        </Badge>
                        <Badge tone="neutral">{run.triggerLabel}</Badge>
                        {run.skipped.length > 0 && <Badge tone="warning">{run.skipped.length} skipped</Badge>}
                      </div>
                      <p className="mt-2 text-lg font-semibold tabular-nums tracking-[-0.01em] text-ink-900">
                        {formatMoney(run.totalAllocated)} allocated
                      </p>
                      <p className="mt-0.5 text-[13px] text-ink-500">
                        {formatDate(run.createdAt, 'long')} · {formatTimeAgo(run.createdAt)} · Ref {run.reference}
                      </p>
                    </div>
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-400 transition group-hover:bg-ink-100 group-hover:text-ink-700">
                      <ChevronRight className="size-5" aria-hidden="true" />
                    </span>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-xs text-ink-500">Salary used</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-ink-900">{run.salaryAmount !== null ? formatMoney(run.salaryAmount) : '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-500">To wallets</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-ink-900">{formatMoney(run.toWallets)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-500">To beneficiaries</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-ink-900">{formatMoney(run.toBeneficiaries)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-500">Remaining</dt>
                      <dd className={cn('mt-0.5 font-semibold tabular-nums', run.status === 'failed' ? 'text-danger-600' : 'text-ink-900')}>
                        {run.remaining !== null ? formatMoney(run.remaining) : '—'}
                      </dd>
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ul>
          {runsQ.data && (
            <Pagination page={runsQ.data.pagination.page} pages={runsQ.data.pagination.pages} total={runsQ.data.pagination.total} limit={runsQ.data.pagination.limit} onPage={setPage} />
          )}
        </>
      )}
    </div>
  );
}

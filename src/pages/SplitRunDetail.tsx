// SplitRunDetail page.
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowRightLeft, ReceiptText, Split, TriangleAlert, Wallet as WalletIcon } from 'lucide-react';
import { api } from '../lib/api';
import { formatDateTime, formatMoney } from '../lib/format';
import { normalizeRun, runStatusLabel, runStatusTone, type NormalizedRunItem } from '../lib/splitRuns';
import type { SplitRun } from '../lib/types';
import { Badge } from '../components/ui/Badge';
import { ErrorState, PageLoader } from '../components/ui/States';
import { statusLabel } from '../components/common';

function itemTone(status: string) {
  if (status === 'success' || status === 'completed') return 'success' as const;
  if (['pending', 'processing', 'retrying'].includes(status)) return 'pending' as const;
  if (status === 'failed' || status === 'reversed') return 'danger' as const;
  if (status === 'skipped' || status === 'insufficient_funds') return 'warning' as const;
  return 'neutral' as const;
}

/** Split run detail page. */
export default function SplitRunDetail() {
  const { id = '' } = useParams();
  const runQ = useQuery({
    queryKey: ['split-runs', id],
    queryFn: () => api<SplitRun>(`/split-runs/${id}`),
    enabled: !!id,
  });

  if (runQ.isLoading) return <PageLoader label="Loading split run…" />;
  if (runQ.isError || !runQ.data) {
    return (
      <div>
        <Link to="/app/split-runs" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 hover:text-ink-900">
          ← Back to split history
        </Link>
        <ErrorState error={runQ.error} onRetry={() => runQ.refetch()} title="We could not load this split run" />
      </div>
    );
  }

  const run = normalizeRun(runQ.data);
  const items: NormalizedRunItem[] = run.items;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/app/split-runs" className="mb-3 inline-flex items-center gap-1.5 rounded-lg text-[13px] font-medium text-ink-500 transition hover:text-ink-900">
          ← Back to split history
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold leading-8 tracking-[-0.02em] text-ink-900 sm:text-[28px]">Split run</h1>
              <Badge tone={runStatusTone(run.status)} icon>
                {runStatusLabel(run.status)}
              </Badge>
              <Badge tone="neutral">{run.triggerLabel}</Badge>
            </div>
            <p className="mt-1.5 text-sm text-ink-500">
              {formatDateTime(run.createdAt)} · Reference <span className="font-medium text-ink-700">{run.reference}</span>
            </p>
          </div>
          <div className="rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-right">
            <p className="text-xs text-ink-500">Total allocated</p>
            <p className="text-lg font-semibold tabular-nums text-ink-900">{formatMoney(run.totalAllocated)}</p>
          </div>
        </div>
      </div>

      {run.status === 'partially_completed' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>Some allocations succeeded while others were skipped or failed. Skipped rules were not partly paid. Remaining salary stays in your salary account.</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-500">Salary used</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Split className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums tracking-[-0.01em] text-ink-900">{run.salaryAmount !== null ? formatMoney(run.salaryAmount) : '—'}</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-500">To wallets</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <WalletIcon className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums tracking-[-0.01em] text-ink-900">{formatMoney(run.toWallets)}</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-500">To beneficiaries</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums tracking-[-0.01em] text-ink-900">{formatMoney(run.toBeneficiaries)}</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-500">Remaining salary</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-warn-50 text-warn-600">
              <ArrowRightLeft className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums tracking-[-0.01em] text-ink-900">{run.remaining !== null ? formatMoney(run.remaining) : '—'}</p>
        </div>
      </div>

      {/* Allocation breakdown */}
      <section className="card overflow-hidden">
        <div className="px-5 pb-3 pt-5 sm:px-6">
          <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">Rule breakdown</h2>
          <p className="mt-0.5 text-[13px] text-ink-500">Each rule in priority order with the requested and actual amount.</p>
        </div>
        {items.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-ink-500 sm:px-6">No allocation details were returned for this run.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead className="border-y border-ink-100 bg-ink-50/60">
                <tr>
                  <th className="table-th">Priority</th>
                  <th className="table-th">Rule &amp; destination</th>
                  <th className="table-th">Requested</th>
                  <th className="table-th">Allocated</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="table-td font-semibold text-ink-900">{item.priority ? `#${item.priority}` : '—'}</td>
                    <td className="table-td">
                      <p className="font-medium text-ink-900">{item.name}</p>
                      <p className="mt-0.5 text-xs capitalize text-ink-500">
                        {item.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary'}
                        {item.displayValue ? ` · ${item.displayValue}` : ''}
                      </p>
                    </td>
                    <td className="table-td tabular-nums">{formatMoney(item.requestedAmount)}</td>
                    <td className="table-td font-semibold tabular-nums text-ink-900">{formatMoney(item.allocatedAmount)}</td>
                    <td className="table-td">
                      <Badge tone={itemTone(item.status)} dot>
                        {item.status === 'retrying' ? 'Retrying' : statusLabel(item.status)}
                      </Badge>
                      {item.reason && <p className="mt-1 text-xs text-ink-500">{item.reason}</p>}
                    </td>
                    <td className="table-td">
                      {item.transactionId ? (
                        <Link to={`/app/transactions/${item.transactionId}`} className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline">
                          View receipt <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      ) : (
                        <span className="text-ink-400">{item.reference || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Skipped */}
      {run.skipped.length > 0 && (
        <section className="card overflow-hidden">
          <div className="flex items-center gap-2 px-5 pb-3 pt-5 sm:px-6">
            <TriangleAlert className="size-4 text-warn-600" aria-hidden="true" />
            <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">Skipped rules ({run.skipped.length})</h2>
          </div>
          <ul className="divide-y divide-ink-100 border-t border-ink-100">
            {run.skipped.map((item) => (
              <li key={item.id} className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <p className="text-sm font-medium text-ink-900">{item.name}</p>
                  <p className="mt-0.5 text-xs leading-5 text-warn-700">
                    {item.reason || `Skipped — insufficient funds. Requested ${formatMoney(item.requestedAmount)}.`}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-700">{formatMoney(item.requestedAmount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link to="/app/transactions" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-600 hover:underline">
        <ReceiptText className="size-4" aria-hidden="true" /> View all transactions &amp; receipts
      </Link>
    </div>
  );
}

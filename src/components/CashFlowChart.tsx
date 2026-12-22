// Salary allocation and split cash-flow bar chart.
import { useMemo } from 'react';
import { BarChart3, TrendingDown, TrendingUp } from 'lucide-react';
import type { CashFlow } from '../lib/types';
import { formatMoney } from '../lib/format';
import { cn } from '../lib/cn';
import { Skeleton } from './ui/States';

// Format a YYYY-MM period as a short month label.
function shortMonth(period: string): string {
  const [year, month] = period.split('-').map(Number);
  if (!year || !month) return period;
  const date = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' }).format(date);
}

/** Bar chart of salary in vs allocations over periods. */
export function CashFlowChart({ data, loading, className, bare = false }: { data?: CashFlow; loading?: boolean; className?: string; bare?: boolean }) {
  const max = useMemo(() => {
    if (!data) return 0;
    return data.buckets.reduce((m, b) => Math.max(m, b.inflow, b.toWallets + b.toBeneficiaries, b.movedBack), 0);
  }, [data]);

  if (loading) {
    return (
      <div className={cn('card p-5 sm:p-6', className)}>
        <Skeleton className="h-5 w-56" />
        <Skeleton className="mt-2 h-4 w-40" />
        <div className="mt-6 flex h-44 items-end gap-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-full w-full" />
          ))}
        </div>
      </div>
    );
  }

  const empty = !data || data.buckets.every((b) => b.inflow === 0 && b.toWallets === 0 && b.toBeneficiaries === 0 && b.movedBack === 0);
  const mom = data?.monthOverMonth;
  const buckets = data?.buckets ?? [];

  return (
    <section className={cn(bare ? '' : 'card p-5 sm:p-6', className)} aria-label="Salary allocation and split cash flow">
      {!bare && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">
              Salary allocation &amp; split cash flow
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-500">Salary received compared with money sent to wallets and beneficiaries.</p>
          </div>
          {mom && mom.changePercent !== null && (
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
                mom.changePercent >= 0 ? 'bg-success-50 text-success-700' : 'bg-warn-50 text-warn-700',
              )}
            >
              {mom.changePercent >= 0 ? <TrendingUp className="size-3.5" aria-hidden="true" /> : <TrendingDown className="size-3.5" aria-hidden="true" />}
              {mom.changePercent >= 0 ? '+' : ''}
              {mom.changePercent}% vs last month
            </span>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-600">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-brand-200" aria-hidden="true" /> Salary in
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-brand-500" aria-hidden="true" /> To wallets
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-violet-500" aria-hidden="true" /> To beneficiaries
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-warn-500" aria-hidden="true" /> Moved back
        </span>
      </div>

      {empty ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-ink-200 bg-ink-50/50 px-6 py-10 text-center">
          <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-white text-ink-400 shadow-sm">
            <BarChart3 className="size-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-semibold text-ink-800">No salary activity yet</p>
          <p className="mt-1 max-w-sm text-[13px] leading-5 text-ink-500">
            Your chart will fill in once salary lands in your PaySplit account and your split rules run.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 overflow-x-auto pb-1">
            <div className="relative min-w-[520px]">
              {/* grid lines */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-44" aria-hidden="true">
                {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                  <div key={t} className="absolute inset-x-0 flex items-center gap-2" style={{ bottom: `${t * 100}%` }}>
                    <span className="w-12 shrink-0 text-right text-[10px] tabular-nums text-ink-400">
                      {t === 0 ? '₦0' : formatMoney(max * t, data?.totals ? 'NGN' : 'NGN', { compact: true, decimals: false })}
                    </span>
                    <span className="h-px flex-1 bg-ink-100" />
                  </div>
                ))}
              </div>
              <div className="relative ml-14 flex h-44 items-end gap-2 border-b border-ink-200">
                {buckets.map((bucket) => {
                  const allocated = bucket.toWallets + bucket.toBeneficiaries;
                  const inflowH = max > 0 ? (bucket.inflow / max) * 100 : 0;
                  const walletH = max > 0 ? (bucket.toWallets / max) * 100 : 0;
                  const benefH = max > 0 ? (bucket.toBeneficiaries / max) * 100 : 0;
                  const movedH = max > 0 ? (bucket.movedBack / max) * 100 : 0;
                  return (
                    <div key={bucket.period} className="group flex h-full flex-1 flex-col justify-end">
                      <div className="flex h-full items-end justify-center gap-1">
                        <div
                          className="w-[38%] max-w-[18px] rounded-t-md bg-brand-200 transition group-hover:bg-brand-300"
                          style={{ height: `${Math.max(bucket.inflow > 0 ? 2 : 0, inflowH)}%` }}
                          title={`${shortMonth(bucket.period)} salary in: ${formatMoney(bucket.inflow)}`}
                        />
                        <div className="flex w-[38%] max-w-[18px] flex-col justify-end gap-0.5" title={`${shortMonth(bucket.period)} to wallets: ${formatMoney(bucket.toWallets)}, to beneficiaries: ${formatMoney(bucket.toBeneficiaries)}, moved back: ${formatMoney(bucket.movedBack)}`}>
                          {movedH > 0 && <div className="w-full rounded-t-sm bg-warn-500" style={{ height: `${Math.max(1.5, movedH)}%` }} />}
                          {benefH > 0 && <div className="w-full bg-violet-500" style={{ height: `${Math.max(1.5, benefH)}%` }} />}
                          {walletH > 0 && <div className="w-full rounded-t-sm bg-brand-500" style={{ height: `${Math.max(1.5, walletH)}%` }} />}
                          {allocated === 0 && <div className="h-0" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="ml-14 flex gap-2 pt-2">
                {buckets.map((bucket) => (
                  <span key={bucket.period} className="flex-1 text-center text-[11px] font-medium text-ink-500">
                    {shortMonth(bucket.period)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Accessible summary */}
          <table className="sr-only">
            <caption>Cash flow by period</caption>
            <thead>
              <tr>
                <th>Period</th>
                <th>Salary in</th>
                <th>To wallets</th>
                <th>To beneficiaries</th>
                <th>Moved back</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((b) => (
                <tr key={b.period}>
                  <td>{b.period}</td>
                  <td>{formatMoney(b.inflow)}</td>
                  <td>{formatMoney(b.toWallets)}</td>
                  <td>{formatMoney(b.toBeneficiaries)}</td>
                  <td>{formatMoney(b.movedBack)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {data && (
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4 sm:grid-cols-4">
              <div>
                <dt className="text-xs text-ink-500">Salary in</dt>
                <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink-900">{formatMoney(data.totals.inflow)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">To wallets</dt>
                <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink-900">{formatMoney(data.totals.toWallets)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">To beneficiaries</dt>
                <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink-900">{formatMoney(data.totals.toBeneficiaries)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Moved back to salary</dt>
                <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink-900">{formatMoney(data.totals.movedBack)}</dd>
              </div>
            </dl>
          )}
        </>
      )}
    </section>
  );
}

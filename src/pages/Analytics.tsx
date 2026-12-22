// Analytics page.
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Download } from 'lucide-react';
import { api } from '../lib/api';
import { formatMoney } from '../lib/format';
import type { CashFlow, DashboardSummary, Paged, SplitRun, Wallet } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { CashFlowChart } from '../components/CashFlowChart';
import { ErrorState, Skeleton } from '../components/ui/States';

/** Analytics and cash-flow insights page. */
export default function Analytics() {
  const summaryQ = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => api<DashboardSummary>('/dashboard/summary'),
  });
  const cashQ = useQuery({
    queryKey: ['dashboard', 'cash-flow'],
    queryFn: () => api<CashFlow>('/dashboard/cash-flow'),
  });
  const walletsQ = useQuery({
    queryKey: ['wallets'],
    queryFn: () => api<Wallet[]>('/wallets'),
  });
  const runsQ = useQuery({
    queryKey: ['split-runs', 'analytics'],
    queryFn: () => api<Paged<SplitRun>>('/split-runs', { query: { page: 1, limit: 50 } }),
  });

  const loading = summaryQ.isLoading || cashQ.isLoading;
  const error = summaryQ.error || cashQ.error;

  if (loading) {
    return (
      <div>
        <PageHeader title="Analytics" />
        <div className="grid gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="mt-5 h-96 w-full rounded-3xl" />
      </div>
    );
  }
  if (error || !summaryQ.data || !cashQ.data) {
    return (
      <div>
        <PageHeader title="Analytics" />
        <ErrorState
          error={error}
          onRetry={() => {
            summaryQ.refetch();
            cashQ.refetch();
            walletsQ.refetch();
            runsQ.refetch();
          }}
        />
      </div>
    );
  }

  const summary = summaryQ.data;
  const cash = cashQ.data;
  const wallets = walletsQ.data ?? [];
  const runs = runsQ.data?.data ?? [];
  const currency = summary.income?.currency || summary.salaryAccount.currency || 'NGN';
  const money = (value: number) => formatMoney(value, currency, { decimals: false });

  const inflow = cash.totals.inflow || 0;
  const distributed = (cash.totals.toWallets || 0) + (cash.totals.toBeneficiaries || 0);
  const settledRuns = runs.filter((r) => ['completed', 'success', 'partial', 'partially_completed'].includes(r.status)).length;
  const skippedRuns = runs.filter((r) => r.status === 'skipped' || r.status === 'failed').length;
  const successRate = runs.length > 0 ? Math.round((settledRuns / runs.length) * 100) : 100;
  const payoutRatio = inflow > 0 ? Math.round((distributed / inflow) * 100) : 0;
  const targeted = wallets.filter((w) => !!w.targetAmount);
  const metTargets = targeted.filter((w) => (w.progressPercent ?? 0) >= 100).length;
  const attainment = targeted.length > 0 ? Math.round((metTargets / targeted.length) * 100) : 0;
  const change = cash.monthOverMonth?.changePercent;
  const baseline = summary.partition.baselineSalary ?? summary.income?.monthlyAmount ?? null;
  const remaining = summary.partition.remaining;
  const remainingPercent = summary.partition.remainingPercent;

  const cards = [
    {
      label: 'Total Confirmed Inflow',
      value: money(inflow),
      left: `${cash.buckets.filter((b) => b.inflow > 0).length} incoming payment${cash.buckets.filter((b) => b.inflow > 0).length === 1 ? '' : 's'}`,
      right: '100% Settled',
      href: '/app/transactions',
    },
    {
      label: 'Total Funds Distributed',
      value: money(distributed),
      left: 'Automated across all rules',
      right: `${payoutRatio}% ratio`,
      href: '/app/split-rules',
    },
    {
      label: 'Rule Execution Success',
      value: `${successRate}%`,
      left: `${skippedRuns} held · ${skippedRuns} condition skip${skippedRuns === 1 ? '' : 's'}`,
      right: `${settledRuns} Settled`,
      href: '/app/split-runs',
    },
    {
      label: 'Monthly Target Attainment',
      value: `${attainment}%`,
      left: `${targeted.length} wallet target${targeted.length === 1 ? '' : 's'} configured`,
      right: `${metTargets} of ${targeted.length} Met`,
      href: '/app/wallets',
    },
  ];

  return (
    <div>
      <PageHeader
        title="Analytics"
        actions={
          <Link
            to="/app/transactions"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-ink-200 bg-white px-4 text-sm font-medium text-ink-800 transition hover:bg-ink-50"
          >
            <Download className="size-4" aria-hidden="true" /> Export
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} to={card.href} className="tint-card group p-5 transition hover:border-brand-300">
            <span className="flex items-center justify-between text-[15px] text-ink-900">
              {card.label}
              <ChevronRight className="size-4 text-ink-500 transition group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
            <p className="mt-8 text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink-900">{card.value}</p>
            <p className="mt-3 flex items-center justify-between gap-2 text-xs text-ink-500">
              <span>{card.left}</span>
              <span className="font-medium text-success-600">{card.right}</span>
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <section className="panel p-5 sm:p-6 xl:col-span-2" aria-labelledby="analytics-flow-title">
          <h2 id="analytics-flow-title" className="text-sm text-ink-500">Salary Allocation &amp; Split Cash Flow</h2>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <p className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink-900">{money(baseline || inflow)}</p>
            {change !== null && change !== undefined && (
              <span className="text-xs text-success-700">
                <span className="font-medium">{change >= 0 ? '+' : ''}{change}%</span> <span className="text-ink-500">from last month</span>
              </span>
            )}
          </div>
          <CashFlowChart data={cash} loading={false} bare className="mt-4" />
        </section>

        <section className="panel flex flex-col p-5 sm:p-6" aria-labelledby="analytics-partition-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="analytics-partition-title" className="text-[15px] font-semibold text-ink-900">Salary Partition</h2>
            <Link to="/app/split-rules" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-500 hover:underline">
              Edit rule <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center py-6">
            {baseline ? (
              <div className="relative size-[220px]">
                <PartitionRing
                  toWallets={summary.partition.toWallets}
                  toBeneficiaries={summary.partition.toBeneficiaries}
                  baseline={baseline}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center px-9 text-center">
                  <span className="text-[11px] leading-4 text-ink-500">Spend Account Remainder</span>
                  <span className="mt-1 text-xl font-semibold tabular-nums text-ink-900">{money(remaining)}</span>
                  <span className="mt-0.5 text-[11px] text-ink-500">{remainingPercent}% Left for Living</span>
                </div>
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-ink-500">Set your salary income to see your partition.</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-ink-100 pt-4">
            <Link to="/app/wallets" className="group flex items-center gap-2.5">
              <span className="h-9 w-1 rounded-full bg-brand-500" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold tabular-nums text-ink-900">{money(summary.partition.toWallets)}</span>
                <span className="block text-[11px] text-ink-500">Savings Vaults</span>
              </span>
              <ChevronRight className="size-4 text-ink-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
            <Link to="/app/beneficiaries" className="group flex items-center gap-2.5">
              <span className="h-9 w-1 rounded-full bg-ink-900" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold tabular-nums text-ink-900">{money(summary.partition.toBeneficiaries)}</span>
                <span className="block text-[11px] text-ink-500">Transfers &amp; Bills</span>
              </span>
              <ChevronRight className="size-4 text-ink-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function PartitionRing({ toWallets, toBeneficiaries, baseline }: { toWallets: number; toBeneficiaries: number; baseline: number }) {
  const size = 220;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const walletPct = baseline > 0 ? Math.min(100, (toWallets / baseline) * 100) : 0;
  const beneficiaryPct = baseline > 0 ? Math.min(100 - walletPct, (toBeneficiaries / baseline) * 100) : 0;
  const gap = 2.5;
  const segments = [
    { pct: walletPct, color: '#33A7F5', offset: 0 },
    { pct: beneficiaryPct, color: '#171918', offset: walletPct },
    { pct: Math.max(0, 100 - walletPct - beneficiaryPct), color: '#E9E9E9', offset: walletPct + beneficiaryPct },
  ];
  const dash = (pct: number) => Math.max(0, (pct / 100) * circumference - gap);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="size-full" role="img" aria-label="Salary partition breakdown">
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        {segments.map((s, i) =>
          s.pct > 0 ? (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${dash(s.pct)} ${circumference}`}
              strokeDashoffset={-(s.offset / 100) * circumference}
            />
          ) : null,
        )}
      </g>
      <circle cx={size / 2} cy={size / 2} r={radius - stroke} fill="none" stroke="#F1F1F1" strokeWidth={1} strokeDasharray="3 5" />
    </svg>
  );
}

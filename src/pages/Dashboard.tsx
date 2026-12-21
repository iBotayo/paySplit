import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Download,
  Landmark,
  Plus,
  ShieldAlert,
  Wallet as WalletIcon,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { formatDate, formatMoney, kycStatusLabel, titleCase } from '../lib/format';
import type { CashFlow, DashboardSummary, Paged, Transaction, Wallet } from '../lib/types';
import { AmountText, StatusBadge, TransactionTypeIcon } from '../components/common';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { CashFlowChart } from '../components/CashFlowChart';
import { RunNowModal } from '../components/RunNowModal';
import { SetupChecklistModal } from '../components/SetupChecklistModal';

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Africa/Lagos' }).format(new Date()),
  );
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function todayLabel() {
  const formatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Africa/Lagos',
  }).format(new Date());
  // Figma style: "Saturday, December 25th, 2025"
  return formatted.replace(/(\d+),/, (_m, day: string) => {
    const n = Number(day);
    const suffix = n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th';
    return `${day}${suffix},`;
  });
}

const WALLET_TONES = [
  'from-[#E7F8EC] to-[#F4FCF6] border-[#CDEFD8] text-[#12A150]',
  'from-[#FFF0EB] to-[#FFF9F6] border-[#FDE0D4] text-[#F5582A]',
  'from-[#F3EAFF] to-[#FAF6FF] border-[#E4D4FB] text-[#8B3DF5]',
  'from-[#EAF6FF] to-[#F6FBFF] border-[#CFE8FB] text-[#33A7F5]',
];

export default function Dashboard() {
  const { user, onboarding, refresh, kycApproved } = useAuth();
  const [runOpen, setRunOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [autoSetupChecked, setAutoSetupChecked] = useState(false);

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
  const txQ = useQuery({
    queryKey: ['transactions', 'recent'],
    queryFn: () => api<Paged<Transaction>>('/transactions', { query: { limit: 5, page: 1 } }),
  });

  const summary = summaryQ.data;
  const onboardingData = summary?.onboarding ?? onboarding;
  const kycOk = kycApproved || user?.kycStatus === 'approved';
  const setupComplete = onboardingData?.setupChecklist?.completed ?? false;

  useEffect(() => {
    if (summary?.onboarding && !onboardingData?.setupChecklist?.completed) {
      void refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!summary || setupComplete || !kycOk || autoSetupChecked) return;
    setAutoSetupChecked(true);
    try {
      if (!sessionStorage.getItem('paysplit.setupAutoOpened')) {
        sessionStorage.setItem('paysplit.setupAutoOpened', '1');
        setSetupOpen(true);
      }
    } catch {
      /* storage unavailable */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary !== undefined, setupComplete, kycOk]);

  const wallets = useMemo(() => walletsQ.data ?? [], [walletsQ.data]);
  const transactions = txQ.data?.data ?? [];

  if (summaryQ.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-[220px] w-full rounded-3xl" />
        <div className="grid gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-80 w-full rounded-3xl lg:col-span-2" />
          <Skeleton className="h-80 w-full rounded-3xl" />
        </div>
      </div>
    );
  }
  if (summaryQ.isError || !summary) {
    return (
      <div>
        <h1 className="mb-6 text-[26px] font-semibold tracking-[-0.01em] text-ink-900">Dashboard</h1>
        <ErrorState
          error={summaryQ.error}
          onRetry={() => {
            summaryQ.refetch();
            cashQ.refetch();
            walletsQ.refetch();
            txQ.refetch();
          }}
        />
      </div>
    );
  }

  const account = summary.salaryAccount;
  const income = summary.income;
  const firstName = summary.firstName || user?.firstName || 'there';
  const active = account.status === 'active';
  const nextDate = income?.nextPayday || summary.nextSplitRun?.date || null;
  const fundAvailable = summary.nextSplitRun?.fundStatus === 'available';
  const buckets = cashQ.data?.buckets ?? [];
  const currentBucket = buckets[buckets.length - 1];
  const baseline = summary.partition.baselineSalary ?? income?.monthlyAmount ?? null;
  const inflow = currentBucket?.inflow ?? 0;
  const revenue = inflow || baseline || 0;
  const change = cashQ.data?.monthOverMonth?.changePercent;
  const remaining = summary.partition.remaining;
  const remainingPercent = summary.partition.remainingPercent;
  const currency = income?.currency || account.currency || 'NGN';

  const money = (value: number) => formatMoney(value, currency, { decimals: false });

  return (
    <div className="space-y-6">
      {/* Hero band */}
      <section
        className="relative overflow-hidden rounded-[28px] bg-[#0B1520] px-6 py-8 text-white sm:px-10 sm:py-10"
        aria-labelledby="dashboard-greeting"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_140%_at_85%_10%,rgba(51,167,245,0.55)_0%,rgba(10,27,45,0.65)_45%,rgba(8,17,28,0.95)_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full border-[46px] border-white/[0.06]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-24 top-1/2 h-[260px] w-[260px] -translate-y-1/2 rounded-full border-[28px] border-brand-500/20"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 id="dashboard-greeting" className="text-[28px] font-medium leading-tight tracking-[-0.01em] sm:text-[34px]">
              {greeting()}, {firstName}
            </h1>
            <p className="mt-2 text-sm text-white/70">{todayLabel()}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/app/transactions"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 text-sm font-medium text-white transition hover:bg-white/15"
            >
              Export <Download className="size-4" aria-hidden="true" />
            </Link>
            <ButtonLink to="/app/wallets/new" size="md" leftIcon={<Plus className="size-4" />}>
              Create Wallet
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Setup + KYC prompts */}
      {!kycOk && (
        <div className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warn-50 text-warn-600">
              <ShieldAlert className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[15px] font-semibold text-ink-900">
                {user?.kycStatus === 'rejected' || user?.kycStatus === 'action_required'
                  ? 'Your identity verification needs attention'
                  : 'Complete your identity verification'}
              </p>
              <p className="mt-0.5 text-[13px] leading-5 text-ink-500">
                {user?.kycStatus === 'pending_review' || user?.kycStatus === 'pending'
                  ? 'Your verification is pending review. Money movement stays locked until then.'
                  : `Status: ${kycStatusLabel(user?.kycStatus)}. Verify your identity to unlock transfers, rules and your salary account.`}
              </p>
            </div>
          </div>
          <ButtonLink to="/app/kyc" size="sm">Complete KYC</ButtonLink>
        </div>
      )}

      {!setupComplete && (
        <div className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-semibold text-ink-900">Configure your Salary Partitions</h2>
              <Badge tone="info">{onboardingData?.progress?.percent ?? 0}% complete</Badge>
            </div>
            <p className="mt-1 text-[13px] leading-5 text-ink-500">
              Complete 5 quick steps to activate automated payroll distribution.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
              {[
                { done: onboardingData?.setupChecklist?.salaryDateSet, label: 'Income' },
                { done: onboardingData?.setupChecklist?.hasWallet, label: 'Wallets' },
                { done: onboardingData?.setupChecklist?.hasBeneficiary, label: 'Recipients' },
                { done: onboardingData?.setupChecklist?.hasSplitRule, label: 'Rules' },
              ].map((item) => (
                <span key={item.label} className={cn('inline-flex items-center gap-1.5 font-medium', item.done ? 'text-success-700' : 'text-ink-500')}>
                  <span className={cn('flex size-4 items-center justify-center rounded-full', item.done ? 'bg-success-100 text-success-700' : 'border border-ink-300 bg-white')}>
                    {item.done && <CheckCircle2 className="size-3" aria-hidden="true" />}
                  </span>
                  {item.label}
                </span>
              ))}
            </div>
          </div>
          <Button onClick={() => setSetupOpen(true)} rightIcon={<ArrowRight className="size-4" />} className="shrink-0">
            Continue setup
          </Button>
        </div>
      )}

      {/* Revenue + next split row */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <section className="panel p-5 xl:col-span-2" aria-labelledby="revenue-title">
          <h2 id="revenue-title" className="text-sm text-ink-500">Total Revenue</h2>
          <p className="mt-2 text-[30px] font-semibold leading-none tracking-[-0.02em] text-ink-900">{money(revenue)}</p>
          <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-500">
            {income ? (
              <>
                Direct deposit via {income.employerName}
                <Link to="/app/settings?tab=salary" className="font-medium text-brand-500 hover:underline">
                  Configure
                </Link>
              </>
            ) : (
              <>
                No salary income yet.
                <Link to="/app/settings?tab=salary" className="font-medium text-brand-500 hover:underline">
                  Configure
                </Link>
              </>
            )}
          </p>
          {change !== null && change !== undefined && (
            <p className="mt-1 text-xs text-success-700">{change >= 0 ? '+' : ''}{change}% from last month</p>
          )}
        </section>

        <Link to="/app/split-rules" className="tint-card group flex flex-col justify-between p-5 transition hover:border-brand-300">
          <span className="flex items-center justify-between text-sm text-ink-700">
            Allocated to Rules <ChevronRight className="size-4 text-ink-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink-900">{money(summary.splitAllocation.amount)}</p>
            <p className="mt-2 text-xs text-ink-500">
              {summary.splitAllocation.activeRules} active rule{summary.splitAllocation.activeRules === 1 ? '' : 's'}
              {baseline ? ` · ${summary.splitAllocation.percentOfSalary}% of salary` : ''}
            </p>
          </div>
        </Link>

        <section className="tint-card flex flex-col justify-between p-5" aria-labelledby="next-split-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="next-split-title" className="text-sm text-ink-700">Next Split Run</h2>
            <button
              type="button"
              onClick={() => setRunOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-brand-600 hover:underline"
            >
              <Zap className="size-3.5" aria-hidden="true" /> Run now
            </button>
          </div>
          <div>
            <p className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink-900">
              {nextDate ? formatDate(nextDate, 'short') : 'Not set'}
            </p>
            <p className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-ink-500">Fund Status</span>
              <span className={fundAvailable ? 'font-medium text-success-600' : 'font-medium text-danger-500'}>
                {fundAvailable ? 'Available' : 'Unavailable'}
              </span>
            </p>
          </div>
        </section>
      </div>

      {/* Cash flow + Salary partition */}
      <div className="grid gap-5 xl:grid-cols-3">
        <section className="panel p-5 sm:p-6 xl:col-span-2" aria-labelledby="cashflow-title">
          <h2 id="cashflow-title" className="text-sm text-ink-500">Salary Allocation &amp; Split Cash Flow</h2>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <p className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink-900">{money(revenue)}</p>
            {change !== null && change !== undefined && (
              <span className="text-xs text-success-700">
                <span className="font-medium">{change >= 0 ? '+' : ''}{change}%</span> <span className="text-ink-500">from last month</span>
              </span>
            )}
          </div>
          <CashFlowChart data={cashQ.data} loading={cashQ.isLoading} bare className="mt-4" />
        </section>

        <section className="panel flex flex-col p-5 sm:p-6" aria-labelledby="partition-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="partition-title" className="text-[15px] font-semibold text-ink-900">Salary Partition</h2>
            <Link to="/app/split-rules" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-500 hover:underline">
              Edit rule <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center py-5">
            {baseline ? (
              <PartitionDonut
                toWallets={summary.partition.toWallets}
                toBeneficiaries={summary.partition.toBeneficiaries}
                remaining={remaining}
                remainingPercent={remainingPercent}
                baseline={baseline}
                label={money(remaining)}
              />
            ) : (
              <EmptyState
                className="py-4"
                icon={<WalletIcon className="size-5" />}
                title="No salary set"
                description="Add your monthly salary to see your partition."
                action={
                  <ButtonLink to="/app/settings?tab=salary" size="sm" variant="secondary">
                    Set salary income
                  </ButtonLink>
                }
              />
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

      {/* Recent activity + wallets */}
      <div className="grid gap-5 xl:grid-cols-3">
        <section className="panel overflow-hidden xl:col-span-2" aria-labelledby="recent-activity-title">
          <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
            <h2 id="recent-activity-title" className="text-[15px] font-semibold text-ink-900">Recent Activity &amp; Splits</h2>
            <Link to="/app/transactions" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-500 hover:underline">
              View all <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {txQ.isLoading ? (
            <div className="space-y-2 px-5 pb-5 sm:px-6">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : txQ.isError ? (
            <div className="px-5 pb-5 sm:px-6">
              <ErrorState error={txQ.error} onRetry={() => txQ.refetch()} compact />
            </div>
          ) : transactions.length === 0 ? (
            <EmptyState
              className="py-8"
              icon={<Landmark className="size-5" />}
              title="No activity yet"
              description="Salary credits and split transfers will appear here."
              action={
                <ButtonLink to="/app/split-rules/new" size="sm" leftIcon={<Plus className="size-4" />}>
                  Add split rule
                </ButtonLink>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead className="border-y border-ink-100">
                  <tr className="bg-ink-50/50">
                    <th className="table-th">Reference</th>
                    <th className="table-th">Destination</th>
                    <th className="table-th">Category</th>
                    <th className="table-th">Date</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Amount</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="transition hover:bg-ink-50/50">
                      <td className="px-5 py-3.5 text-[13px] font-medium tabular-nums text-ink-800">
                        <Link to={`/app/transactions/${tx.id}`} className="block">
                          {tx.reference}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-2 text-[13px] text-ink-800">
                          <TransactionTypeIcon type={tx.type} direction={tx.direction} className="size-4" />
                          <span className="max-w-[170px] truncate">{tx.recipient?.name || tx.destination?.name || tx.title || '—'}</span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex rounded-lg border border-ink-200 bg-white px-2.5 py-1 text-xs text-ink-700">
                          {tx.category?.name || (tx.type === 'salary_credit' ? 'Salary' : 'Transfer')}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-[13px] text-ink-600">{formatDate(tx.createdAt, 'short')}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={tx.status} icon={false} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <AmountText transaction={tx} className="text-[13px] font-medium" />
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <Link to={`/app/transactions/${tx.id}`} aria-label={`Open transaction ${tx.reference}`} className="inline-flex text-ink-400 hover:text-ink-900">
                          <ChevronRight className="size-4" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel p-5 sm:p-6" aria-labelledby="wallets-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="wallets-title" className="text-[15px] font-semibold text-ink-900">My Wallets</h2>
            <Link to="/app/wallets" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-500 hover:underline">
              View all <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {walletsQ.isLoading ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-[74px] w-full rounded-2xl" />
              ))}
            </div>
          ) : walletsQ.isError ? (
            <ErrorState error={walletsQ.error} onRetry={() => walletsQ.refetch()} compact />
          ) : wallets.length === 0 ? (
            <EmptyState
              className="py-8"
              icon={<WalletIcon className="size-5" />}
              title="No wallets yet"
              description="Create a savings wallet to start splitting your salary."
              action={
                <ButtonLink to="/app/wallets/new" size="sm" leftIcon={<Plus className="size-4" />}>
                  Create Wallet
                </ButtonLink>
              }
            />
          ) : (
            <ul className="mt-4 space-y-3">
              {wallets.slice(0, 4).map((wallet, index) => {
                const tone = WALLET_TONES[index % WALLET_TONES.length];
                return (
                  <li key={wallet.id}>
                    <Link
                      to={`/app/wallets/${wallet.id}`}
                      className={cn(
                        'group flex items-center gap-3 rounded-2xl border bg-gradient-to-r p-3.5 transition hover:-translate-y-0.5 hover:shadow-card',
                        tone,
                      )}
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/80 text-current shadow-sm">
                        <WalletIcon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink-900">{wallet.name}</span>
                        <span className="block truncate text-xs text-ink-500">{wallet.category?.name}</span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-900">{money(wallet.balance)}</span>
                      <ChevronRight className="size-4 shrink-0 text-ink-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  to="/app/wallets/new"
                  className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-ink-200 py-3 text-[13px] font-medium text-ink-600 transition hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700"
                >
                  <Plus className="size-4" aria-hidden="true" /> Create new wallet
                </Link>
              </li>
            </ul>
          )}

          {account.actionRequired && active && (
            <Link
              to="/app/kyc"
              className="mt-4 flex items-start gap-2 rounded-xl border border-warn-500/25 bg-warn-50 px-3 py-2.5 text-xs leading-5 text-warn-700"
            >
              <ArrowUpRight className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              Salary account action needed: {titleCase(account.actionRequired)}. Resolve it now.
            </Link>
          )}
        </section>
      </div>

      <RunNowModal open={runOpen} onClose={() => setRunOpen(false)} />
      <SetupChecklistModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </div>
  );
}

function PartitionDonut({
  toWallets,
  toBeneficiaries,
  remainingPercent,
  baseline,
  label,
}: {
  toWallets: number;
  toBeneficiaries: number;
  remaining: number;
  remainingPercent: number;
  baseline: number;
  label: string;
}) {
  const size = 200;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const walletPct = baseline > 0 ? Math.min(100, (toWallets / baseline) * 100) : 0;
  const beneficiaryPct = baseline > 0 ? Math.min(100 - walletPct, (toBeneficiaries / baseline) * 100) : 0;
  const gap = 2.5;
  const seg = (pct: number) => Math.max(0, (pct / 100) * circumference - gap);
  const segments = [
    { pct: walletPct, color: '#33A7F5', offset: 0 },
    { pct: beneficiaryPct, color: '#171918', offset: walletPct },
    { pct: Math.max(0, 100 - walletPct - beneficiaryPct), color: '#E9E9E9', offset: walletPct + beneficiaryPct },
  ];

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Salary partition: ${Math.round(walletPct)}% to savings vaults, ${Math.round(beneficiaryPct)}% to transfers and bills, ${remainingPercent}% left for living`}>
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
                strokeDasharray={`${seg(s.pct)} ${circumference}`}
                strokeDashoffset={-(s.offset / 100) * circumference}
              />
            ) : null,
          )}
        </g>
        <circle cx={size / 2} cy={size / 2} r={radius - stroke} fill="none" stroke="#F1F1F1" strokeWidth={1} strokeDasharray="3 5" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        <span className="text-[11px] leading-4 text-ink-500">Spend Account Remainder</span>
        <span className="mt-1 text-lg font-semibold tabular-nums text-ink-900">{label}</span>
        <span className="mt-0.5 text-[11px] text-ink-500">{remainingPercent}% Left for Living</span>
      </div>
    </div>
  );
}

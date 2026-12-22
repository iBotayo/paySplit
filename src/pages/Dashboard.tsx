// Dashboard page.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Bell,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Upload,
  HeartPulse,
  Landmark,
  Plane,
  Plus,
  Search,
  Wallet as WalletIcon,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { formatDate, formatMoney, titleCase } from '../lib/format';
import type { CashFlow, DashboardSummary, Paged, Transaction, Wallet } from '../lib/types';
import { AmountText, StatusBadge, TransactionTypeIcon } from '../components/common';
import { Button, ButtonLink } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { Modal } from '../components/ui/Modal';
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
  return formatted.replace(/(\d+),/, (_m, day: string) => {
    const n = Number(day);
    const suffix = n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th';
    return `${day}${suffix},`;
  });
}

const WALLET_ICONS = [Plane, HeartPulse, Briefcase, WalletIcon];

/** Main dashboard page. */
export default function Dashboard() {
  const { user, onboarding, refresh, kycApproved } = useAuth();
  const [runOpen, setRunOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [autoSetupChecked, setAutoSetupChecked] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [autoOnboardingChecked, setAutoOnboardingChecked] = useState(false);
  const [notifIndex, setNotifIndex] = useState(0);
  const [activityFilter, setActivityFilter] = useState<'all' | 'vaults' | 'transfer'>('all');
  const [activitySearch, setActivitySearch] = useState('');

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
    queryFn: () => api<Paged<Transaction>>('/transactions', { query: { limit: 7, page: 1 } }),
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

  useEffect(() => {
    if (!summary || kycOk || autoOnboardingChecked) return;
    setAutoOnboardingChecked(true);
    try {
      if (!sessionStorage.getItem('paysplit.onboardingAutoOpened')) {
        sessionStorage.setItem('paysplit.onboardingAutoOpened', '1');
        setOnboardingOpen(true);
      }
    } catch {
      setOnboardingOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary !== undefined, kycOk]);

  const wallets = useMemo(() => walletsQ.data ?? [], [walletsQ.data]);
  const transactions = txQ.data?.data ?? [];

  const totalVaults = useMemo(() => wallets.reduce((s, w) => s + (w.balance ?? 0), 0), [wallets]);

  const notifications = useMemo(() => {
    if (transactions.length === 0) {
      return [{ title: 'All caught up', body: 'Salary credits and split transfers will appear here.' }];
    }
    return transactions.slice(0, 3).map((tx) => ({
      title: 'Notification',
      body: `Split ${formatMoney(tx.amount, tx.currency || 'NGN', { decimals: false })} to ${tx.recipient?.name || tx.destination?.name || tx.title || 'wallet account'}`,
    }));
  }, [transactions]);

  useEffect(() => {
    if (notifications.length <= 1) return;
    const id = window.setInterval(() => setNotifIndex((i) => (i + 1) % notifications.length), 4500);
    return () => window.clearInterval(id);
  }, [notifications.length]);

  const filteredActivity = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (activityFilter === 'vaults' && tx.type !== 'wallet_credit' && tx.type !== 'wallet_debit') return false;
      if (activityFilter === 'transfer' && tx.type !== 'beneficiary_transfer' && tx.type !== 'transfer') return false;
      if (q && !(tx.reference || '').toLowerCase().includes(q) && !(tx.recipient?.name || tx.destination?.name || tx.title || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [transactions, activityFilter, activitySearch]);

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

  const notif = notifications[notifIndex % notifications.length];
  const emailVerified = onboardingData?.emailVerified ?? !!user?.isEmailVerified;
  const onboardingChecklist = onboardingData?.setupChecklist;
  const onboardingSteps = [
    !!onboardingChecklist?.salaryDateSet,
    !!onboardingChecklist?.hasWallet,
    !!onboardingChecklist?.hasBeneficiary,
    !!onboardingChecklist?.hasSplitRule,
  ];
  const percent =
    onboardingData?.progress?.percent ?? Math.round((onboardingSteps.filter(Boolean).length / onboardingSteps.length) * 100);

  return (
    <div className="space-y-6">
      {/* Hero band */}
      <section
        className="relative left-1/2 -mt-7 w-screen -translate-x-1/2 overflow-hidden bg-[#07121C] text-white"
        aria-labelledby="dashboard-greeting"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_150%_at_68%_-10%,#15507D_0%,rgba(13,44,70,0.65)_38%,rgba(7,18,28,0)_72%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(6,14,22,0.55)_0%,rgba(6,14,22,0)_30%,rgba(4,8,12,0.6)_100%)]"
        />
        <div className="relative mx-auto flex min-h-[300px] w-full max-w-[1440px] flex-col justify-end px-6 pb-5 pt-10 sm:min-h-[348px] sm:px-10 sm:pb-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto_1fr] lg:items-end">
            <div className="min-w-0 lg:pb-1">
              <h1 id="dashboard-greeting" className="text-[32px] font-normal leading-[1.15] tracking-[-0.02em] text-white sm:text-[40px]">
                {greeting()}, {firstName}!
              </h1>
              <p className="mt-1.5 text-[13px] font-semibold text-white">{todayLabel()}</p>
            </div>

            {/* Notification carousel over stacked cards */}
            <div className="relative mx-auto w-full max-w-[340px] lg:-mb-8 lg:w-[340px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-8 hidden h-[230px] translate-x-9 rounded-[20px] border border-white/10 bg-[#0B1F30]/45 lg:block"
              >
                <span className="absolute right-5 top-5 inline-flex items-center gap-0.5 text-[13px] font-medium text-[#4DA9F7]/35">
                  View <ChevronRight className="size-3.5" aria-hidden="true" />
                </span>
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-4 hidden h-[242px] translate-x-4 rounded-[20px] border border-white/10 bg-[#0B1D2D]/70 lg:block"
              >
                <span className="absolute right-5 top-5 inline-flex items-center gap-0.5 text-[13px] font-medium text-[#4DA9F7]/60">
                  View <ChevronRight className="size-3.5" aria-hidden="true" />
                </span>
              </div>
              <div className="relative flex min-h-[230px] flex-col rounded-[20px] border border-white/10 bg-gradient-to-b from-[#0F2436]/95 to-[#0A1B29]/95 p-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md lg:min-h-[250px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[13px] font-medium text-white">
                    <Bell className="size-4" aria-hidden="true" /> Notification
                  </span>
                  <Link to="/app/transactions" className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[#4DA9F7] hover:underline">
                    View <ChevronRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <p className="mt-6 text-[17px] font-medium leading-[1.45] text-white">{notif.body}</p>
                <div className="mt-auto flex items-center justify-center gap-2 pt-6">
                  {notifications.map((_, i) => (
                    <span
                      key={i}
                      className={cn(
                        'rounded-full transition-all',
                        i === notifIndex % notifications.length ? 'h-1.5 w-7 bg-[#33A7F5]' : 'size-1.5 bg-white/25',
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 lg:pb-1">
              <Link
                to="/app/transactions"
                className="inline-flex h-[46px] items-center gap-2 rounded-[12px] border border-white/25 bg-white/[0.04] px-4 text-[13px] font-semibold text-white transition hover:bg-white/10"
              >
                Export <Upload className="size-4" aria-hidden="true" />
              </Link>
              <Link
                to="/app/wallets/new"
                className="inline-flex h-[46px] items-center gap-2 rounded-[12px] bg-[#33A7F5] px-5 text-[13px] font-semibold text-white transition hover:bg-[#2b96dd]"
              >
                <Plus className="size-4" aria-hidden="true" /> Create Wallet
              </Link>
            </div>
          </div>
        </div>
      </section>

      {!kycOk && (
        <section className="rounded-2xl border border-warn-500/25 bg-warn-50 p-5" aria-labelledby="kyc-prompt-title">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-warn-600 shadow-sm">
                <ShieldAlert className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="kyc-prompt-title" className="text-sm font-semibold text-warn-700">Your identity verification needs attention</h2>
                <p className="mt-0.5 text-[13px] leading-5 text-warn-700/85">
                  Status: Action required. Verify your identity to unlock transfers, rules and your salary account.
                </p>
              </div>
            </div>
            <Link
              to="/app/kyc"
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-500 text-[13px] font-semibold text-white transition hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 lg:h-9 lg:w-auto lg:px-4"
            >
              Complete KYC
            </Link>
          </div>
        </section>
      )}

      {/* Four metric cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <section className="panel p-5" aria-labelledby="revenue-title">
          <h2 id="revenue-title" className="text-sm text-ink-500">Total Revenue</h2>
          <p className="mt-2 text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink-900">{money(revenue)}</p>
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

        <Link to="/app/split-rules" className="panel group flex flex-col justify-between p-5 transition hover:border-brand-300">
          <span className="flex items-center justify-between text-sm text-ink-500">
            Split Allocation <ChevronRight className="size-4 text-ink-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink-900">{money(summary.splitAllocation.amount)}</p>
            <p className="mt-2 text-xs text-ink-500">
              Allocation Rate
              <span className="ml-2 font-medium text-success-600">↑ {summary.splitAllocation.percentOfSalary}% of Salary</span>
            </p>
          </div>
        </Link>

        <Link to="/app/wallets" className="panel group flex flex-col justify-between p-5 transition hover:border-brand-300">
          <span className="flex items-center justify-between text-sm text-ink-500">
            Total in Vaults <ChevronRight className="size-4 text-ink-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink-900">{money(totalVaults)}</p>
            <p className="mt-2 text-xs text-ink-500">
              Active Vaults
              <span className="ml-2 font-medium text-ink-700">{wallets.length} Target Pockets</span>
            </p>
          </div>
        </Link>

        <section className="panel flex flex-col justify-between p-5" aria-labelledby="next-split-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="next-split-title" className="text-sm text-ink-500">Next Split Run</h2>
            <ChevronRight className="size-4 text-ink-400" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink-900">
              {nextDate ? formatDate(nextDate, 'short') : 'Not set'}
            </p>
            <p className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-ink-500">Fund Status</span>
              <span className={fundAvailable ? 'font-medium text-success-600' : 'font-medium text-danger-500'}>
                {fundAvailable ? 'Available' : 'Unavailable'}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setRunOpen(true)}
              className="mt-2 inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-brand-600 hover:underline"
            >
              <Zap className="size-3.5" aria-hidden="true" /> Run now
            </button>
          </div>
        </section>
      </div>

      {/* Dashboard content panel (Figma: large rounded white container) */}
      <div className="rounded-[32px] border border-ink-200 bg-white p-5 sm:p-6">
        <div className="space-y-5">
          {/* Cash flow + Salary partition */}
          <div className="grid gap-5 xl:grid-cols-3">
        <section className="panel p-5 sm:p-6 xl:col-span-2" aria-labelledby="cashflow-title">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 id="cashflow-title" className="text-sm font-semibold text-ink-900">Salary Allocation &amp; Split Cash Flow</h2>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                <p className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink-900">{money(revenue)}</p>
                {change !== null && change !== undefined && (
                  <span className="text-xs text-success-700">
                    <span className="font-medium">{change >= 0 ? '+' : ''}{change}%</span> <span className="text-ink-500">from last month</span>
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden text-xs text-ink-500 sm:inline">Dec 01 - Dec 09</span>
              <button type="button" className="inline-flex items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-xs font-medium text-ink-700">
                ⌄
              </button>
            </div>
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
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <h2 id="recent-activity-title" className="text-[15px] font-semibold text-ink-900">Recent Activity &amp; Splits</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                <input
                  type="search"
                  value={activitySearch}
                  onChange={(e) => setActivitySearch(e.target.value)}
                  placeholder="Search"
                  className="h-8 w-40 rounded-lg border border-ink-200 bg-white pl-8 pr-2 text-xs text-ink-800 placeholder:text-ink-400 focus:border-brand-400 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1">
                {(['all', 'vaults', 'transfer'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setActivityFilter(f)}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-medium transition',
                      activityFilter === f ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-600 hover:bg-ink-200',
                    )}
                  >
                    {f === 'all' ? 'All' : f === 'vaults' ? 'Vaults' : 'Transfer'}
                  </button>
                ))}
              </div>
              <Link to="/app/transactions" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-500 hover:underline">
                View all <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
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
          ) : filteredActivity.length === 0 ? (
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
                    <th className="w-10 px-5 py-3" />
                    <th className="table-th">Destination / Rule</th>
                    <th className="table-th">Category</th>
                    <th className="table-th">Date</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Amount</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {filteredActivity.map((tx) => (
                    <tr key={tx.id} className="transition hover:bg-ink-50/50">
                      <td className="px-5 py-3.5">
                        <input type="checkbox" className="size-4 rounded border-ink-300 text-brand-500 focus:ring-brand-400" aria-label={`Select ${tx.reference}`} />
                      </td>
                      <td className="px-5 py-3.5">
                        <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-2 text-[13px] text-ink-800">
                          <TransactionTypeIcon type={tx.type} direction={tx.direction} className="size-4" />
                          <span className="max-w-[170px] truncate">{tx.recipient?.name || tx.destination?.name || tx.title || '—'}</span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex rounded-lg border border-ink-200 bg-white px-2.5 py-1 text-xs text-ink-700">
                          {tx.category?.name || (tx.type === 'salary_credit' ? 'Payroll Salary' : 'Savings')}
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
          {!txQ.isLoading && !txQ.isError && filteredActivity.length > 0 && (
            <div className="flex items-center justify-between border-t border-ink-100 px-5 py-3 text-xs text-ink-500 sm:px-6">
              <span>Showing {filteredActivity.length} of {transactions.length} activity entries</span>
              <Link to="/app/transactions" className="font-medium text-brand-500 hover:underline">
                View Full Ledger &gt;
              </Link>
            </div>
          )}
        </section>

        <section className="panel p-5 sm:p-6" aria-labelledby="wallets-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="wallets-title" className="text-[15px] font-semibold text-ink-900">Wallets</h2>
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
                const Icon = WALLET_ICONS[index % WALLET_ICONS.length];
                const selected = index === 1;
                const light = !selected && index >= 2;
                return (
                  <li key={wallet.id}>
                    <Link
                      to={`/app/wallets/${wallet.id}`}
                      className={cn(
                        'group flex items-center gap-3 rounded-2xl border p-3.5 transition hover:-translate-y-0.5',
                        selected
                          ? 'border-brand-500/40 bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-pop'
                          : light
                            ? 'border-ink-200 bg-white text-ink-900 hover:bg-ink-50'
                            : 'border-white/10 bg-[#171918] text-white hover:bg-[#1f2120]',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-11 shrink-0 items-center justify-center rounded-xl shadow-sm',
                          selected ? 'bg-white/20 text-white' : light ? 'bg-ink-100 text-ink-700' : 'bg-white/10 text-white',
                        )}
                      >
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{wallet.name}</span>
                        <span className={cn('block truncate text-xs', selected ? 'text-white/80' : light ? 'text-ink-500' : 'text-white/60')}>
                          {wallet.category?.name}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">{money(wallet.balance)}</span>
                      <ChevronRight className={cn('size-4 shrink-0 transition group-hover:translate-x-0.5', selected ? 'text-white/60' : light ? 'text-ink-400' : 'text-white/60')} aria-hidden="true" />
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

        </div>
      </div>

      <RunNowModal open={runOpen} onClose={() => setRunOpen(false)} />
      <SetupChecklistModal open={setupOpen} onClose={() => setSetupOpen(false)} />

      <Modal
        open={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
        title="Complete your account setup"
        description="Verify your account, complete KYC, and activate your salary partition."
        size="sm"
        placement="top-end"
        icon={<OnboardingRing percent={percent} />}
      >
        <ul className="space-y-2.5">
          <li className="flex items-center justify-between gap-3 rounded-xl border border-ink-200 bg-white p-3">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-ink-900">Signup Account</p>
              <p className="text-xs text-ink-500">Email and PaySplit account</p>
            </div>
            {emailVerified ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-semibold text-success-700">
                Verified <CheckCircle2 className="size-3" aria-hidden="true" />
              </span>
            ) : (
              <span className="inline-flex shrink-0 rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-semibold text-ink-500">Pending</span>
            )}
          </li>
          <li className="flex items-center justify-between gap-3 rounded-xl border border-ink-200 bg-white p-3">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-ink-900">Complete KYC</p>
              <p className="text-xs text-ink-500">Verify using a government-issued ID</p>
            </div>
            {kycOk ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-semibold text-success-700">
                Verified <CheckCircle2 className="size-3" aria-hidden="true" />
              </span>
            ) : (
              <ButtonLink to="/app/kyc" size="sm" onClick={() => setOnboardingOpen(false)} className="h-8 shrink-0 rounded-lg px-3 text-xs">
                Set up KYC
              </ButtonLink>
            )}
          </li>
          <li className="flex items-center justify-between gap-3 rounded-xl border border-ink-200 bg-white p-3">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-ink-900">Setup Checklist</p>
              <p className="text-xs text-ink-500">Add salary source and set your first lock</p>
            </div>
            {setupComplete ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-semibold text-success-700">
                Verified <CheckCircle2 className="size-3" aria-hidden="true" />
              </span>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  setOnboardingOpen(false);
                  setSetupOpen(true);
                }}
                className="h-8 shrink-0 rounded-lg px-3 text-xs"
              >
                Set up
              </Button>
            )}
          </li>
        </ul>
      </Modal>
    </div>
  );
}

function OnboardingRing({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent || 0)));
  const size = 56;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative size-14 shrink-0" role="img" aria-label={`${clamped}% onboarding complete`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E9EEF2" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#33A7F5"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * circumference} ${circumference}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold tabular-nums text-ink-900">{clamped}%</span>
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

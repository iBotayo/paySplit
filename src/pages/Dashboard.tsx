import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  Landmark,
  PiggyBank,
  PlayCircle,
  Plus,
  ReceiptText,
  ShieldAlert,
  Split,
  Wallet as WalletIcon,
  Zap,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import {
  formatDate,
  formatMoney,
  kycStatusLabel,
  titleCase,
  transactionTypeLabel,
} from '../lib/format';
import { normalizeRun, runStatusLabel, runStatusTone } from '../lib/splitRuns';
import type { CashFlow, DashboardSummary, Paged, SplitRun, Transaction, Wallet } from '../lib/types';
import { AmountText, StatusBadge, TransactionTypeIcon, KycGate } from '../components/common';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { copyToClipboard } from '../components/ui/CopyButton';
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '../components/ui/States';
import { ProgressBar } from '../components/ui/Progress';
import { CashFlowChart } from '../components/CashFlowChart';
import { RunNowModal } from '../components/RunNowModal';
import { SetupChecklistModal } from '../components/SetupChecklistModal';
import { useToast } from '../components/ui/Toast';

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Africa/Lagos' }).format(new Date()),
  );
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function monthLabel(period?: string) {
  if (!period) return 'this month';
  const [y, m] = period.split('-').map(Number);
  if (!y || !m) return 'this month';
  return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
}

export default function Dashboard() {
  const { user, onboarding, refresh, kycApproved } = useAuth();
  const toast = useToast();
  const [runOpen, setRunOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);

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
  const runsQ = useQuery({
    queryKey: ['split-runs', 'recent'],
    queryFn: () => api<Paged<SplitRun>>('/split-runs', { query: { limit: 3, page: 1 } }),
  });

  const summary = summaryQ.data;
  const onboardingData = summary?.onboarding ?? onboarding;
  const kycOk = kycApproved || user?.kycStatus === 'approved';
  const setupComplete = onboardingData?.setupChecklist?.completed ?? false;

  // Refresh auth/me when the dashboard summary arrives so the shell reflects KYC / setup changes.
  useEffect(() => {
    if (summary?.onboarding && !onboardingData?.setupChecklist?.completed) {
      void refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Open the setup checklist once per session while setup is incomplete.
  useEffect(() => {
    if (!summary || setupComplete || !kycOk) return;
    try {
      if (!sessionStorage.getItem('paysplit.setupAutoOpened')) {
        sessionStorage.setItem('paysplit.setupAutoOpened', '1');
        setSetupOpen(true);
      }
    } catch {
      /* storage unavailable */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary !== undefined, setupComplete]);

  const wallets = useMemo(
    () => walletsQ.data ?? [],
    [walletsQ.data],
  );
  const transactions = txQ.data?.data ?? [];
  const runs = (runsQ.data?.data ?? []).map(normalizeRun);

  if (summaryQ.isLoading) {
    return <DashboardSkeleton />;
  }
  if (summaryQ.isError || !summary) {
    return (
      <div>
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-900 sm:text-[28px]">Dashboard</h1>
        </div>
        <ErrorState
          error={summaryQ.error}
          onRetry={() => {
            summaryQ.refetch();
            cashQ.refetch();
            walletsQ.refetch();
            txQ.refetch();
            runsQ.refetch();
          }}
        />
      </div>
    );
  }

  const account = summary.salaryAccount;
  const income = summary.income;
  const firstName = summary.firstName || user?.firstName || 'there';
  const active = account.status === 'active';
  const primaryAccount = account.accounts?.[0];
  const accountNumber = account.accountNumber || primaryAccount?.accountNumber || null;
  const bankName = account.bankName || primaryAccount?.bankName || null;
  const nextDate = income?.nextPayday || summary.nextSplitRun?.date || null;
  const fundAvailable = summary.nextSplitRun?.fundStatus === 'available';

  const buckets = cashQ.data?.buckets ?? [];
  const currentBucket = buckets[buckets.length - 1];
  const baseline = summary.partition.baselineSalary ?? income?.monthlyAmount ?? null;
  const pct = (amount: number) => (baseline && baseline > 0 ? Math.round((amount / baseline) * 100) : 0);

  async function shareAccount() {
    const text = `PaySplit Salary Account\nAccount name: ${account.accountName}\nBank: ${bankName ?? 'Pending'}\nAccount number: ${accountNumber ?? 'Pending'}`;
    const ok = await copyToClipboard(text);
    toast[ok ? 'success' : 'error'](ok ? 'Account details copied' : 'Could not copy', ok ? 'Share it with your employer or payroll team.' : 'Select the details and copy them manually.');
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-600">{greeting()}, {firstName} 👋</p>
          <h1 className="mt-1 text-2xl font-semibold leading-8 tracking-[-0.02em] text-ink-900 sm:text-[28px]">
            Here's your salary at a glance
          </h1>
          <p className="mt-1 text-sm text-ink-500">Balances, your next split and recent activity — all in one place.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink to="/app/split-rules/new" variant="secondary" leftIcon={<Plus className="size-4" />}>
            Add split rule
          </ButtonLink>
          <Button onClick={() => setRunOpen(true)} leftIcon={<Zap className="size-4" />}>
            Run Now
          </Button>
        </div>
      </div>

      {/* KYC banner */}
      {!kycOk && (
        <KycGate
          title={
            user?.kycStatus === 'rejected' || user?.kycStatus === 'action_required'
              ? 'Your identity verification needs attention'
              : 'Verify your identity to unlock money movement'
          }
          description={
            user?.kycStatus === 'pending_review' || user?.kycStatus === 'pending'
              ? 'Your verification is pending review. We will update you once the check is complete — money movement stays locked until then.'
              : user?.kycStatus === 'rejected' || user?.kycStatus === 'action_required'
                ? 'Some details could not be confirmed. Open verification to see what to do next and try again.'
                : `You can explore and set up wallets now. To add beneficiaries, create split rules and receive your salary account, complete identity verification (${kycStatusLabel(user?.kycStatus)}).`
          }
        />
      )}

      {/* Setup checklist prompt */}
      {!setupComplete && (
        <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-ink-900">Complete your account setup</h2>
              <Badge tone="info">{onboardingData?.progress?.percent ?? 0}% complete</Badge>
            </div>
            <p className="mt-1 text-[13px] leading-5 text-ink-500">
              Set your salary income, then create a wallet, a beneficiary and a split rule. It takes about 2 minutes.
            </p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
              {[
                { done: onboardingData?.setupChecklist?.salaryDateSet, label: 'Salary income' },
                { done: onboardingData?.setupChecklist?.hasWallet, label: 'Wallet' },
                { done: onboardingData?.setupChecklist?.hasBeneficiary, label: 'Beneficiary' },
                { done: onboardingData?.setupChecklist?.hasSplitRule, label: 'Split rule' },
              ].map((item) => (
                <span key={item.label} className={cn('inline-flex items-center gap-1.5 font-medium', item.done ? 'text-success-700' : 'text-ink-500')}>
                  <span className={cn('flex size-4 items-center justify-center rounded-full', item.done ? 'bg-success-100 text-success-700' : 'border border-ink-300 bg-white')}>
                    {item.done && <CheckCircle2 className="size-3" aria-hidden="true" />}
                  </span>
                  {item.label}
                </span>
              ))}
            </div>
            <ProgressBar value={onboardingData?.progress?.percent ?? 0} className="mt-3 max-w-md" label="Account setup progress" />
          </div>
          <Button onClick={() => setSetupOpen(true)} rightIcon={<ArrowRight className="size-4" />} className="shrink-0">
            Continue setup
          </Button>
        </div>
      )}

      {/* Top cards */}
      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Salary account */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 via-brand-500 to-brand-400 p-6 text-white shadow-[0_16px_40px_-16px_rgba(23,115,184,0.55)] sm:p-7" aria-labelledby="salary-account-title">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-white/10 blur-2xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-10 size-52 rounded-full bg-white/[0.07] blur-2xl" />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p id="salary-account-title" className="text-[13px] font-medium text-white/80">
                  Salary account balance
                </p>
                <p className="mt-1 text-[34px] font-semibold leading-tight tracking-[-0.03em] sm:text-[40px]">
                  {formatMoney(account.balance, account.currency || 'NGN')}
                </p>
              </div>
              <Badge
                tone={active ? 'success' : account.status === 'pending' ? 'pending' : account.status === 'failed' ? 'danger' : 'neutral'}
                dot
                className="border-0 !bg-white/15 !text-white !ring-white/20"
              >
                {account.status === 'not_issued' ? 'Not issued yet' : titleCase(account.status)}
              </Badge>
            </div>

            {active ? (
              <div className="mt-6">
                <p className="text-xs font-medium uppercase tracking-wide text-white/65">Your dedicated salary account</p>
                <div className="mt-2 flex flex-col gap-3 rounded-xl bg-white/10 p-4 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15" aria-hidden="true">
                      <Landmark className="size-5" />
                    </span>
                    <div>
                      <p className="text-[13px] text-white/75">
                        {bankName || 'Bank'} · {account.accountName}
                      </p>
                      <p className="mt-0.5 text-lg font-semibold tracking-[0.04em] tabular-nums">{accountNumber || '—'}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {accountNumber && (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyToClipboard(accountNumber);
                          toast[ok ? 'success' : 'error'](ok ? 'Account number copied' : 'Could not copy');
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-[13px] font-medium text-white transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/25"
                      >
                        <Copy className="size-3.5" aria-hidden="true" /> Copy number
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={shareAccount}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-[13px] font-semibold text-brand-700 transition hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
                    >
                      Share details
                    </button>
                  </div>
                </div>
                {account.accounts && account.accounts.length > 1 && (
                  <p className="mt-2 text-xs text-white/70">
                    You also have {account.accounts.length - 1} other collection account{account.accounts.length - 1 === 1 ? '' : 's'} — find all details in Settings.
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-6 rounded-xl bg-white/10 p-4 text-[13px] leading-5 text-white/85 backdrop-blur-sm">
                {account.status === 'pending'
                  ? 'Your dedicated salary account is being created with our banking partner. Account details will appear here as soon as it is ready.'
                  : account.status === 'failed'
                    ? 'We could not create your salary account. Please check your verification details and try again, or contact support.'
                    : account.status === 'closed'
                      ? 'This salary account is closed.'
                      : 'Your salary account is issued after identity verification is approved. Complete KYC to get your account number.'}
                {account.actionRequired === 'add_bvn_or_nin' && (
                  <Link to="/app/kyc" className="mt-3 inline-flex items-center gap-1 font-semibold text-white underline underline-offset-2">
                    Add your BVN or NIN <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/80">
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="size-3.5" aria-hidden="true" />
                Expected payday: {income ? `${income.paydayLabel} of each month` : 'Not set yet'}
              </span>
              {income && (
                <span className="inline-flex items-center gap-1.5">
                  <WalletIcon className="size-3.5" aria-hidden="true" /> {income.employerName}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Next split */}
        <section className="card flex flex-col p-6" aria-labelledby="next-split-title">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="next-split-title" className="text-base font-semibold tracking-[-0.01em] text-ink-900">
                Next expected salary &amp; split
              </h2>
              <p className="mt-0.5 text-[13px] text-ink-500">Based on the payday you set.</p>
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Split className="size-5" aria-hidden="true" />
            </span>
          </div>

          {income || nextDate ? (
            <>
              <div className="mt-5 flex items-end gap-2">
                <p className="text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink-900">
                  {nextDate ? formatDate(nextDate, 'long') : '—'}
                </p>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone="neutral" icon>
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
                  ? 'Eligible salary funds are available in your account now. Run Now to split them using your active rules.'
                  : 'We only split after your salary is confirmed and available. If salary has not arrived by this date, nothing runs.'}
              </p>
            </>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-ink-200 bg-ink-50/60 px-4 py-5 text-center">
              <p className="text-sm font-semibold text-ink-800">No salary date set yet</p>
              <p className="mx-auto mt-1 max-w-[240px] text-[13px] leading-5 text-ink-500">
                Tell us your payday so we can show your next expected salary and split date.
              </p>
              <ButtonLink to="/app/settings?tab=salary" size="sm" variant="secondary" className="mt-3">
                Set salary date
              </ButtonLink>
            </div>
          )}

          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4">
            <div>
              <dt className="text-xs text-ink-500">Active rules</dt>
              <dd className="mt-0.5 text-lg font-semibold text-ink-900">{summary.splitAllocation.activeRules}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">Allocated per salary</dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums text-ink-900">{formatMoney(summary.splitAllocation.amount)}</dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-1 flex-col justify-end gap-2 sm:flex-row">
            <Button onClick={() => setRunOpen(true)} className="w-full sm:w-auto" leftIcon={<PlayCircle className="size-4" />}>
              Run Now
            </Button>
            <ButtonLink to="/app/split-rules" variant="secondary" className="w-full sm:w-auto" rightIcon={<ArrowRight className="size-4" />}>
              Manage rules
            </ButtonLink>
          </div>
        </section>
      </div>

      {/* Account action required */}
      {account.actionRequired && active && (
        <InlineAlert
          tone="warning"
          title="Action needed on your salary account"
          action={
            <ButtonLink to="/app/kyc" size="sm" variant="secondary">
              Resolve
            </ButtonLink>
          }
        >
          {account.actionRequired === 'add_bvn_or_nin'
            ? 'Add your BVN or NIN so your salary account can stay active and receive salary.'
            : `Your salary account needs attention (${titleCase(account.actionRequired)}).`}
        </InlineAlert>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label={`Salary received${currentBucket ? ` · ${monthLabel(currentBucket.period)}` : ''}`}
          value={formatMoney(currentBucket?.inflow ?? 0, income?.currency || 'NGN')}
          sub={cashQ.isError ? 'Could not load salary totals' : income ? `Expected salary ${formatMoney(income.monthlyAmount)}` : 'Confirmed salary credits'}
          icon={<Landmark className="size-[18px]" />}
          tone="brand"
        />
        <StatCard
          label="Allocated by active rules"
          value={formatMoney(summary.splitAllocation.amount)}
          sub={`${summary.splitAllocation.activeRules} active rule${summary.splitAllocation.activeRules === 1 ? '' : 's'}${baseline ? ` · ${summary.splitAllocation.percentOfSalary}% of salary` : ''}`}
          icon={<Split className="size-[18px]" />}
          tone="violet"
        />
        <StatCard
          label="Total wallet balance"
          value={formatMoney(summary.wallets.total)}
          sub={`${summary.wallets.activeCount} wallet${summary.wallets.activeCount === 1 ? '' : 's'}${summary.wallets.withTargetCount ? ` · ${summary.wallets.withTargetCount} with target` : ''}`}
          icon={<PiggyBank className="size-[18px]" />}
          tone="success"
        />
        <StatCard
          label="Expected remainder after rules"
          value={formatMoney(summary.partition.remaining)}
          sub={baseline ? `${summary.partition.remainingPercent}% of your expected salary stays in your salary account` : 'Set your salary to see the remainder'}
          icon={<WalletIcon className="size-[18px]" />}
          tone="amber"
        />
      </div>

      {/* Allocation + wallets */}
      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="card p-5 sm:p-6" aria-labelledby="allocation-title">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="allocation-title" className="text-base font-semibold tracking-[-0.01em] text-ink-900">
                Salary allocation
              </h2>
              <p className="mt-0.5 text-[13px] text-ink-500">
                {baseline ? `How your expected ${formatMoney(baseline)} monthly salary is planned.` : 'Set your salary income to plan your split.'}
              </p>
            </div>
            <ButtonLink to="/app/split-rules" variant="ghost" size="sm" rightIcon={<ChevronRight className="size-4" />}>
              Rules
            </ButtonLink>
          </div>

          {baseline ? (
            <>
              <div className="mt-5 flex h-3.5 overflow-hidden rounded-full bg-ink-100" role="img" aria-label={`Allocation: ${formatMoney(summary.partition.toWallets)} to wallets, ${formatMoney(summary.partition.toBeneficiaries)} to beneficiaries, ${formatMoney(summary.partition.remaining)} remaining`}>
                {summary.partition.toWallets > 0 && (
                  <span className="h-full bg-brand-500" style={{ width: `${Math.min(100, (summary.partition.toWallets / baseline) * 100)}%` }} />
                )}
                {summary.partition.toBeneficiaries > 0 && (
                  <span className="h-full bg-violet-500" style={{ width: `${Math.min(100, (summary.partition.toBeneficiaries / baseline) * 100)}%` }} />
                )}
                <span className="h-full flex-1 bg-ink-200" />
              </div>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-ink-600">
                    <span className="size-2.5 rounded-full bg-brand-500" aria-hidden="true" /> To wallets
                  </span>
                  <span className="font-semibold tabular-nums text-ink-900">
                    {formatMoney(summary.partition.toWallets)} <span className="ml-1 text-xs font-normal text-ink-500">{pct(summary.partition.toWallets)}%</span>
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-ink-600">
                    <span className="size-2.5 rounded-full bg-violet-500" aria-hidden="true" /> To beneficiaries
                  </span>
                  <span className="font-semibold tabular-nums text-ink-900">
                    {formatMoney(summary.partition.toBeneficiaries)} <span className="ml-1 text-xs font-normal text-ink-500">{pct(summary.partition.toBeneficiaries)}%</span>
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-ink-600">
                    <span className="size-2.5 rounded-full bg-ink-300" aria-hidden="true" /> Left in salary account
                  </span>
                  <span className="font-semibold tabular-nums text-ink-900">
                    {formatMoney(summary.partition.remaining)} <span className="ml-1 text-xs font-normal text-ink-500">{summary.partition.remainingPercent}%</span>
                  </span>
                </li>
              </ul>
            </>
          ) : (
            <EmptyState
              className="py-6"
              icon={<Split className="size-5" />}
              title="No allocation yet"
              description="Add your monthly salary in Settings to see how your rules divide it."
              action={
                <ButtonLink to="/app/settings?tab=salary" size="sm" variant="secondary">
                  Set salary income
                </ButtonLink>
              }
            />
          )}
        </section>

        <section className="card p-5 sm:p-6" aria-labelledby="wallets-title">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="wallets-title" className="text-base font-semibold tracking-[-0.01em] text-ink-900">
                Wallets
              </h2>
              <p className="mt-0.5 text-[13px] text-ink-500">Money set aside for your goals.</p>
            </div>
            <ButtonLink to="/app/wallets" variant="ghost" size="sm" rightIcon={<ChevronRight className="size-4" />}>
              View all
            </ButtonLink>
          </div>

          {walletsQ.isLoading ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : walletsQ.isError ? (
            <ErrorState error={walletsQ.error} onRetry={() => walletsQ.refetch()} compact />
          ) : wallets.length === 0 ? (
            <EmptyState
              className="py-6"
              icon={<PiggyBank className="size-5" />}
              title="No wallets yet"
              description="Create a wallet for savings, rent, school fees or anything else you plan for."
              action={
                <ButtonLink to="/app/wallets/new" size="sm" leftIcon={<Plus className="size-4" />}>
                  Create wallet
                </ButtonLink>
              }
            />
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {wallets.slice(0, 3).map((wallet) => (
                <Link
                  key={wallet.id}
                  to={`/app/wallets/${wallet.id}`}
                  className="group rounded-xl border border-ink-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-card focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="flex size-9 items-center justify-center rounded-xl text-sm font-bold"
                      style={{ backgroundColor: `${wallet.accentHex}1A`, color: wallet.accentHex }}
                      aria-hidden="true"
                    >
                      {wallet.name.charAt(0).toUpperCase()}
                    </span>
                    <ArrowUpRight className="size-4 text-ink-300 transition group-hover:text-ink-500" aria-hidden="true" />
                  </div>
                  <p className="mt-3 truncate text-sm font-semibold text-ink-900">{wallet.name}</p>
                  <p className="truncate text-xs text-ink-500">{wallet.category?.name}</p>
                  <p className="mt-2 text-lg font-semibold tabular-nums tracking-[-0.01em] text-ink-900">{formatMoney(wallet.balance, wallet.currency)}</p>
                  {wallet.targetAmount ? (
                    <div className="mt-2">
                      <ProgressBar value={wallet.progressPercent} barClassName="h-1.5" className="h-1.5" label={`${wallet.name} target progress`} />
                      <p className="mt-1.5 text-[11px] text-ink-500">
                        {wallet.progressPercent}% of {formatMoney(wallet.targetAmount, wallet.currency, { decimals: false })}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-ink-400">No target set</p>
                  )}
                </Link>
              ))}
              {wallets.length < 3 && (
                <Link
                  to="/app/wallets/new"
                  className="flex min-h-[148px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-ink-300 bg-ink-50/40 p-4 text-center transition hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <span className="flex size-9 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm">
                    <Plus className="size-4" aria-hidden="true" />
                  </span>
                  <span className="text-[13px] font-medium text-ink-700">Create new wallet</span>
                </Link>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Cash flow + recent splits */}
      <div className="grid gap-5 lg:grid-cols-3">
        <CashFlowChart data={cashQ.data} loading={cashQ.isLoading} className="lg:col-span-2" />

        <section className="card p-5 sm:p-6" aria-labelledby="recent-splits-title">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="recent-splits-title" className="text-base font-semibold tracking-[-0.01em] text-ink-900">
                Recent split activity
              </h2>
              <p className="mt-0.5 text-[13px] text-ink-500">Automatic and manual runs.</p>
            </div>
            <ButtonLink to="/app/split-runs" variant="ghost" size="sm" rightIcon={<ChevronRight className="size-4" />}>
              All
            </ButtonLink>
          </div>

          {runsQ.isLoading ? (
            <div className="mt-4 space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : runsQ.isError ? (
            <ErrorState error={runsQ.error} onRetry={() => runsQ.refetch()} compact />
          ) : runs.length === 0 ? (
            <EmptyState
              className="py-6"
              icon={<Clock3 className="size-5" />}
              title="No splits yet"
              description="When salary lands or you tap Run Now, each run will show up here."
            />
          ) : (
            <ul className="mt-4 space-y-2.5">
              {runs.map((run) => (
                <li key={run.id}>
                  <Link
                    to={run.id ? `/app/split-runs/${run.id}` : '/app/split-runs'}
                    className="block rounded-xl border border-ink-200 p-3.5 transition hover:border-ink-300 hover:bg-ink-50/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink-900">{formatMoney(run.totalAllocated)}</p>
                      <Badge tone={runStatusTone(run.status)} dot>
                        {runStatusLabel(run.status)}
                      </Badge>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-ink-500">
                      <span>{run.triggerLabel}</span>
                      <span>{formatDate(run.createdAt, 'short')}</span>
                    </div>
                    {run.skipped.length > 0 && (
                      <p className="mt-1.5 text-[11px] text-warn-700">{run.skipped.length} rule{run.skipped.length === 1 ? '' : 's'} skipped</p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent transactions */}
      <section className="card overflow-hidden" aria-labelledby="recent-tx-title">
        <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-5 sm:px-6">
          <div>
            <h2 id="recent-tx-title" className="text-base font-semibold tracking-[-0.01em] text-ink-900">
              Recent transactions
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-500">Salary received, allocations, transfers and wallet movements.</p>
          </div>
          <ButtonLink to="/app/transactions" variant="ghost" size="sm" rightIcon={<ChevronRight className="size-4" />}>
            View all
          </ButtonLink>
        </div>

        {txQ.isLoading ? (
          <div className="space-y-2 px-5 pb-5 sm:px-6">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : txQ.isError ? (
          <div className="px-5 pb-5 sm:px-6">
            <ErrorState error={txQ.error} onRetry={() => txQ.refetch()} compact />
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={<ReceiptText className="size-5" />}
            title="No transactions yet"
            description="Once your salary lands in your PaySplit account, every movement will be listed here with a reference and receipt."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead className="border-y border-ink-100 bg-ink-50/60">
                <tr>
                  <th className="table-th">Transaction</th>
                  <th className="table-th hidden md:table-cell">Type</th>
                  <th className="table-th hidden sm:table-cell">Date</th>
                  <th className="table-th text-right">Amount</th>
                  <th className="table-th">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="group cursor-pointer transition hover:bg-ink-50/60" onClick={() => undefined}>
                    <td className="table-td">
                      <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-ink-50">
                          <TransactionTypeIcon type={tx.type} direction={tx.direction} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-ink-900 group-hover:text-brand-700">{tx.title || transactionTypeLabel(tx.type)}</span>
                          <span className="block truncate text-xs text-ink-500">{tx.reference}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="table-td hidden md:table-cell">{transactionTypeLabel(tx.type)}</td>
                    <td className="table-td hidden whitespace-nowrap sm:table-cell">{formatDate(tx.createdAt, 'short')}</td>
                    <td className="table-td text-right">
                      <Link to={`/app/transactions/${tx.id}`}>
                        <AmountText transaction={tx} />
                      </Link>
                    </td>
                    <td className="table-td">
                      <Link to={`/app/transactions/${tx.id}`}>
                        <StatusBadge status={tx.status} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <RunNowModal open={runOpen} onClose={() => setRunOpen(false)} />
      <SetupChecklistModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  tone: 'brand' | 'violet' | 'success' | 'amber';
}) {
  const tones = {
    brand: 'bg-brand-50 text-brand-600',
    violet: 'bg-violet-50 text-violet-600',
    success: 'bg-success-50 text-success-600',
    amber: 'bg-warn-50 text-warn-600',
  };
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium leading-5 text-ink-500">{label}</p>
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', tones[tone])}>{icon}</span>
      </div>
      <p className="mt-2 text-xl font-semibold tabular-nums tracking-[-0.02em] text-ink-900 sm:text-2xl">{value}</p>
      <p className="mt-1 text-xs leading-5 text-ink-500">{sub}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div>
        <Skeleton className="h-4 w-36" />
        <Skeleton className="mt-2 h-8 w-72 max-w-full" />
        <Skeleton className="mt-2 h-4 w-56" />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <Skeleton className="h-[280px] w-full rounded-2xl" />
        <Skeleton className="h-[280px] w-full rounded-2xl" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[120px] w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-[240px] w-full rounded-2xl" />
        <Skeleton className="h-[240px] w-full rounded-2xl" />
      </div>
    </div>
  );
}

export { errorMessage, ShieldAlert };

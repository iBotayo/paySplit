// Wallets page.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, PiggyBank, Plus, Search, Users, Wallet as WalletIcon } from 'lucide-react';
import { api } from '../lib/api';
import { cn } from '../lib/cn';
import { formatDate, formatDateTime, formatMoney } from '../lib/format';
import type { Paged, Transaction, Wallet } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { AmountText, StatusBadge, TransactionTypeIcon } from '../components/common';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';

const WALLET_TONES = [
  { card: 'from-[#E7F8EC] to-[#F4FDF7] border-[#CDEFD8]', icon: 'bg-[#12A150] text-white' },
  { card: 'from-[#FFF0EB] to-[#FFF8F5] border-[#FDE0D4]', icon: 'bg-[#F5582A] text-white' },
  { card: 'from-[#F3EAFF] to-[#FAF6FF] border-[#E4D4FB]', icon: 'bg-[#8B3DF5] text-white' },
  { card: 'from-[#EAF6FF] to-[#F6FBFF] border-[#CFE8FB]', icon: 'bg-[#33A7F5] text-white' },
  { card: 'from-[#FFF8E6] to-[#FFFDF7] border-[#F6E6B8]', icon: 'bg-[#D99A00] text-white' },
];

type ActivityFilter = 'all' | 'in' | 'out';

/** Wallets list page. */
export default function Wallets() {
  const walletsQ = useQuery({
    queryKey: ['wallets'],
    queryFn: () => api<Wallet[]>('/wallets'),
  });
  const activityQ = useQuery({
    queryKey: ['transactions', 'wallet-activity'],
    queryFn: () => api<Paged<Transaction>>('/transactions', { query: { page: 1, limit: 5 } }),
  });

  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [search, setSearch] = useState('');

  const wallets = walletsQ.data;
  const transactions = activityQ.data?.data ?? [];

  const filteredActivity = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (activityFilter === 'in' && tx.direction !== 'in') return false;
      if (activityFilter === 'out' && tx.direction !== 'out') return false;
      if (
        q &&
        !(tx.reference || '').toLowerCase().includes(q) &&
        !(tx.recipient?.name || tx.destination?.name || tx.title || '').toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [transactions, activityFilter, search]);

  return (
    <div>
      <PageHeader
        title="Destinations"
        breadcrumb={[{ label: 'Dashboard', to: '/app' }, { label: 'Destinations' }]}
      />

      <div className="panel p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-fit items-center gap-1 rounded-xl bg-ink-100 p-1" role="tablist" aria-label="Destination type">
            <span
              role="tab"
              aria-selected="true"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-4 text-sm font-medium text-ink-900 shadow-sm"
            >
              <WalletIcon className="size-4" aria-hidden="true" /> Wallets
            </span>
            <Link
              to="/app/beneficiaries"
              role="tab"
              aria-selected="false"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-sm font-medium text-ink-500 transition hover:text-ink-900"
            >
              <Users className="size-4" aria-hidden="true" /> Beneficiary
            </Link>
          </div>
          <ButtonLink to="/app/wallets/new" size="md" leftIcon={<Plus className="size-4" />}>
            Create Wallet
          </ButtonLink>
        </div>

        {walletsQ.isLoading ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-[196px] w-full rounded-2xl" />
            ))}
          </div>
        ) : walletsQ.isError ? (
          <div className="mt-5">
            <ErrorState error={walletsQ.error} onRetry={() => walletsQ.refetch()} compact />
          </div>
        ) : !wallets || wallets.length === 0 ? (
          <EmptyState
            className="py-10"
            icon={<PiggyBank className="size-6" />}
            title="No wallets yet"
            description="Create a wallet for savings, rent, school fees or any goal. Then add a split rule to fill it from your salary."
            action={
              <ButtonLink to="/app/wallets/new" leftIcon={<Plus className="size-4" />}>
                Create your first wallet
              </ButtonLink>
            }
          />
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {wallets.map((wallet, index) => {
              const tone = WALLET_TONES[index % WALLET_TONES.length];
              const progress = Math.max(0, Math.min(100, wallet.progressPercent || 0));
              return (
                <Link
                  key={wallet.id}
                  to={`/app/wallets/${wallet.id}`}
                  className={cn(
                    'group flex flex-col rounded-2xl border bg-gradient-to-br p-5 transition hover:-translate-y-0.5 hover:shadow-card focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20',
                    tone.card,
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl shadow-sm', tone.icon)}>
                        <WalletIcon className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold text-ink-900">{wallet.name}</p>
                        <p className="truncate text-xs text-ink-500">{wallet.category?.name}</p>
                      </div>
                    </div>
                    <p className="shrink-0 text-right text-[20px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink-900">
                      {formatMoney(wallet.balance, wallet.currency, { decimals: false })}
                    </p>
                  </div>

                  {wallet.targetAmount ? (
                    <div className="mt-5 flex-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-ink-600">Target: {formatMoney(wallet.targetAmount, wallet.currency, { decimals: false })}</span>
                        <span className="font-semibold text-ink-800">{progress}%</span>
                      </div>
                      <div
                        className="relative mt-3 h-2 rounded-full bg-white/80"
                        role="progressbar"
                        aria-valuenow={progress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${wallet.name} target progress`}
                      >
                        <span className="block h-full rounded-full bg-ink-900" style={{ width: `${progress}%` }} />
                        <span
                          className="absolute top-1/2 size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink-900 bg-white shadow-sm"
                          style={{ left: `${progress}%` }}
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="mt-5 flex-1 text-xs text-ink-500">No target set</p>
                  )}

                  <div className="mt-5 flex items-center justify-between border-t border-ink-900/10 pt-3 text-xs">
                    <span className="text-ink-500">Created: {formatDate(wallet.createdAt, 'short')}</span>
                    <span className="inline-flex items-center gap-1 font-medium text-ink-800 transition group-hover:gap-1.5">
                      View wallet <ChevronRight className="size-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* All Wallet Activity */}
      <section className="panel mt-5 overflow-hidden" aria-labelledby="wallet-activity-title">
        <div className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <h2 id="wallet-activity-title" className="text-[15px] font-semibold text-ink-900">
            All Wallet Activity
          </h2>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-[236px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                aria-label="Search wallet activity"
                className="h-10 w-full rounded-xl border border-ink-200 bg-white pl-10 pr-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              />
            </div>
            <div className="inline-flex w-fit items-center rounded-xl bg-ink-100 p-1" role="tablist" aria-label="Activity direction">
              {(
                [
                  { value: 'all', label: 'All' },
                  { value: 'in', label: 'Money In' },
                  { value: 'out', label: 'Money Out' },
                ] as Array<{ value: ActivityFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={activityFilter === tab.value}
                  onClick={() => setActivityFilter(tab.value)}
                  className={cn(
                    'inline-flex h-8 items-center rounded-lg px-3.5 text-[13px] font-medium transition',
                    activityFilter === tab.value ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {activityQ.isLoading ? (
          <div className="space-y-2 border-t border-ink-100 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : activityQ.isError ? (
          <div className="border-t border-ink-100 p-5">
            <ErrorState error={activityQ.error} onRetry={() => activityQ.refetch()} compact />
          </div>
        ) : filteredActivity.length === 0 ? (
          <div className="border-t border-ink-100">
            <EmptyState
              className="py-8"
              icon={<PiggyBank className="size-5" />}
              title={search || activityFilter !== 'all' ? 'No matching activity' : 'No wallet activity yet'}
              description={
                search || activityFilter !== 'all'
                  ? 'Try a different search or filter.'
                  : 'Salary allocations and wallet movements will appear here.'
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto border-t border-ink-100 md:block">
              <table className="w-full min-w-[820px] text-left">
                <thead className="bg-ink-50/40">
                  <tr>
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
                  {filteredActivity.map((tx) => {
                    const incoming = tx.direction === 'in';
                    return (
                      <tr key={tx.id} className="transition hover:bg-ink-50/50">
                        <td className="table-td whitespace-nowrap text-[13px] font-medium tabular-nums">
                          <Link to={`/app/transactions/${tx.id}`} className="block">
                            {tx.reference}
                          </Link>
                        </td>
                        <td className="table-td">
                          <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-2.5 text-[13px] text-ink-800">
                            <span
                              className={cn(
                                'flex size-6 shrink-0 items-center justify-center rounded-md',
                                incoming ? 'bg-success-100 text-success-700' : tx.type === 'wallet_allocation' ? 'bg-brand-100 text-brand-600' : 'bg-[#FDE8E4] text-danger-500',
                              )}
                            >
                              <TransactionTypeIcon type={tx.type} direction={tx.direction} className="size-3.5" />
                            </span>
                            <span className="max-w-[190px] truncate">
                              {tx.recipient?.name || tx.destination?.name || tx.title || '—'}
                            </span>
                          </Link>
                        </td>
                        <td className="table-td">
                          <span className="inline-flex rounded-lg border border-ink-200 bg-white px-2.5 py-1 text-xs text-ink-700">
                            {tx.category?.name || (tx.type === 'salary_credit' ? 'Salary' : incoming ? 'Credit' : 'Wallet')}
                          </span>
                        </td>
                        <td className="table-td whitespace-nowrap text-[13px] text-ink-600">{formatDateTime(tx.createdAt)}</td>
                        <td className="table-td">
                          <StatusBadge status={tx.status} icon={false} />
                        </td>
                        <td className="table-td text-right">
                          <AmountText
                            transaction={tx}
                            className={cn('text-[13px] font-medium', incoming ? 'text-success-600' : 'text-brand-600')}
                          />
                        </td>
                        <td className="px-3 py-4 text-right">
                          <Link
                            to={`/app/transactions/${tx.id}`}
                            aria-label={`Open transaction ${tx.reference}`}
                            className="inline-flex text-ink-400 transition hover:text-ink-900"
                          >
                            <ChevronRight className="size-4" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-ink-100 border-t border-ink-100 md:hidden">
              {filteredActivity.map((tx) => (
                <li key={tx.id}>
                  <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-3 px-4 py-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink-50">
                      <TransactionTypeIcon type={tx.type} direction={tx.direction} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900">{tx.title || tx.narration}</p>
                      <p className="mt-0.5 truncate text-xs text-ink-500">
                        {tx.reference} · {formatDate(tx.createdAt, 'short')}
                      </p>
                    </div>
                    <AmountText transaction={tx} className="shrink-0 text-sm" />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between border-t border-ink-100 px-4 py-3 text-xs text-ink-500 sm:px-5">
              <span>
                Showing {filteredActivity.length} of {activityQ.data?.pagination.total ?? transactions.length} activity entries
              </span>
              <Link to="/app/transactions" className="font-medium text-brand-600 hover:underline">
                View all &gt;
              </Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  History,
  PiggyBank,
  Plus,
  Search,
  Wallet as WalletIcon,
} from 'lucide-react';
import { api } from '../lib/api';
import { cn } from '../lib/cn';
import { formatDate, formatMoney } from '../lib/format';
import type { Paged, Transaction, Wallet } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { AmountText, StatusBadge, TransactionTypeIcon } from '../components/common';
import { ButtonLink } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { ProgressBar } from '../components/ui/Progress';
import { FilterPills, Tabs } from '../components/ui/Tabs';
import { Pagination } from '../components/ui/Foundation';

type View = 'wallets' | 'activity';
type ActivityDirection = 'all' | 'in' | 'out';

export default function Wallets() {
  const [view, setView] = useState<View>('wallets');
  const walletsQ = useQuery({
    queryKey: ['wallets'],
    queryFn: () => api<Wallet[]>('/wallets'),
  });

  return (
    <div>
      <PageHeader
        title="Wallets"
        description="Internal PaySplit wallets for your savings and goals. Salary is allocated into wallets when your split rules run."
        actions={
          <ButtonLink to="/app/wallets/new" leftIcon={<Plus className="size-4" />}>
            Create New Wallet
          </ButtonLink>
        }
      />

      <Tabs
        className="mb-5 max-w-xs"
        ariaLabel="Wallet views"
        value={view}
        onChange={setView}
        items={[
          { value: 'wallets', label: 'Wallets', count: walletsQ.data?.length },
          { value: 'activity', label: 'All wallet activity' },
        ]}
      />

      {view === 'wallets' ? <WalletsGrid walletsQ={walletsQ} /> : <WalletActivity />}
    </div>
  );
}

function WalletsGrid({ walletsQ }: { walletsQ: ReturnType<typeof useQuery<Wallet[]>> }) {
  const { data: wallets, isLoading, isError, error, refetch } = walletsQ;

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[196px] w-full rounded-2xl" />
        ))}
      </div>
    );
  }
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!wallets || wallets.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={<PiggyBank className="size-6" />}
          title="No wallets yet"
          description="Create a wallet for savings, rent, school fees or any goal. Then add a split rule to fill it automatically from your salary."
          action={
            <ButtonLink to="/app/wallets/new" leftIcon={<Plus className="size-4" />}>
              Create your first wallet
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const total = wallets.reduce((sum, w) => sum + (w.balance || 0), 0);
  const withTarget = wallets.filter((w) => !!w.targetAmount).length;

  return (
    <div className="space-y-5">
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <WalletIcon className="size-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[13px] text-ink-500">Total across {wallets.length} wallet{wallets.length === 1 ? '' : 's'}</p>
            <p className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink-900">{formatMoney(total, wallets[0]?.currency || 'NGN')}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="info">{wallets.length} wallet{wallets.length === 1 ? '' : 's'}</Badge>
          <Badge tone="neutral">{withTarget} with a target</Badge>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {wallets.map((wallet) => (
          <Link
            key={wallet.id}
            to={`/app/wallets/${wallet.id}`}
            className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-pop focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-base font-bold"
                  style={{ backgroundColor: `${wallet.accentHex}1A`, color: wallet.accentHex }}
                  aria-hidden="true"
                >
                  {wallet.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-ink-900 group-hover:text-brand-700">{wallet.name}</p>
                  <p className="truncate text-xs text-ink-500">{wallet.category?.name}</p>
                </div>
              </div>
              <ArrowUpRight className="size-4 shrink-0 text-ink-300 transition group-hover:text-ink-600" aria-hidden="true" />
            </div>

            <div className="mt-5">
              <p className="text-xs text-ink-500">Available balance</p>
              <p className="mt-0.5 text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink-900">{formatMoney(wallet.balance, wallet.currency)}</p>
            </div>

            <div className="mt-4 flex-1">
              {wallet.targetAmount ? (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-500">Target progress</span>
                    <span className="font-semibold text-ink-800">{wallet.progressPercent}%</span>
                  </div>
                  <ProgressBar value={wallet.progressPercent} className="mt-2" barClassName="h-2" label={`${wallet.name} target progress`} />
                  <p className="mt-1.5 text-xs text-ink-500">
                    Target: <span className="font-medium text-ink-700">{formatMoney(wallet.targetAmount, wallet.currency)}</span>
                  </p>
                </>
              ) : (
                <p className="rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-500">No target set — edit the wallet to add one.</p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function WalletActivity() {
  const [direction, setDirection] = useState<ActivityDirection>('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const activityQ = useQuery({
    queryKey: ['wallets', 'activity', direction, query, page],
    queryFn: () =>
      api<Paged<Transaction>>('/wallets/activity', {
        query: { page, limit: 10, direction: direction === 'all' ? undefined : direction, search: query || undefined },
      }),
  });

  const data = activityQ.data;

  return (
    <div className="space-y-4">
      <div className="card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <FilterPills
            ariaLabel="Activity direction"
            value={direction}
            onChange={(v) => {
              setDirection(v);
              setPage(1);
            }}
            items={[
              { value: 'all', label: 'All activity' },
              { value: 'in', label: 'Money in' },
              { value: 'out', label: 'Money out' },
            ]}
          />
          <form
            className="relative w-full lg:max-w-xs"
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(search.trim());
              setPage(1);
            }}
            role="search"
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search wallet, reference, category"
              aria-label="Search wallet activity"
              className="input-base h-11 pl-10"
            />
          </form>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-500">
          <History className="size-3.5" aria-hidden="true" />
          Money in = allocations into wallets. Money out = moved back to your salary account.
        </p>
      </div>

      <div className="card overflow-hidden">
        {activityQ.isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : activityQ.isError ? (
          <div className="p-5">
            <ErrorState error={activityQ.error} onRetry={() => activityQ.refetch()} compact />
          </div>
        ) : !data || data.data.length === 0 ? (
          <EmptyState
            icon={<PiggyBank className="size-6" />}
            title="No wallet activity yet"
            description="When a split rule moves salary into a wallet, or you move money back to your salary account, it will appear here."
          />
        ) : (
          <>
            <ul className="divide-y divide-ink-100">
              {data.data.map((tx) => (
                <li key={tx.id}>
                  <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-ink-50/60 sm:px-5">
                    <span
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-xl',
                        tx.direction === 'in' ? 'bg-success-50 text-success-600' : 'bg-warn-50 text-warn-600',
                      )}
                    >
                      {tx.direction === 'in' ? (
                        <ArrowDownLeft className="size-[18px]" aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="size-[18px]" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-900">{tx.title || tx.narration}</p>
                      <p className="mt-0.5 truncate text-xs text-ink-500">
                        {tx.destination?.name || tx.category?.name || 'Wallet'} · {tx.reference}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-400 sm:hidden">{formatDate(tx.createdAt, 'short')}</p>
                    </div>
                    <div className="hidden shrink-0 text-right sm:block">
                      <p className="text-xs text-ink-500">{formatDate(tx.createdAt, 'short')}</p>
                      <div className="mt-1">
                        <StatusBadge status={tx.status} icon={false} />
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <AmountText transaction={tx} className="text-sm" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="px-4 pb-4 sm:px-5">
              <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} limit={data.pagination.limit} onPage={setPage} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export { TransactionTypeIcon, ArrowRight };

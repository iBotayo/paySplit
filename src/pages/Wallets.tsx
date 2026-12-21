import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, PiggyBank, Plus, Users, Wallet as WalletIcon } from 'lucide-react';
import { api } from '../lib/api';
import { cn } from '../lib/cn';
import { formatMoney } from '../lib/format';
import type { Wallet } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';

const WALLET_TONES = [
  { card: 'from-[#E7F8EC] to-[#F7FDF9] border-[#CDEFD8]', icon: 'bg-[#12A150] text-white' },
  { card: 'from-[#FFF0EB] to-[#FFF9F6] border-[#FDE0D4]', icon: 'bg-[#F5582A] text-white' },
  { card: 'from-[#F3EAFF] to-[#FAF6FF] border-[#E4D4FB]', icon: 'bg-[#8B3DF5] text-white' },
  { card: 'from-[#EAF6FF] to-[#F6FBFF] border-[#CFE8FB]', icon: 'bg-[#33A7F5] text-white' },
  { card: 'from-[#FFF8E6] to-[#FFFDF7] border-[#F6E6B8]', icon: 'bg-[#D99A00] text-white' },
];

export default function Wallets() {
  const walletsQ = useQuery({
    queryKey: ['wallets'],
    queryFn: () => api<Wallet[]>('/wallets'),
  });

  const wallets = walletsQ.data;
  const total = (wallets ?? []).reduce((sum, w) => sum + (w.balance || 0), 0);

  return (
    <div>
      <PageHeader
        title="Destinations"
        breadcrumb={[{ label: 'Dashboard', to: '/app' }, { label: 'Destinations' }]}
      />

      <div className="panel p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-fit items-center rounded-xl bg-ink-100 p-1" role="tablist" aria-label="Destination type">
            <span
              role="tab"
              aria-selected="true"
              className="inline-flex h-9 items-center rounded-lg bg-white px-4 text-sm font-medium text-ink-900 shadow-sm"
            >
              Wallet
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
          <ButtonLink to="/app/wallets/new" leftIcon={<Plus className="size-4" />}>
            Create Wallet
          </ButtonLink>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-ink-50 px-4 py-3 sm:px-5">
          <p className="text-[13px] text-ink-500">
            Total across {wallets?.length ?? 0} wallet{(wallets?.length ?? 0) === 1 ? '' : 's'}
          </p>
          <p className="text-lg font-semibold tabular-nums text-ink-900">{formatMoney(total, wallets?.[0]?.currency || 'NGN', { decimals: false })}</p>
        </div>

        {walletsQ.isLoading ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
                    <ChevronRight className="size-4 shrink-0 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-ink-700" aria-hidden="true" />
                  </div>

                  <div className="mt-5 flex-1">
                    <p className="text-xs text-ink-500">Available Balance</p>
                    <p className="mt-0.5 text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink-900">
                      {formatMoney(wallet.balance, wallet.currency, { decimals: false })}
                    </p>
                  </div>

                  {wallet.targetAmount ? (
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-ink-500">Target: {formatMoney(wallet.targetAmount, wallet.currency, { decimals: false })}</span>
                        <span className="font-semibold text-ink-800">{progress}%</span>
                      </div>
                      <div
                        className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/80"
                        role="progressbar"
                        aria-valuenow={progress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${wallet.name} target progress`}
                      >
                        <span className="block h-full rounded-full bg-ink-900" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  ) : (
                    <p className="mt-5 text-xs text-ink-500">No target set</p>
                  )}
                </Link>
              );
            })}

            <Link
              to="/app/wallets/new"
              className="flex min-h-[196px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-ink-300 bg-white p-5 text-center transition hover:border-brand-400 hover:bg-brand-50/40"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm">
                <Plus className="size-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium text-ink-700">Create New Wallet</span>
              <span className="max-w-[220px] text-xs leading-5 text-ink-500">Set a goal and let your salary fill it automatically.</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

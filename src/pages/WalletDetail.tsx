// WalletDetail page.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  ChevronRight,
  Landmark,
  Pencil,
  PiggyBank,
  Plus,
  Search,
  Split,
  Trash2,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDate, formatMoney, formatNumber, parseNairaToKobo, koboToInput } from '../lib/format';
import type { Paged, SplitRule, Transaction, WalletDetail as WalletDetailType } from '../lib/types';
import { AmountText, KycGate, StatusBadge, TransactionTypeIcon } from '../components/common';
import { Button, ButtonLink } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, ErrorState, InlineAlert, PageLoader, Skeleton } from '../components/ui/States';
import { FilterPills } from '../components/ui/Tabs';
import { Pagination } from '../components/ui/Foundation';
import { WalletForm } from '../components/forms/WalletForm';
import { SplitRuleForm } from '../components/forms/SplitRuleForm';
import { useToast } from '../components/ui/Toast';

type TxFilter = 'all' | 'allocated' | 'moved';

/** Wallet detail page. */
export default function WalletDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { kycApproved, user } = useAuth();
  const kycOk = kycApproved || user?.kycStatus === 'approved';
  const { refresh } = useAuth();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [ruleOpen, setRuleOpen] = useState(false);
  const [filter, setFilter] = useState<TxFilter>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const walletQ = useQuery({
    queryKey: ['wallets', id],
    queryFn: () => api<WalletDetailType>(`/wallets/${id}`),
    enabled: !!id,
  });
  const txQ = useQuery({
    queryKey: ['wallets', id, 'transactions', filter, search, page],
    queryFn: () =>
      api<Paged<Transaction>>(`/wallets/${id}/transactions`, {
        query: { page, limit: 10, filter, search: search || undefined },
      }),
    enabled: !!id,
  });
  const salaryAccountQ = useQuery({
    queryKey: ['salary-account'],
    queryFn: () => api<{ accountName: string; accountNumber: string | null; bankName: string | null; maskedAccountNumber: string | null; status: string; accounts?: Array<{ accountNumber: string; bankName: string }> }>('/salary-account'),
    enabled: moveOpen,
  });

  const deleteMutation = useMutation({
    mutationFn: () => api(`/wallets/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
      ]);
      await refresh();
      toast.success('Wallet deleted', 'Its split rule was removed too. Past transactions are kept.');
      setDeleteOpen(false);
      navigate('/app/wallets', { replace: true });
    },
    onError: (error) => {
      toast.error('Could not delete wallet', errorMessage(error));
      setDeleteOpen(false);
    },
  });

  const wallet = walletQ.data;
  const txData = txQ.data;

  if (walletQ.isLoading) return <PageLoader label="Loading wallet…" />;
  if (walletQ.isError || !wallet) {
    return (
      <div>
        <Link to="/app/wallets" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 hover:text-ink-900">
          ← Back to wallets
        </Link>
        <ErrorState
          error={walletQ.error}
          onRetry={() => walletQ.refetch()}
          title="We could not load this wallet"
        />
      </div>
    );
  }

  const stats = wallet.stats ?? { availableBalance: wallet.balance, totalAllocated: 0, totalMovedBack: 0 };
  const available = stats.availableBalance ?? wallet.balance;
  const canDelete = (wallet.balance ?? 0) === 0;
  const linkedRule = wallet.linkedRule;
  const ruleOpenInitial: SplitRule | null = linkedRule && ruleOpen ? linkedRule : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Destinations"
        breadcrumb={[{ label: 'Dashboard', to: '/app' }, { label: 'Destinations', to: '/app/wallets' }, { label: wallet.name }]}
      />

      {/* Header */}
      <div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Link
              to="/app/wallets"
              className="inline-flex size-8 items-center justify-center rounded-lg text-ink-600 transition hover:bg-ink-100 hover:text-ink-900"
              aria-label="Back to wallets"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
            <h1 className="text-lg font-semibold tracking-[-0.01em] text-ink-900">{wallet.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="secondary" size="sm" leftIcon={<Pencil className="size-3.5" />} onClick={() => setEditOpen(true)}>
              Edit Wallet
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Trash2 className="size-3.5" />}
              onClick={() => setDeleteOpen(true)}
              disabled={!canDelete}
              title={canDelete ? 'Delete this wallet' : 'Move the full balance out before deleting this wallet'}
              className="text-danger-600 hover:bg-danger-50 hover:text-danger-700"
            >
              Delete
            </Button>
            <Button
              size="sm"
              leftIcon={<ArrowRightLeft className="size-3.5" />}
              onClick={() => setMoveOpen(true)}
              disabled={available <= 0}
              title={available <= 0 ? 'There is no available balance to move' : 'Move money back to your salary account'}
            >
              Move
            </Button>
          </div>
        </div>
      </div>

      {!canDelete && (
        <p className="flex items-center gap-2 text-xs text-ink-500">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          This wallet has a balance. Move all funds back to your salary account before deleting it. A wallet with a non-zero balance cannot be deleted.
        </p>
      )}

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="tint-card p-5">
          <div className="flex items-center justify-between text-[13px] text-ink-700">
            <span>Available Balance</span>
            <ChevronRight className="size-4 text-ink-400" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[26px] font-semibold leading-none tabular-nums tracking-[-0.02em] text-ink-900">{formatMoney(available, wallet.currency, { decimals: false })}</p>
          <p className="mt-2 text-xs text-ink-500">Available in wallet</p>
        </div>
        <div className="tint-card p-5">
          <div className="flex items-center justify-between text-[13px] text-ink-700">
            <span>Total Allocated</span>
            <ChevronRight className="size-4 text-ink-400" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[26px] font-semibold leading-none tabular-nums tracking-[-0.02em] text-ink-900">{formatMoney(stats.totalAllocated, wallet.currency, { decimals: false })}</p>
          <p className="mt-2 text-xs text-ink-500">Cumulative salary split</p>
        </div>
        <div className="tint-card p-5">
          <div className="flex items-center justify-between text-[13px] text-ink-700">
            <span>Total Moved back</span>
            <ChevronRight className="size-4 text-ink-400" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[26px] font-semibold leading-none tabular-nums tracking-[-0.02em] text-ink-900">{formatMoney(stats.totalMovedBack, wallet.currency, { decimals: false })}</p>
          <p className="mt-2 text-xs text-ink-500">Transferred to main salary</p>
        </div>
        <div className="tint-card p-5">
          <div className="flex items-center justify-between text-[13px] text-ink-700">
            <span>Goal Progress Target</span>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex size-6 items-center justify-center rounded-md text-ink-500 transition hover:bg-white hover:text-ink-900"
              aria-label={wallet.targetAmount ? 'Edit target' : 'Add target'}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
            </button>
          </div>
          {wallet.targetAmount ? (
            <>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-ink-600">Target: {formatMoney(wallet.targetAmount, wallet.currency, { decimals: false })}</span>
                <span className="font-semibold text-ink-800">{wallet.progressPercent}%</span>
              </div>
              <div
                className="relative mt-3 h-2 rounded-full bg-white/80"
                role="progressbar"
                aria-valuenow={wallet.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Target progress"
              >
                <span className="block h-full rounded-full bg-ink-900" style={{ width: `${Math.max(0, Math.min(100, wallet.progressPercent || 0))}%` }} />
                <span
                  className="absolute top-1/2 size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-ink-900 bg-white shadow-sm"
                  style={{ left: `${Math.max(0, Math.min(100, wallet.progressPercent || 0))}%` }}
                  aria-hidden="true"
                />
              </div>
            </>
          ) : (
            <button type="button" onClick={() => setEditOpen(true)} className="mt-3 text-xs font-medium text-brand-600 hover:underline">
              Add a savings target
            </button>
          )}
        </div>
      </div>

      {/* Linked rule */}
      <section className="panel p-5" aria-labelledby="linked-rule-title">
        <h2 id="linked-rule-title" className="text-[15px] font-semibold text-ink-900">
          Linked Rule
        </h2>
        {linkedRule ? (
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs text-ink-500">Allocation Method &amp; Value</p>
              <p className="mt-0.5 text-[15px] font-semibold text-ink-900">{linkedRule.displayValue}</p>
              <p className="mt-0.5 text-xs text-ink-500">
                Priority #{linkedRule.priority} · {formatMoney(linkedRule.plannedAmount, wallet.currency, { decimals: false })} planned
              </p>
              {linkedRule.status !== 'active' && (
                <p className="mt-2 text-xs leading-5 text-warn-700">This rule is paused and will not run until you resume it.</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-[11px] text-ink-400">Last Modified: {formatDate(linkedRule.updatedAt, 'short')}</p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setRuleOpen(true)}
                leftIcon={<Split className="size-3.5" />}
                className="border-brand-300 text-brand-600 hover:bg-brand-50"
              >
                Reconfigure Rule
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] leading-5 text-ink-500">
              This wallet has no split rule yet. Create one to move part of your salary here automatically.
            </p>
            <Button size="sm" leftIcon={<Plus className="size-4" />} onClick={() => setRuleOpen(true)}>
              Create Split Rule
            </Button>
          </div>
        )}
      </section>

      {/* Transactions */}
      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 px-5 pb-4 pt-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink-900">Wallet Transaction History</h2>
            <p className="mt-0.5 text-[13px] text-ink-500">Allocations into this wallet and movements back to your salary account.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <FilterPills
              ariaLabel="Wallet transaction filter"
              value={filter}
              onChange={(v) => {
                setFilter(v);
                setPage(1);
              }}
              items={[
                { value: 'all', label: 'All' },
                { value: 'allocated', label: 'Allocated' },
                { value: 'moved', label: 'Moved' },
              ]}
            />
            <form
              role="search"
              className="relative w-full sm:w-56"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(searchInput.trim());
                setPage(1);
              }}
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search activity"
                aria-label="Search wallet transactions"
                className="input-base h-10 pl-9 text-sm"
              />
            </form>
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
        ) : !txData || txData.data.length === 0 ? (
          <EmptyState
            icon={<PiggyBank className="size-5" />}
            title={search || filter !== 'all' ? 'No matching activity' : 'No wallet activity yet'}
            description={
              search || filter !== 'all'
                ? 'Try a different search term or filter.'
                : 'Salary allocations and moves back to your salary account will appear here.'
            }
            action={
              linkedRule ? null : (
                <ButtonLink to="/app/split-rules/new" size="sm" variant="secondary">
                  Set up a split rule
                </ButtonLink>
              )
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-ink-100 border-t border-ink-100">
              {txData.data.map((tx) => (
                <li key={tx.id}>
                  <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-ink-50/60 sm:px-6">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink-50">
                      <TransactionTypeIcon type={tx.type} direction={tx.direction} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-900">{tx.title || tx.narration}</p>
                      <p className="mt-0.5 truncate text-xs text-ink-500">
                        {tx.reference} · {formatDate(tx.createdAt, 'short')}
                      </p>
                    </div>
                    <StatusBadge status={tx.status} icon={false} className="hidden sm:inline-flex" />
                    <AmountText transaction={tx} className="shrink-0 text-right text-sm" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="px-5 pb-4 sm:px-6">
              <Pagination page={txData.pagination.page} pages={txData.pagination.pages} total={txData.pagination.total} limit={txData.pagination.limit} onPage={setPage} />
            </div>
          </>
        )}
      </section>

      {/* Edit modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit wallet" description="Update the wallet name, category, accent colour or savings target." size="md">
        <WalletForm
          mode="edit"
          initial={wallet}
          onSaved={() => setEditOpen(false)}
          onCancel={() => setEditOpen(false)}
        />
      </Modal>

      {/* Rule modal */}
      <Modal
        open={ruleOpen}
        onClose={() => setRuleOpen(false)}
        title={linkedRule ? 'Reconfigure split rule' : 'Create split rule for this wallet'}
        description={linkedRule ? 'Changes apply to future split runs. Past executions keep their records.' : 'Set how much of your salary moves into this wallet each pay cycle.'}
        size="lg"
      >
        <SplitRuleForm
          initial={ruleOpenInitial}
          preset={linkedRule ? null : { type: 'wallet', id: wallet.id }}
          onSaved={() => {
            setRuleOpen(false);
            queryClient.invalidateQueries({ queryKey: ['wallets', id] });
          }}
          onCancel={() => setRuleOpen(false)}
        />
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        loading={deleteMutation.isPending}
        title={`Delete “${wallet.name}”?`}
        description="This removes the wallet and its linked split rule. Historical transactions are kept, and the rule will no longer run."
        confirmLabel="Delete wallet"
      >
        {wallet.balance > 0 && (
          <InlineAlert tone="warning">This wallet still holds {formatMoney(wallet.balance, wallet.currency)}. Move the balance to your salary account first.</InlineAlert>
        )}
      </ConfirmDialog>

      {/* Move modal */}
      <MoveToSalaryModal
        open={moveOpen}
        onClose={() => setMoveOpen(false)}
        wallet={wallet}
        available={available}
        kycOk={kycOk}
        salaryAccount={salaryAccountQ.data}
      />
    </div>
  );
}


function MoveToSalaryModal({
  open,
  onClose,
  wallet,
  available,
  kycOk,
  salaryAccount,
}: {
  open: boolean;
  onClose: () => void;
  wallet: WalletDetailType;
  available: number;
  kycOk: boolean;
  salaryAccount?: { accountName: string; accountNumber: string | null; bankName: string | null; maskedAccountNumber: string | null; status: string; accounts?: Array<{ accountNumber: string; bankName: string }> };
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ amount: number } | null>(null);

  const kobo = parseNairaToKobo(amount);
  const exceeds = kobo !== null && kobo > available;

  const mutation = useMutation({
    mutationFn: (amountKobo: number) => api(`/wallets/${wallet.id}/move`, { method: 'POST', body: { amount: amountKobo } }),
    onSuccess: async (_res, amountKobo) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['salary-account'] }),
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      ]);
      setDone({ amount: amountKobo });
      toast.success('Money moved to your salary account', `${formatMoney(amountKobo)} is on its way back to your salary account.`);
    },
    onError: (err) => setError(errorMessage(err)),
  });

  function close() {
    if (mutation.isPending) return;
    onClose();
    window.setTimeout(() => {
      setAmount('');
      setError(null);
      setDone(null);
    }, 200);
  }

  const primaryAccountNumber = salaryAccount?.accountNumber || salaryAccount?.accounts?.[0]?.accountNumber || null;
  const primaryBank = salaryAccount?.bankName || salaryAccount?.accounts?.[0]?.bankName || null;

  return (
    <Modal
      open={open}
      onClose={close}
      title={done ? 'Money moved' : 'Move to Salary Account'}
      description={done ? undefined : 'Move money from this wallet back to your own dedicated salary account. This is an internal movement, not a transfer to a beneficiary.'}
      size="md"
      footer={
        done ? (
          <Button onClick={close}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={close} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button
              loading={mutation.isPending}
              disabled={!kycOk || kobo === null || exceeds || available <= 0}
              onClick={() => {
                setError(null);
                if (kobo === null) {
                  setError('Enter a valid amount greater than zero.');
                  return;
                }
                if (kobo > available) {
                  setError(`You cannot move more than the available balance of ${formatMoney(available, wallet.currency)}.`);
                  return;
                }
                mutation.mutate(kobo);
              }}
              leftIcon={<ArrowRightLeft className="size-4" />}
            >
              {mutation.isPending ? 'Moving money…' : kobo ? `Move ${formatMoney(kobo)}` : 'Move money'}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-success-50 p-5 text-center">
            <p className="text-xs font-medium uppercase tracking-wide text-success-600">Moved to salary account</p>
            <p className="mt-1 text-3xl font-semibold tracking-[-0.02em] text-success-700">{formatMoney(done.amount)}</p>
            <p className="mt-2 text-[13px] leading-5 text-success-700/85">
              {formatMoney(done.amount)} left {wallet.name} and was added to your salary account. You can find the record in transaction history.
            </p>
          </div>
          <Link to="/app/transactions" onClick={close} className="block text-center text-[13px] font-semibold text-brand-600 hover:underline">
            View transaction history
          </Link>
        </div>
      ) : !kycOk ? (
        <KycGate
          title="Verify your identity to move wallet funds"
          description="Moving money back to your salary account is a financial action. Complete identity verification to unlock it."
          compact
        />
      ) : (
        <div className="space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-ink-200 bg-ink-50/60 px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-xl text-sm font-bold" style={{ backgroundColor: `${wallet.accentHex}1A`, color: wallet.accentHex }} aria-hidden="true">
                  {wallet.name.charAt(0).toUpperCase()}
                </span>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">From wallet</p>
                  <p className="text-sm font-semibold text-ink-900">{wallet.name}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-ink-400">Available</p>
                <p className="text-sm font-semibold tabular-nums text-ink-900">{formatMoney(available, wallet.currency)}</p>
              </div>
            </div>
            <div className="flex justify-center text-ink-300" aria-hidden="true">
              <ArrowRight className="size-4 rotate-90" />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-ink-200 bg-white px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Landmark className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">To salary account</p>
                  <p className="text-sm font-semibold text-ink-900">{salaryAccount?.accountName || 'Your PaySplit salary account'}</p>
                  <p className="text-xs text-ink-500">
                    {primaryBank ? `${primaryBank} · ` : ''}
                    {primaryAccountNumber || salaryAccount?.maskedAccountNumber || 'Account details on file'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <Input
              label="Amount to move"
              inputMode="decimal"
              placeholder="e.g. 50,000"
              value={amount}
              onChange={(e) => {
                setAmount(formatNumber(e.target.value));
                setError(null);
              }}
              leftIcon={<span className="text-sm font-medium text-ink-500">₦</span>}
              error={exceeds ? `Maximum you can move is ${formatMoney(available, wallet.currency)}.` : undefined}
              hint="No fees apply. You will see the resulting balance in both accounts right away."
              data-autofocus
            />
            <button
              type="button"
              onClick={() => setAmount(koboToInput(available))}
              className="mt-2 text-[13px] font-semibold text-brand-600 underline-offset-2 hover:underline"
            >
              Move full balance ({formatMoney(available, wallet.currency)})
            </button>
          </div>

          <dl className="space-y-2 rounded-xl border border-ink-200 px-4 py-3 text-[13px]">
            <div className="flex items-center justify-between text-ink-600">
              <dt>Amount</dt>
              <dd className="font-medium tabular-nums text-ink-900">{kobo ? formatMoney(kobo) : '—'}</dd>
            </div>
            <div className="flex items-center justify-between text-ink-600">
              <dt>Fee</dt>
              <dd className="font-medium tabular-nums text-ink-900">{formatMoney(0)}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-ink-100 pt-2 text-ink-800">
              <dt className="font-semibold">Total to salary account</dt>
              <dd className="font-semibold tabular-nums">{kobo ? formatMoney(kobo) : '—'}</dd>
            </div>
          </dl>

          <p className="text-xs leading-5 text-ink-500">
            This movement is recorded as an internal movement from your wallet to your salary account — not as an external beneficiary transfer. Duplicate requests cannot move the same funds twice.
          </p>
        </div>
      )}
    </Modal>
  );
}

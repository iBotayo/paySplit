import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  BadgeCheck,
  Ban,
  Building2,
  Eye,
  EyeOff,
  Pause,
  Pencil,
  Play,
  Plus,
  ReceiptText,
  Search,
  Split,
  Trash2,
  Users,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDate, formatMoney, initialsFromName } from '../lib/format';
import type { BeneficiaryDetail as BeneficiaryDetailType, Paged, SplitRule, Transaction } from '../lib/types';
import { AmountText, StatusBadge, TransactionTypeIcon } from '../components/common';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, PageLoader, Skeleton } from '../components/ui/States';
import { Pagination } from '../components/ui/Foundation';
import { BeneficiaryForm } from '../components/forms/BeneficiaryForm';
import { SplitRuleForm } from '../components/forms/SplitRuleForm';
import { useToast } from '../components/ui/Toast';

export default function BeneficiaryDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { refresh } = useAuth();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [ruleOpen, setRuleOpen] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const beneficiaryQ = useQuery({
    queryKey: ['beneficiaries', id],
    queryFn: () => api<BeneficiaryDetailType>(`/beneficiaries/${id}`),
    enabled: !!id,
  });
  const txQ = useQuery({
    queryKey: ['beneficiaries', id, 'transactions', search, page],
    queryFn: () =>
      api<Paged<Transaction>>(`/beneficiaries/${id}/transactions`, {
        query: { page, limit: 10, search: search || undefined },
      }),
    enabled: !!id,
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['beneficiaries'] }),
      queryClient.invalidateQueries({ queryKey: ['split-rules'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['wallets'] }),
    ]);
    await refresh();
  };

  const toggleStatus = useMutation({
    mutationFn: (nextStatus: 'active' | 'paused') => api(`/beneficiaries/${id}`, { method: 'PATCH', body: { status: nextStatus } }),
    onSuccess: async (_res, nextStatus) => {
      await invalidate();
      toast.success(nextStatus === 'paused' ? 'Beneficiary paused' : 'Beneficiary resumed', nextStatus === 'paused' ? 'Their linked rule will not send money while paused.' : 'Their linked rule can run again on the next split.');
    },
    onError: (err) => toast.error('Could not update beneficiary', errorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api(`/beneficiaries/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await invalidate();
      toast.success('Beneficiary removed', 'Past transfers remain in your transaction history.');
      navigate('/app/beneficiaries', { replace: true });
    },
    onError: (err) => {
      toast.error('Could not remove beneficiary', errorMessage(err));
      setDeleteOpen(false);
    },
  });

  if (beneficiaryQ.isLoading) return <PageLoader label="Loading beneficiary…" />;
  if (beneficiaryQ.isError || !beneficiaryQ.data) {
    return (
      <div>
        <Link to="/app/beneficiaries" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 hover:text-ink-900">
          ← Back to beneficiaries
        </Link>
        <ErrorState error={beneficiaryQ.error} onRetry={() => beneficiaryQ.refetch()} title="We could not load this beneficiary" />
      </div>
    );
  }

  const b = beneficiaryQ.data;
  const linkedRule = b.linkedRule;
  const txData = txQ.data;
  const isPaused = b.status === 'paused';
  const totalAllocated = b.stats?.totalAllocated ?? b.totalAllocated ?? null;
  const canReveal = !!b.accountNumber && b.accountNumber !== b.maskedAccountNumber;
  const ruleOpenInitial: SplitRule | null = linkedRule && ruleOpen ? linkedRule : null;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/app/beneficiaries" className="mb-3 inline-flex items-center gap-1.5 rounded-lg text-[13px] font-medium text-ink-500 transition hover:text-ink-900">
          ← Back to beneficiaries
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-lg font-bold text-brand-700" aria-hidden="true">
              {initialsFromName(b.accountName)}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold leading-8 tracking-[-0.02em] text-ink-900 sm:text-[28px]">{b.accountName}</h1>
                <StatusBadge status={b.status} icon={false} />
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{b.category?.name}</Badge>
                <span className="text-sm text-ink-500">Beneficiary · added {formatDate(b.createdAt, 'short')}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="md" leftIcon={<Pencil className="size-4" />} onClick={() => setEditOpen(true)}>
              Edit
            </Button>
            <Button
              variant="secondary"
              size="md"
              leftIcon={isPaused ? <Play className="size-4" /> : <Pause className="size-4" />}
              loading={toggleStatus.isPending}
              onClick={() => toggleStatus.mutate(isPaused ? 'active' : 'paused')}
            >
              {isPaused ? 'Resume' : 'Pause'}
            </Button>
            <Button
              variant="secondary"
              size="md"
              leftIcon={<Trash2 className="size-4" />}
              onClick={() => setDeleteOpen(true)}
              className="text-danger-600 hover:bg-danger-50 hover:text-danger-700"
            >
              Remove
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Payment details */}
        <section className="card p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Building2 className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-ink-900">Payment details</h2>
              <p className="text-[13px] text-ink-500">Where transfers to this beneficiary are sent.</p>
            </div>
          </div>
          <dl className="mt-5 space-y-3.5 text-sm">
            <div className="flex items-start justify-between gap-4">
              <dt className="text-ink-500">Account name</dt>
              <dd className="text-right font-medium text-ink-900">{b.accountName}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-ink-500">Bank</dt>
              <dd className="text-right font-medium text-ink-900">{b.bankName}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-ink-500">Account number</dt>
              <dd className="flex items-center gap-2 text-right font-medium tabular-nums text-ink-900">
                {reveal && canReveal ? b.accountNumber : b.maskedAccountNumber || b.accountNumber}
                {canReveal && (
                  <button
                    type="button"
                    onClick={() => setReveal((v) => !v)}
                    className="inline-flex size-7 items-center justify-center rounded-md text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
                    aria-label={reveal ? 'Hide account number' : 'Show full account number'}
                  >
                    {reveal ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                  </button>
                )}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-ink-500">Category</dt>
              <dd className="text-right font-medium text-ink-900">{b.category?.name}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-ink-500">Narration / reference</dt>
              <dd className="max-w-[60%] break-words text-right font-medium text-ink-900">{b.narration || <span className="font-normal text-ink-400">Not set</span>}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-ink-500">Date added</dt>
              <dd className="text-right font-medium text-ink-900">{formatDate(b.createdAt, 'long')}</dd>
            </div>
            {totalAllocated !== null && (
              <div className="flex items-start justify-between gap-4 border-t border-ink-100 pt-3.5">
                <dt className="text-ink-500">Total allocated to date</dt>
                <dd className="text-right font-semibold tabular-nums text-ink-900">{formatMoney(totalAllocated)}</dd>
              </div>
            )}
          </dl>
          <p className="mt-4 rounded-xl bg-ink-50 px-3.5 py-2.5 text-xs leading-5 text-ink-500">
            <BadgeCheck className="mr-1 inline size-3.5 text-brand-600" aria-hidden="true" />
            Account details are protected and masked by default. Transfers use the validated bank details on file.
          </p>
        </section>

        {/* Linked rule */}
        <section className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Split className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-ink-900">Linked split rule</h2>
                <p className="text-[13px] text-ink-500">Each beneficiary can have one rule.</p>
              </div>
            </div>
            {linkedRule && (
              <Button variant="ghost" size="sm" onClick={() => setRuleOpen(true)}>
                Reconfigure
              </Button>
            )}
          </div>

          {linkedRule ? (
            <>
              <div className="mt-5 rounded-xl border border-ink-200 bg-ink-50/50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">{linkedRule.name}</p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      Priority #{linkedRule.priority} · {linkedRule.destination?.label || 'Beneficiary'}
                    </p>
                  </div>
                  <StatusBadge status={linkedRule.status} icon={false} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-ink-500">Allocation</dt>
                    <dd className="mt-0.5 font-semibold text-ink-900">{linkedRule.displayValue}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-500">Expected per salary</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-ink-900">{formatMoney(linkedRule.plannedAmount)}</dd>
                  </div>
                </dl>
                {linkedRule.allocatedThisMonth > 0 && (
                  <p className="mt-3 border-t border-ink-200 pt-3 text-xs text-ink-500">
                    Allocated this month: <span className="font-semibold text-ink-800">{formatMoney(linkedRule.allocatedThisMonth)}</span>
                  </p>
                )}
                {linkedRule.status !== 'active' && (
                  <p className="mt-3 text-xs leading-5 text-warn-700">This rule is paused and will not run until you resume it.</p>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => setRuleOpen(true)} leftIcon={<Pencil className="size-3.5" />}>
                  Edit rule
                </Button>
                <ButtonLink to="/app/split-rules" variant="ghost" size="sm" rightIcon={<ArrowRight className="size-3.5" />}>
                  View all rules
                </ButtonLink>
              </div>
            </>
          ) : (
            <div className="mt-5">
              <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/60 px-4 py-4 text-[13px] leading-5 text-ink-500">
                This beneficiary does not have a split rule yet. Create one to send them money automatically when your salary is split.
              </p>
              <Button className="mt-3" size="sm" leftIcon={<Plus className="size-4" />} onClick={() => setRuleOpen(true)}>
                Create split rule for this beneficiary
              </Button>
            </div>
          )}

          {isPaused && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-warn-50 px-3.5 py-2.5 text-[13px] leading-5 text-warn-700">
              <Ban className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              This beneficiary is paused. Linked transfers are skipped until you resume them.
            </p>
          )}
        </section>
      </div>

      {/* Transfer history */}
      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 px-5 pb-4 pt-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">Transfer history</h2>
            <p className="mt-0.5 text-[13px] text-ink-500">Every transfer sent to this beneficiary, with its status.</p>
          </div>
          <form
            role="search"
            className="relative w-full lg:w-64"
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
              placeholder="Search reference or narration"
              aria-label="Search transfers"
              className="input-base h-10 pl-9 text-sm"
            />
          </form>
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
            icon={<ReceiptText className="size-5" />}
            title={search ? 'No transfers match your search' : 'No transfers yet'}
            description={
              search
                ? 'Try a different reference or narration.'
                : 'When a split rule for this beneficiary runs, each transfer will appear here with a receipt.'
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
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit beneficiary" description="Update the category or payment narration." size="md">
        <BeneficiaryForm mode="edit" initial={b} onSaved={() => setEditOpen(false)} onCancel={() => setEditOpen(false)} />
      </Modal>

      {/* Rule modal */}
      <Modal
        open={ruleOpen}
        onClose={() => setRuleOpen(false)}
        title={linkedRule ? 'Reconfigure split rule' : 'Create split rule for this beneficiary'}
        description={linkedRule ? 'Changes apply to future split runs. Past executions keep their records.' : 'Set how much is sent to this beneficiary each pay cycle.'}
        size="lg"
      >
        <SplitRuleForm
          initial={ruleOpenInitial}
          preset={linkedRule ? null : { type: 'beneficiary', id: b.id }}
          onSaved={() => setRuleOpen(false)}
          onCancel={() => setRuleOpen(false)}
        />
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        loading={deleteMutation.isPending}
        title={`Remove ${b.accountName}?`}
        description="This removes the beneficiary and their linked split rule. Past transfers and receipts stay in your transaction history."
        confirmLabel="Remove beneficiary"
      >
        {linkedRule && (
          <p className="text-sm leading-6 text-ink-600">
            The linked rule “{linkedRule.name}” will also be deleted. You can add the beneficiary again later.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

export { Users, splitIcon };
const splitIcon = Split;

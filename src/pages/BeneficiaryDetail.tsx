// BeneficiaryDetail page.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronRight,
  Download,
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
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { formatDate, formatMoney } from '../lib/format';
import type { BeneficiaryDetail as BeneficiaryDetailType, Paged, SplitRule, Transaction } from '../lib/types';
import { AmountText, StatusBadge, TransactionTypeIcon } from '../components/common';
import { PageHeader } from '../components/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, PageLoader, Skeleton } from '../components/ui/States';
import { Pagination } from '../components/ui/Foundation';
import { BeneficiaryForm } from '../components/forms/BeneficiaryForm';
import { SplitRuleForm } from '../components/forms/SplitRuleForm';
import { useToast } from '../components/ui/Toast';

function formatTxDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Africa/Lagos' }).format(date);
    const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' })
      .format(date)
      .replace(' ', '');
    return `${day} | ${time}`;
  } catch {
    return formatDate(iso, 'short');
  }
}

/** Beneficiary detail page. */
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
  const totalAllocated = b.stats?.totalAllocated ?? b.totalAllocated ?? 0;
  const canReveal = !!b.accountNumber && b.accountNumber !== b.maskedAccountNumber;
  const ruleOpenInitial: SplitRule | null = linkedRule && ruleOpen ? linkedRule : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Destinations"
        breadcrumb={[{ label: 'Dashboard', to: '/app' }, { label: 'Destinations', to: '/app/beneficiaries' }, { label: b.accountName }]}
      />

      <div className="panel p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Link
              to="/app/beneficiaries"
              className="inline-flex size-8 items-center justify-center rounded-lg text-ink-600 transition hover:bg-ink-100 hover:text-ink-900"
              aria-label="Back to beneficiaries"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
            <h1 className="text-lg font-semibold tracking-[-0.01em] text-ink-900">{b.accountName}</h1>
            {b.status !== 'active' && <StatusBadge status={b.status} icon={false} />}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="secondary" size="sm" leftIcon={<Pencil className="size-3.5" />} onClick={() => setEditOpen(true)}>
              Edit
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={isPaused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
              loading={toggleStatus.isPending}
              onClick={() => toggleStatus.mutate(isPaused ? 'active' : 'paused')}
            >
              {isPaused ? 'Resume' : 'Pause'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Trash2 className="size-3.5" />}
              onClick={() => setDeleteOpen(true)}
              className="text-danger-600 hover:bg-danger-50 hover:text-danger-700"
            >
              Remove
            </Button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Left column */}
          <div className="space-y-4">
            <section className="rounded-2xl bg-gradient-to-b from-[#EAF6FF] to-[#F8FBFE] p-5" aria-label="Total allocated">
              <div className="flex items-center justify-between text-[13px] text-ink-700">
                <span>Total Allocated</span>
                <ChevronRight className="size-4 text-ink-400" aria-hidden="true" />
              </div>
              <p className="mt-3 text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink-900">
                {formatMoney(totalAllocated, 'NGN', { decimals: false })}
              </p>
              <p className="mt-2 text-xs text-ink-500">Cumulative salary split</p>
            </section>

            <section className="rounded-2xl border border-ink-200 bg-white p-4" aria-labelledby="linked-rule-title">
              <h2 id="linked-rule-title" className="text-[15px] font-semibold text-ink-900">
                Linked Rule
              </h2>
              {linkedRule ? (
                <div className="mt-3 space-y-2">
                  <p className="text-xs text-ink-500">Allocation Method &amp; Value</p>
                  <p className="text-[15px] font-semibold text-ink-900">{linkedRule.displayValue}</p>
                  <p className="text-xs text-ink-500">
                    Priority #{linkedRule.priority} · {formatMoney(linkedRule.plannedAmount, 'NGN', { decimals: false })} planned
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => setRuleOpen(true)}
                    leftIcon={<Split className="size-3.5" />}
                    className="mt-1 border-brand-300 text-brand-600 hover:bg-brand-50"
                  >
                    Reconfigure Rule
                  </Button>
                  <p className="pt-1 text-[11px] text-ink-400">Last Modified: {formatDate(linkedRule.updatedAt, 'short')}</p>
                </div>
              ) : (
                <div className="mt-3">
                  <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50/60 px-3 py-3 text-xs leading-5 text-ink-500">
                    This beneficiary does not have a split rule yet. Create one to send them money automatically.
                  </p>
                  <Button className="mt-2" size="sm" fullWidth leftIcon={<Plus className="size-4" />} onClick={() => setRuleOpen(true)}>
                    Create Split Rule
                  </Button>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-ink-200 bg-white p-5" aria-label="Account details">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-ink-500">Account Number</p>
                  <p className="mt-1 break-all text-[22px] font-semibold tracking-[-0.01em] tabular-nums text-ink-900">
                    {reveal && canReveal ? b.accountNumber : b.maskedAccountNumber || b.accountNumber}
                  </p>
                </div>
                {canReveal && (
                  <button
                    type="button"
                    onClick={() => setReveal((v) => !v)}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-600 transition hover:bg-ink-100"
                    aria-label={reveal ? 'Hide account number' : 'Show full account number'}
                  >
                    {reveal ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                  </button>
                )}
              </div>
              <dl className="mt-4 space-y-3 text-[13px]">
                <div>
                  <dt className="text-ink-500">Account Name:</dt>
                  <dd className="mt-0.5 font-medium text-ink-900">{b.accountName}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Bank Name:</dt>
                  <dd className="mt-0.5 font-medium text-ink-900">{b.bankName}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Category</dt>
                  <dd className="mt-1">
                    <Badge tone="neutral">{b.category?.name}</Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-500">Narration:</dt>
                  <dd className="mt-0.5 break-words font-medium text-ink-900">
                    {b.narration || <span className="font-normal text-ink-400">Not set</span>}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-500">Date Added:</dt>
                  <dd className="mt-0.5 font-medium text-ink-900">{formatDate(b.createdAt, 'short')}</dd>
                </div>
              </dl>
            </section>

            {isPaused && (
              <p className="rounded-xl bg-warn-50 px-3.5 py-2.5 text-[13px] leading-5 text-warn-700">
                This beneficiary is paused. Linked transfers are skipped until you resume them.
              </p>
            )}
          </div>

          {/* Right column — transfer history */}
          <section className="rounded-2xl border border-ink-200 bg-white" aria-labelledby="transfer-history-title">
            <div className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
              <h2 id="transfer-history-title" className="text-[15px] font-semibold text-ink-900">
                Transfer History
              </h2>
              <form
                role="search"
                className="relative w-full lg:w-56"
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
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    if (!e.target.value) {
                      setSearch('');
                      setPage(1);
                    }
                  }}
                  placeholder="Search"
                  aria-label="Search transfers"
                  className="h-10 w-full rounded-xl border border-ink-200 bg-white pl-10 pr-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
                />
              </form>
            </div>

            {txQ.isLoading ? (
              <div className="space-y-2 border-t border-ink-100 p-5">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : txQ.isError ? (
              <div className="border-t border-ink-100 p-5">
                <ErrorState error={txQ.error} onRetry={() => txQ.refetch()} compact />
              </div>
            ) : !txData || txData.data.length === 0 ? (
              <div className="border-t border-ink-100">
                <EmptyState
                  icon={<ReceiptText className="size-5" />}
                  title={search ? 'No transfers match your search' : 'No transfers yet'}
                  description={
                    search
                      ? 'Try a different reference or narration.'
                      : 'When a split rule for this beneficiary runs, each transfer will appear here with a receipt.'
                  }
                />
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto border-t border-ink-100 md:block">
                  <table className="w-full min-w-[720px] text-left">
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
                      {txData.data.map((tx) => {
                        const incoming = tx.direction === 'in';
                        return (
                          <tr key={tx.id} className="transition hover:bg-ink-50/50">
                            <td className="table-td whitespace-nowrap text-[13px] font-medium tabular-nums">
                              <Link to={`/app/transactions/${tx.id}`}>{tx.reference}</Link>
                            </td>
                            <td className="table-td">
                              <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-2 text-[13px] text-ink-800">
                                <span
                                  className={cn(
                                    'flex size-6 shrink-0 items-center justify-center rounded-md',
                                    incoming ? 'bg-success-100 text-success-700' : 'bg-[#FDE8E4] text-danger-500',
                                  )}
                                >
                                  <TransactionTypeIcon type={tx.type} direction={tx.direction} className="size-3.5" />
                                </span>
                                <span className="max-w-[140px] truncate">{tx.recipient?.name || tx.destination?.name || tx.title || '—'}</span>
                              </Link>
                            </td>
                            <td className="table-td">
                              <span className="inline-flex rounded-lg border border-ink-200 bg-white px-2.5 py-1 text-xs text-ink-700">
                                {tx.category?.name || (tx.type === 'salary_credit' ? 'Salary' : 'Transfer')}
                              </span>
                            </td>
                            <td className="table-td whitespace-nowrap text-[13px] text-ink-600">{formatTxDate(tx.createdAt)}</td>
                            <td className="table-td">
                              <StatusBadge status={tx.status} icon={false} />
                            </td>
                            <td className="table-td text-right">
                              <AmountText transaction={tx} className={cn('text-[13px] font-medium', incoming ? 'text-success-600' : 'text-danger-500')} />
                            </td>
                            <td className="px-3 py-3.5 text-right">
                              <Link
                                to={`/app/transactions/${tx.id}`}
                                aria-label={`Open receipt ${tx.reference}`}
                                className="inline-flex text-ink-400 hover:text-ink-900"
                              >
                                <Download className="size-4" aria-hidden="true" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <ul className="divide-y divide-ink-100 border-t border-ink-100 md:hidden">
                  {txData.data.map((tx) => (
                    <li key={tx.id}>
                      <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-3 px-4 py-3.5">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink-50">
                          <TransactionTypeIcon type={tx.type} direction={tx.direction} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink-900">{tx.title || tx.narration}</p>
                          <p className="mt-0.5 truncate text-xs text-ink-500">
                            {tx.reference} · {formatDate(tx.createdAt, 'short')}
                          </p>
                        </div>
                        <AmountText transaction={tx} className="shrink-0 text-right text-sm" />
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-ink-100 px-4 py-3 sm:px-5">
                  <Pagination
                    page={txData.pagination.page}
                    pages={txData.pagination.pages}
                    total={txData.pagination.total}
                    limit={txData.pagination.limit}
                    onPage={setPage}
                  />
                </div>
              </>
            )}
          </section>
        </div>
      </div>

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

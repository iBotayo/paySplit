import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Download,
  Info,
  Printer,
  Split,
  XCircle,
} from 'lucide-react';
import { api, errorMessage, saveBlob } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDateTime, formatMoney, titleCase, transactionTypeLabel } from '../lib/format';
import { buildReceiptPdf } from '../lib/pdf';
import type { Transaction } from '../lib/types';
import { StatusBadge, TransactionTypeIcon } from '../components/common';
import { Button, ButtonLink } from '../components/ui/Button';
import { ErrorState, PageLoader } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';

export default function TransactionDetail() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);

  const txQ = useQuery({
    queryKey: ['transactions', 'detail', id],
    queryFn: () => api<Transaction>(`/transactions/${id}`),
    enabled: !!id,
  });

  if (txQ.isLoading) return <PageLoader label="Loading transaction…" />;
  if (txQ.isError || !txQ.data) {
    return (
      <div>
        <Link to="/app/transactions" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 hover:text-ink-900">
          ← Back to transactions
        </Link>
        <ErrorState error={txQ.error} onRetry={() => txQ.refetch()} title="We could not load this transaction" />
      </div>
    );
  }

  const tx = txQ.data;
  const incoming = tx.direction === 'in';
  const isSuccess = tx.status === 'success' || tx.status === 'completed';
  const isPending = ['pending', 'processing', 'retrying'].includes(tx.status);
  const isFailed = tx.status === 'failed';
  const isReversed = tx.status === 'reversed';
  const destinationName = tx.recipient?.name || tx.destination?.name || (incoming ? 'PaySplit Salary Account' : '—');
  const canDownloadReceipt = isSuccess;

  function downloadReceipt() {
    setDownloading(true);
    try {
      const blob = buildReceiptPdf(tx, user || { firstName: 'PaySplit', lastName: 'User', email: '' });
      saveBlob(blob, `paysplit-receipt-${tx.reference}.pdf`);
      toast.success('Receipt downloaded', `Receipt for ${tx.reference}.`);
    } catch (error) {
      toast.error('Could not create receipt', errorMessage(error));
    } finally {
      setDownloading(false);
    }
  }

  function printReceipt() {
    window.print();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link to="/app/transactions" className="inline-flex items-center gap-1.5 rounded-lg text-[13px] font-medium text-ink-500 transition hover:text-ink-900">
          ← Back to transactions
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={printReceipt} leftIcon={<Printer className="size-4" />}>
            Print
          </Button>
          <Button
            size="sm"
            onClick={downloadReceipt}
            loading={downloading}
            disabled={!canDownloadReceipt}
            title={canDownloadReceipt ? 'Download PDF receipt' : 'Receipts are available for completed transactions'}
            leftIcon={<Download className="size-4" />}
          >
            Download receipt
          </Button>
        </div>
      </div>

      <article className="card overflow-hidden">
        {/* Hero */}
        <div className="relative border-b border-ink-100 bg-gradient-to-b from-ink-50/80 to-white px-5 py-7 text-center sm:px-8">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white shadow-card">
            <TransactionTypeIcon type={tx.type} direction={tx.direction} className="size-6" />
          </span>
          <p className="mt-4 text-sm font-medium text-ink-500">{transactionTypeLabel(tx.type)}</p>
          <p className={`mt-1 text-[34px] font-semibold leading-tight tracking-[-0.03em] sm:text-[40px] ${incoming ? 'text-success-700' : 'text-ink-900'}`}>
            {incoming ? '+' : '−'}
            {formatMoney(tx.amount, tx.currency || 'NGN')}
          </p>
          <div className="mt-3 flex justify-center">
            <StatusBadge status={tx.status} />
          </div>
          <p className="mt-3 text-sm font-medium text-ink-800">{tx.title || transactionTypeLabel(tx.type)}</p>
          {tx.narration && tx.narration !== tx.title && <p className="mt-0.5 text-[13px] text-ink-500">{tx.narration}</p>}
        </div>

        {/* Status explanation */}
        {isPending && (
          <div className="mx-5 mt-5 flex items-start gap-2.5 rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700 sm:mx-8">
            <Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              This transaction is still being confirmed by the payment provider. It is not a failure. We will update the status when the provider responds — do not retry or duplicate it.
            </span>
          </div>
        )}
        {isFailed && (
          <div className="mx-5 mt-5 flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700 sm:mx-8">
            <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              {tx.failureReason ? `Reason: ${tx.failureReason}. ` : 'This transaction did not complete. '}
              No funds were deducted permanently. Check the destination details and your split rules before trying again.
            </span>
          </div>
        )}
        {isReversed && (
          <div className="mx-5 mt-5 flex items-start gap-2.5 rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700 sm:mx-8">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>This transaction was reversed. A corresponding ledger entry records the reversal; the original record stays visible for traceability.</span>
          </div>
        )}
        {isSuccess && (
          <div className="mx-5 mt-5 flex items-start gap-2.5 rounded-xl border border-success-500/20 bg-success-50 px-4 py-3 text-[13px] leading-5 text-success-700 sm:mx-8">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              {incoming ? 'Money was credited to your PaySplit salary account.' : 'This transaction completed successfully and is recorded in your ledger.'}
              {canDownloadReceipt ? ' A receipt is available to download.' : ''}
            </span>
          </div>
        )}

        {/* Details */}
        <div className="px-5 py-6 sm:px-8">
          <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">Transaction details</h2>
          <dl className="mt-4 divide-y divide-ink-100 text-sm">
            <DetailRow label="Transaction reference" value={<span className="font-medium tabular-nums text-ink-900">{tx.reference}</span>} />
            <DetailRow label="Transaction type" value={transactionTypeLabel(tx.type)} />
            <DetailRow label="Current status" value={<StatusBadge status={tx.status} icon={false} />} />
            <DetailRow label="Date and time" value={formatDateTime(tx.createdAt)} />
            <DetailRow label="Source" value="PaySplit Salary Account" />
            <DetailRow
              label="Destination"
              value={
                <span>
                  {destinationName}
                  {tx.recipient?.type === 'beneficiary' && (
                    <span className="mt-0.5 block text-xs text-ink-500">
                      {tx.recipient.bankName || ''}
                      {tx.recipient.maskedAccountNumber ? ` · ${tx.recipient.maskedAccountNumber}` : ''}
                    </span>
                  )}
                </span>
              }
            />
            {tx.category?.name && <DetailRow label="Category" value={tx.category.name} />}
            {tx.narration && <DetailRow label="Description" value={tx.narration} />}
            <DetailRow label="Amount" value={<span className="font-semibold tabular-nums text-ink-900">{formatMoney(tx.amount, tx.currency || 'NGN')}</span>} />
            <DetailRow label="Fee" value={<span className="tabular-nums">{formatMoney(tx.fee || 0, tx.currency || 'NGN')}</span>} />
            {tx.splitRuleId && (
              <DetailRow
                label="Related split rule"
                value={
                  <Link to={`/app/split-rules/${tx.splitRuleId}/edit`} className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline">
                    <Split className="size-3.5" aria-hidden="true" /> View rule
                  </Link>
                }
              />
            )}
            {tx.settlementReference && <DetailRow label="Settlement reference" value={<span className="tabular-nums">{tx.settlementReference}</span>} />}
            {tx.providerReference && (
              <DetailRow label="Payment provider reference" value={<span className="break-all tabular-nums">{tx.providerReference}</span>} />
            )}
            {tx.completedAt && <DetailRow label={isSuccess ? 'Completed at' : 'Last updated'} value={formatDateTime(tx.completedAt)} />}
            {tx.failureReason && <DetailRow label="Failure reason" value={<span className="text-danger-700">{tx.failureReason}</span>} />}
          </dl>

          <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-ink-50 px-4 py-3 text-xs leading-5 text-ink-500">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            This record reflects the authoritative transaction entry. Internal wallet allocations are not new income — only salary credits count as incoming salary.
          </div>

          <div className="no-print mt-6 flex flex-col gap-2 sm:flex-row">
            {canDownloadReceipt && (
              <Button onClick={downloadReceipt} loading={downloading} leftIcon={<Download className="size-4" />}>
                Download receipt (PDF)
              </Button>
            )}
            <ButtonLink to="/app/transactions" variant="secondary">
              Back to all transactions
            </ButtonLink>
          </div>
        </div>
      </article>

      <p className="mt-4 text-center text-xs text-ink-400">
        Receipt reference: {tx.reference} · Status: {titleCase(tx.status)}
      </p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-ink-500 sm:w-52">{label}</dt>
      <dd className="min-w-0 break-words text-ink-800 sm:text-right">{value}</dd>
    </div>
  );
}

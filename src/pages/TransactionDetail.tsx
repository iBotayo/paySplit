// TransactionDetail page.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Clock3, Download, Printer, Split, X, XCircle } from 'lucide-react';
import { api, errorMessage, saveBlob } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDateTime, formatMoney, transactionTypeLabel } from '../lib/format';
import { buildReceiptPdf } from '../lib/pdf';
import type { Transaction } from '../lib/types';
import { StatusBadge } from '../components/common';
import { Button } from '../components/ui/Button';
import { ErrorState, PageLoader } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';

/** Transaction detail page. */
export default function TransactionDetail() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [downloading, setDownloading] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);

  const close = () => navigate('/app/transactions');

  const txQ = useQuery({
    queryKey: ['transactions', 'detail', id],
    queryFn: () => api<Transaction>(`/transactions/${id}`),
    enabled: !!id,
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const drawer = drawerRef.current;
    drawer?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        navigate('/app/transactions');
        return;
      }
      if (event.key !== 'Tab' || !drawer) return;
      const focusable = drawer.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === drawer)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      previous?.focus?.();
    };
  }, [navigate]);

  function downloadReceipt() {
    setDownloading(true);
    try {
      if (!txQ.data) return;
      const blob = buildReceiptPdf(txQ.data, user || { firstName: 'PaySplit', lastName: 'User', email: '' });
      saveBlob(blob, `paysplit-receipt-${txQ.data.reference}.pdf`);
      toast.success('Receipt downloaded', `Receipt for ${txQ.data.reference}.`);
    } catch (error) {
      toast.error('Could not create receipt', errorMessage(error));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div aria-hidden="true" onClick={close} className="absolute inset-0 bg-ink-900/45 backdrop-blur-[2px]" />
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-detail-title"
        tabIndex={-1}
        className="relative flex h-full w-full max-w-[460px] flex-col bg-[#F5F7F9] shadow-2xl outline-none"
      >
        <header className="flex items-center justify-between gap-3 bg-white px-5 py-4 sm:px-6">
          <h1 id="tx-detail-title" className="text-[19px] font-medium tracking-[-0.01em] text-ink-900">
            Transaction Details
          </h1>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="inline-flex size-9 items-center justify-center rounded-full text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {txQ.isLoading ? (
            <div className="rounded-2xl border border-ink-200/70 bg-white p-5">
              <PageLoader label="Loading transaction…" />
            </div>
          ) : txQ.isError || !txQ.data ? (
            <div className="rounded-2xl border border-ink-200/70 bg-white p-5">
              <ErrorState error={txQ.error} onRetry={() => txQ.refetch()} title="We could not load this transaction" compact />
              <div className="mt-4 flex justify-center">
                <Button variant="secondary" size="sm" onClick={close}>
                  Back to transactions
                </Button>
              </div>
            </div>
          ) : (
            <TransactionCard tx={txQ.data} />
          )}
        </div>

        {txQ.data && (
          <footer className="flex items-center gap-3 border-t border-ink-200/70 bg-white px-4 py-4 sm:px-6">
            <Button
              variant="secondary"
              onClick={() => window.print()}
              leftIcon={<Printer className="size-4" aria-hidden="true" />}
              className="no-print"
            >
              Print
            </Button>
            <Button
              onClick={downloadReceipt}
              loading={downloading}
              disabled={!(txQ.data.status === 'success' || txQ.data.status === 'completed')}
              title={
                txQ.data.status === 'success' || txQ.data.status === 'completed'
                  ? 'Download PDF receipt'
                  : 'Receipts are available for completed transactions'
              }
              leftIcon={<Download className="size-4" aria-hidden="true" />}
              className="no-print flex-1"
            >
              Export
            </Button>
          </footer>
        )}
      </aside>
    </div>
  );
}

function TransactionCard({ tx }: { tx: Transaction }) {
  const incoming = tx.direction === 'in';
  const isSuccess = tx.status === 'success' || tx.status === 'completed';
  const isPending = ['pending', 'processing', 'retrying'].includes(tx.status);
  const isFailed = tx.status === 'failed';
  const isReversed = tx.status === 'reversed';
  const destinationName = tx.recipient?.name || tx.destination?.name || (incoming ? 'PaySplit Salary Account' : '—');
  const destKind = tx.destination?.type;
  const destinationType =
    destKind === 'wallet' || tx.type === 'wallet_allocation' || tx.type === 'wallet_withdrawal'
      ? 'Wallet'
      : destKind === 'salary_account' || tx.type === 'salary_credit'
        ? 'Salary Account'
        : destKind === 'beneficiary' || tx.recipient?.type === 'beneficiary' || !!tx.recipient
          ? 'Beneficiary'
          : transactionTypeLabel(tx.type);
  const currency = tx.currency || 'NGN';

  return (
    <>
      <article className="rounded-2xl border border-ink-200/70 bg-white p-5 sm:p-6">
        <p className="text-[13px] text-ink-500">{incoming ? 'Total Amount Received' : 'Total Disbursed Amount'}</p>
        <p className="mt-2 text-[28px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink-900">
          {formatMoney(tx.amount, currency)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={tx.status} icon={false} />
          <span className="text-[12px] text-ink-500">{transactionTypeLabel(tx.type)}</span>
          {incoming && <span className="text-[12px] font-medium text-success-600">Money in</span>}
        </div>

        {(tx.title || tx.narration) && (
          <div className="mt-4 rounded-xl bg-ink-50/70 px-4 py-3">
            <p className="text-sm font-medium text-ink-800">{tx.title || transactionTypeLabel(tx.type)}</p>
            {tx.narration && tx.narration !== tx.title && <p className="mt-0.5 text-[13px] text-ink-500">{tx.narration}</p>}
          </div>
        )}

        {isPending && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700">
            <Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>This transaction is still being confirmed by the payment provider. It is not a failure. We will update the status when the provider responds — do not retry or duplicate it.</span>
          </div>
        )}
        {isFailed && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700">
            <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              {tx.failureReason ? `Reason: ${tx.failureReason}. ` : 'This transaction did not complete. '}
              No funds were deducted permanently. Check the destination details and your split rules before trying again.
            </span>
          </div>
        )}
        {isReversed && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>This transaction was reversed. A corresponding ledger entry records the reversal; the original record stays visible for traceability.</span>
          </div>
        )}

        <dl className="mt-5 divide-y divide-ink-100 border-t border-ink-100 text-[13px]">
          <DetailRow
            label="Recipient / Destination"
            value={
              <span>
                {destinationName}
                {tx.recipient?.type === 'beneficiary' && (tx.recipient.bankName || tx.recipient.maskedAccountNumber) && (
                  <span className="mt-0.5 block text-[11px] font-normal text-ink-500">
                    {tx.recipient.bankName || ''}
                    {tx.recipient.maskedAccountNumber ? ` · ${tx.recipient.maskedAccountNumber}` : ''}
                  </span>
                )}
              </span>
            }
          />
          <DetailRow label="Destination Type" value={destinationType} />
          <DetailRow label="Timestamp" value={formatDateTime(tx.createdAt)} />
          {tx.category?.name && <DetailRow label="Category" value={tx.category.name} />}
          <DetailRow label="Reference" value={<span className="tabular-nums">{tx.reference}</span>} />
          <DetailRow label="Transaction Type" value={transactionTypeLabel(tx.type)} />
          <DetailRow label="Source" value="PaySplit Salary Account" />
          <DetailRow label="Status" value={<StatusBadge status={tx.status} icon={false} />} />
          <DetailRow label="Amount" value={<span className="font-semibold tabular-nums">{formatMoney(tx.amount, currency)}</span>} />
          <DetailRow label="Fee" value={<span className="tabular-nums">{formatMoney(tx.fee || 0, currency)}</span>} />
          {tx.settlementReference && (
            <DetailRow
              label="Settlement Reference"
              value={
                <span className="tabular-nums">
                  {/^ref[:\s]/i.test(tx.settlementReference) ? tx.settlementReference : `Ref: ${tx.settlementReference}`}
                </span>
              }
            />
          )}
          {tx.providerReference && (
            <DetailRow label="Payment Provider Reference" value={<span className="break-all tabular-nums">{tx.providerReference}</span>} />
          )}
          {tx.splitRuleId && (
            <DetailRow
              label="Related Split Rule"
              value={
                <Link to={`/app/split-rules/${tx.splitRuleId}/edit`} className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline">
                  <Split className="size-3.5" aria-hidden="true" /> View rule
                </Link>
              }
            />
          )}
          {tx.completedAt && <DetailRow label={isSuccess ? 'Completed At' : 'Last Updated'} value={formatDateTime(tx.completedAt)} />}
          {tx.failureReason && <DetailRow label="Failure Reason" value={<span className="text-danger-700">{tx.failureReason}</span>} />}
        </dl>
      </article>

      <p className="mt-4 px-1 text-center text-[11px] leading-5 text-ink-400">
        This record reflects the authoritative transaction entry. Internal wallet allocations are not new income — only salary credits count as incoming salary.
      </p>
    </>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-ink-500">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium text-ink-900">{value}</dd>
    </div>
  );
}

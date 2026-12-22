// Shared UI helpers: status badges, transaction icons, amount text, KYC gate, rule value labels.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCcw,
  ShieldAlert,
  Split,
  Users,
  Wallet as WalletIcon,
  Percent,
  Banknote,
  Landmark,
} from 'lucide-react';
import { Badge } from './ui/Badge';
import { cn } from '../lib/cn';
import { formatMoney, titleCase, transactionStatusTone, transactionTypeLabel, type Tone } from '../lib/format';
import type { Transaction } from '../lib/types';

const STATUS_TEXT: Record<string, string> = {
  success: 'Successful',
  completed: 'Completed',
  pending: 'Pending',
  processing: 'Processing',
  retrying: 'Retrying',
  failed: 'Failed',
  reversed: 'Reversed',
  partially_completed: 'Partially completed',
  partial: 'Partially completed',
  active: 'Active',
  paused: 'Paused',
  skipped: 'Skipped',
  insufficient_funds: 'Skipped — insufficient funds',
};

/** Map a status value to a human-readable label. */
export function statusLabel(status?: string | null): string {
  if (!status) return 'Unknown';
  return STATUS_TEXT[status] || titleCase(status);
}

/** Badge showing a transaction/status label with appropriate tone. */
export function StatusBadge({ status, className, icon = true }: { status?: string | null; className?: string; icon?: boolean }) {
  const tone: Tone =
    status === 'partially_completed' || status === 'partial'
      ? 'warning'
      : status === 'skipped' || status === 'insufficient_funds'
        ? 'warning'
        : transactionStatusTone(status);
  return (
    <Badge tone={tone} icon={icon} className={className}>
      {statusLabel(status)}
    </Badge>
  );
}

/** Icon for a transaction type based on type and direction. */
export function TransactionTypeIcon({ type, direction, className }: { type: string; direction?: string; className?: string }) {
  const common = cn('size-[18px]', className);
  if (type === 'salary_credit') return <ArrowDownLeft className={cn(common, 'text-success-600')} aria-hidden="true" />;
  if (type === 'wallet_allocation') return <WalletIcon className={cn(common, 'text-brand-600')} aria-hidden="true" />;
  if (type === 'wallet_withdrawal') return <Landmark className={cn(common, 'text-warn-600')} aria-hidden="true" />;
  if (type === 'beneficiary_transfer' || type === 'transfer') return <Users className={cn(common, 'text-violet-600')} aria-hidden="true" />;
  if (type === 'fee') return <Percent className={cn(common, 'text-ink-500')} aria-hidden="true" />;
  if (type === 'refund' || type === 'reversal' || type === 'reversed') return <RefreshCcw className={cn(common, 'text-ink-500')} aria-hidden="true" />;
  return direction === 'in' ? (
    <ArrowDownLeft className={cn(common, 'text-success-600')} aria-hidden="true" />
  ) : (
    <ArrowUpRight className={cn(common, 'text-ink-500')} aria-hidden="true" />
  );
}

/** Formatted amount text with sign and muted styling for failed/reversed. */
export function AmountText({
  transaction,
  className,
  showSign = true,
}: {
  transaction: Pick<Transaction, 'amount' | 'signedAmount' | 'direction' | 'currency' | 'status'>;
  className?: string;
  showSign?: boolean;
}) {
  const incoming = transaction.direction === 'in';
  const muted = transaction.status === 'failed' || transaction.status === 'reversed';
  return (
    <span
      className={cn(
        'tabular-nums font-semibold',
        incoming ? 'text-success-700' : 'text-ink-900',
        muted && 'text-ink-400 line-through decoration-ink-300',
        className,
      )}
    >
      {showSign && (incoming ? '+' : '−')}
      {formatMoney(transaction.amount, transaction.currency || 'NGN')}
    </span>
  );
}

/** KYC verification prompt card linking to the KYC page. */
export function KycGate({
  title = 'Verify your identity to unlock this',
  description = 'Identity verification (KYC) is required before you can move money, add beneficiaries or run a split. It takes about 2 minutes.',
  onAction,
  className,
  compact = false,
}: {
  title?: string;
  description?: ReactNode;
  onAction?: () => void;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 rounded-2xl border border-warn-500/25 bg-warn-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-warn-600 shadow-sm">
          <ShieldAlert className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-warn-700">{title}</p>
          {!compact && <p className="mt-0.5 text-[13px] leading-5 text-warn-700/85">{description}</p>}
        </div>
      </div>
      <Link
        to="/app/kyc"
        onClick={onAction}
        className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-warn-600 px-4 text-[13px] font-medium text-white transition hover:bg-warn-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warn-500/25"
      >
        Complete verification
      </Link>
    </div>
  );
}

/** Display a split rule value (percentage or fixed amount). */
export function RuleValue({
  method,
  displayValue,
  amount,
  currency = 'NGN',
  className,
}: {
  method: string;
  displayValue?: string;
  amount?: number;
  currency?: string;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-semibold text-ink-900', className)}>
      {method === 'percentage' ? (
        <Percent className="size-3.5 text-brand-600" aria-hidden="true" />
      ) : (
        <Banknote className="size-3.5 text-brand-600" aria-hidden="true" />
      )}
      {displayValue || (method === 'percentage' ? '—' : formatMoney(amount, currency))}
    </span>
  );
}

/** Label for a split rule method (percentage vs fixed). */
export function SplitRuleTypeLabel({ method }: { method: string }) {
  return <>{method === 'percentage' ? 'Percentage' : 'Fixed amount'}</>;
}

/** Section heading with optional description and action. */
export function SectionTitle({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-4 flex items-center justify-between gap-3', className)}>
      <div>
        <h2 className="text-base font-semibold tracking-[-0.01em] text-ink-900">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Split icon used in navigation. */
export function SplitIcon() {
  return <Split className="size-5" aria-hidden="true" />;
}

export { transactionTypeLabel };
export type { Transaction };

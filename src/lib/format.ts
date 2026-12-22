// Date/time and money formatting helpers. All money is in minor units (kobo) unless noted.

const LAGOS_TZ = 'Africa/Lagos';

/** Format a kobo amount as currency (NGN by default). */
export function formatMoney(
  minorUnits: number | null | undefined,
  currency = 'NGN',
  options: { compact?: boolean; signed?: boolean; decimals?: boolean } = {},
): string {
  const value = (minorUnits ?? 0) / 100;
  const { compact = false, signed = false, decimals = true } = options;
  try {
    const formatter = new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currency || 'NGN',
      notation: compact ? 'compact' : 'standard',
      maximumFractionDigits: compact ? 1 : decimals ? 2 : 0,
      minimumFractionDigits: compact ? 0 : decimals ? 2 : 0,
    });
    const formatted = formatter.format(Math.abs(value));
    if (signed) return `${value < 0 ? '−' : '+'}${formatted}`;
    return value < 0 ? `−${formatted}` : formatted;
  } catch {
    const formatted = new Intl.NumberFormat('en-NG', {
      maximumFractionDigits: decimals ? 2 : 0,
      minimumFractionDigits: decimals ? 2 : 0,
    }).format(Math.abs(value));
    return `${value < 0 ? '−' : ''}₦${formatted}`;
  }
}

/** Parse a user-typed naira amount (e.g. "150,000.50") into integer kobo. Returns null when invalid. */
export function parseNairaToKobo(input: string): number | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.replace(/[₦,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  const kobo = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (!Number.isFinite(kobo) || kobo <= 0 || kobo > Number.MAX_SAFE_INTEGER) return null;
  return Math.round(kobo);
}

/** Format a kobo amount for an editable input (no currency symbol, no trailing .00). */
export function koboToInput(minorUnits: number | null | undefined): string {
  if (minorUnits === null || minorUnits === undefined) return '';
  const value = minorUnits / 100;
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

/** Format a number string with thousand separators while typing. */
export function formatNumber(input: string | number): string {
  const raw = String(input).replace(/[^\d.]/g, '');
  const [whole, ...rest] = raw.split('.');
  const fractional = rest.join('').slice(0, 2);
  const wholeFormatted = whole ? Number(whole).toLocaleString('en-NG') : '';
  return rest.length ? `${wholeFormatted}.${fractional}` : wholeFormatted;
}

/** Format an ISO date in the Lagos timezone. */
export function formatDate(iso: string | null | undefined, style: 'short' | 'medium' | 'long' | 'day' = 'medium'): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const opts: Intl.DateTimeFormatOptions =
    style === 'short'
      ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: LAGOS_TZ }
      : style === 'long'
        ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: LAGOS_TZ }
        : style === 'day'
          ? { day: 'numeric', month: 'long', timeZone: LAGOS_TZ }
          : { day: 'numeric', month: 'short', year: 'numeric', timeZone: LAGOS_TZ };
  try {
    return new Intl.DateTimeFormat('en-GB', opts).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

/** Format an ISO date and time in the Lagos timezone. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: LAGOS_TZ,
      timeZoneName: 'short',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

/** Format an ISO date as a relative "Xm ago" string. */
export function formatTimeAgo(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  if (Number.isNaN(diff)) return '—';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso, 'short');
}

/** Derive two-letter initials from first and last name. */
export function getInitials(first?: string | null, last?: string | null): string {
  const a = (first || '').trim().charAt(0);
  const b = (last || '').trim().charAt(0);
  return `${a}${b}`.toUpperCase() || 'U';
}

/** Derive two-letter initials from a full name. */
export function initialsFromName(name?: string | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.charAt(0) ?? ''}${parts[1]?.charAt(0) ?? ''}`.toUpperCase() || 'U';
}

/** Convert snake/camel-ish values to Title Case. */
export function titleCase(value?: string | null): string {
  if (!value) return '';
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

const KYC_LABELS: Record<string, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  pending: 'Pending review',
  pending_review: 'Pending review',
  action_required: 'Action required',
  approved: 'Approved',
  verified: 'Verified',
  rejected: 'Rejected',
  failed: 'Failed',
  re_verification_required: 'Re-verification required',
  reverification_required: 'Re-verification required',
};

/** Human-readable label for a KYC status value. */
export function kycStatusLabel(status?: string | null): string {
  if (!status) return 'Not started';
  return KYC_LABELS[status] || titleCase(status);
}

/** Tone. */
export type Tone = 'success' | 'pending' | 'danger' | 'neutral' | 'info' | 'warning';

/** Map a transaction status to a UI tone. */
export function transactionStatusTone(status?: string | null): Tone {
  switch (status) {
    case 'success':
    case 'completed':
    case 'approved':
    case 'active':
      return 'success';
    case 'pending':
    case 'processing':
    case 'retrying':
    case 'in_progress':
      return 'pending';
    case 'failed':
    case 'reversed':
    case 'rejected':
      return 'danger';
    case 'partially_completed':
    case 'partial':
      return 'warning';
    default:
      return 'neutral';
  }
}

/** T R A N S A C T I O N_ T Y P E_ L A B E L S. */
export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  salary_credit: 'Salary received',
  wallet_allocation: 'Wallet allocation',
  wallet_withdrawal: 'Wallet to salary account',
  beneficiary_transfer: 'Beneficiary transfer',
  transfer: 'Transfer',
  fee: 'Fee',
  refund: 'Refund',
  reversal: 'Reversal',
};

/** Human-readable label for a transaction type. */
export function transactionTypeLabel(type?: string | null): string {
  if (!type) return 'Transaction';
  return TRANSACTION_TYPE_LABELS[type] || titleCase(type);
}

/** Today's date in YYYY-MM-DD for date inputs. */
export function todayInputDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Compute the from/to item range for a paginated list. */
export function pageRange(page: number, limit: number, total: number): { from: number; to: number } {
  if (total === 0) return { from: 0, to: 0 };
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return { from, to };
}

/** Ordinal suffix for a day number (1st, 2nd, 3rd...). */
export function ordinal(day: number): string {
  const rem100 = day % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

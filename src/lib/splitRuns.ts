// Normalization and helpers for split run data.
import type { SplitRun, SplitRunAllocation, Transaction } from './types';

/** Normalized Run Item. */
export interface NormalizedRunItem {
  id: string;
  ruleId?: string;
  name: string;
  destinationType: string;
  color: string;
  method?: string;
  value?: number;
  displayValue?: string;
  priority?: number;
  requestedAmount: number;
  allocatedAmount: number;
  status: string;
  reason: string | null;
  reference?: string | null;
  transactionId?: string | null;
}

/** Normalized Run. */
export interface NormalizedRun {
  id: string;
  reference: string;
  status: string;
  triggerLabel: string;
  createdAt: string;
  completedAt: string | null;
  salaryAmount: number | null;
  toWallets: number;
  toBeneficiaries: number;
  totalAllocated: number;
  remaining: number | null;
  items: NormalizedRunItem[];
  skipped: NormalizedRunItem[];
}

// Coerce the first finite number from a list of candidate values.
function num(...values: unknown[]): number | null {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return null;
}

// Coerce the first non-empty string from a list of candidate values.
function str(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

// Map a raw allocation entry into the normalized item shape.
function mapItem(raw: SplitRunAllocation, fallbackIndex: number): NormalizedRunItem {
  const requested = num(raw.requestedAmount, raw.amount, raw.actualAmount, raw.allocatedAmount) ?? 0;
  const allocated = num(raw.allocatedAmount, raw.actualAmount, raw.status === 'success' ? raw.amount : undefined, raw.status === 'success' ? requested : undefined) ?? 0;
  const dest = raw.destination || {};
  return {
    id: str(raw.id, raw.ruleId, raw.reference) || `item-${fallbackIndex}`,
    ruleId: str(raw.ruleId, raw.id) || undefined,
    name: str(raw.ruleName, raw.name, dest.name, dest.label) || 'Rule',
    destinationType: str(raw.destinationType, dest.type) || 'wallet',
    color: str(dest.color) || '#33A7F5',
    method: str(raw.method) || undefined,
    value: num(raw.value) ?? undefined,
    displayValue: str(raw.displayValue) || undefined,
    priority: num(raw.priority) ?? undefined,
    requestedAmount: requested,
    allocatedAmount: allocated,
    status: str(raw.status) || 'pending',
    reason: str(raw.reason) || null,
    reference: str(raw.reference) || null,
    transactionId: str(raw.transactionId) || null,
  };
}

// Map a transaction into a normalized run item (fallback when no allocations).
function mapTransaction(tx: Transaction, index: number): NormalizedRunItem {
  const success = tx.status === 'success' || tx.status === 'completed';
  return {
    id: str(tx.id, tx.reference) || `tx-${index}`,
    name: str(tx.destination?.name, tx.title) || 'Allocation',
    destinationType: str(tx.destination?.type) || (tx.type === 'wallet_allocation' ? 'wallet' : 'beneficiary'),
    color: '#33A7F5',
    requestedAmount: tx.amount,
    allocatedAmount: success ? tx.amount : 0,
    status: tx.status || 'pending',
    reason: str(tx.failureReason) || null,
    reference: str(tx.reference) || null,
    transactionId: str(tx.id) || null,
  };
}

/** Normalises the different run shapes the API may return into one view model. */
export function normalizeRun(input: SplitRun | (Record<string, unknown> & { id?: string })): NormalizedRun {
  const raw = input as Record<string, unknown>;
  const inner = (raw.run && typeof raw.run === 'object' ? raw.run : raw) as Record<string, unknown>;
  const merged: Record<string, unknown> = {
    ...raw,
    ...inner,
    transactions: inner.transactions ?? raw.transactions,
    skipped: (inner.skipped ?? raw.skipped) as unknown,
  };

  const txList = Array.isArray(merged.transactions) ? (merged.transactions as Transaction[]) : [];
  const rawAllocations =
    (Array.isArray(merged.allocations) && (merged.allocations as SplitRunAllocation[])) ||
    (Array.isArray(merged.items) && (merged.items as SplitRunAllocation[])) ||
    (Array.isArray(merged.rules) && (merged.rules as SplitRunAllocation[])) ||
    (Array.isArray(merged.details) && (merged.details as SplitRunAllocation[])) ||
    [];
  const rawSkipped = Array.isArray(merged.skipped) ? (merged.skipped as SplitRunAllocation[]) : [];

  let items: NormalizedRunItem[] = rawAllocations.map((item, i) => mapItem(item, i));
  if (items.length === 0 && txList.length > 0 && rawSkipped.length === 0) {
    items = txList.map((tx, i) => mapTransaction(tx, i));
  }
  const skipped: NormalizedRunItem[] = rawSkipped.map((item, i) => {
    const mapped = mapItem(item, i);
    return { ...mapped, status: mapped.status === 'pending' ? 'skipped' : mapped.status, allocatedAmount: 0 };
  });
  // Some APIs put skipped entries inline among allocation items.
  const inlineSkipped = items.filter((i) => i.status === 'skipped' || i.status === 'insufficient_funds');
  if (inlineSkipped.length && skipped.length === 0) {
    skipped.push(...inlineSkipped);
    items = items.filter((i) => i.status !== 'skipped' && i.status !== 'insufficient_funds');
  }

  const salaryAmount = num(merged.salaryAmount, merged.amount, merged.incomeAmount, merged.salary);
  const toWallets = num(merged.toWallets, merged.totalToWallets);
  const toBeneficiaries = num(merged.toBeneficiaries, merged.totalToBeneficiaries);
  const totalAllocatedField = num(merged.totalAllocated, merged.allocatedAmount, merged.totalAllocatedAmount);
  const remainingField = num(merged.remaining, merged.remainingSalary, merged.remainingAmount);

  const successful = items.filter((i) => i.status === 'success' || i.status === 'completed');
  const sumSuccess = successful.reduce((s, i) => s + (i.allocatedAmount || i.requestedAmount), 0);
  const sumWallets = successful.filter((i) => i.destinationType === 'wallet').reduce((s, i) => s + (i.allocatedAmount || i.requestedAmount), 0);
  const sumBeneficiaries = sumSuccess - sumWallets;

  const totalAllocated = totalAllocatedField ?? (sumSuccess || (toWallets ?? 0) + (toBeneficiaries ?? 0));
  const finalWallets = toWallets ?? sumWallets;
  const finalBeneficiaries = toBeneficiaries ?? sumBeneficiaries;
  const remaining = remainingField ?? (salaryAmount !== null ? Math.max(0, salaryAmount - totalAllocated) : null);

  const status = str(merged.status, merged.overallStatus, merged.result) || deriveStatus(items, skipped);

  return {
    id: str(merged.id) || '',
    reference: str(merged.reference, merged.runReference) || '—',
    status,
    triggerLabel: triggerLabel(merged),
    createdAt: str(merged.createdAt, merged.executedAt, merged.completedAt) || new Date().toISOString(),
    completedAt: str(merged.completedAt) || null,
    salaryAmount,
    toWallets: finalWallets,
    toBeneficiaries: finalBeneficiaries,
    totalAllocated,
    remaining,
    items,
    skipped,
  };
}

// Derive an overall run status from its items and skipped entries.
function deriveStatus(items: NormalizedRunItem[], skipped: NormalizedRunItem[]): string {
  const success = items.filter((i) => i.status === 'success' || i.status === 'completed').length;
  const pending = items.filter((i) => ['pending', 'processing', 'retrying'].includes(i.status)).length;
  const failed = items.filter((i) => ['failed', 'reversed'].includes(i.status)).length;
  if (success === 0 && pending > 0) return 'pending';
  if (success > 0 && (failed > 0 || skipped.length > 0)) return 'partially_completed';
  if (success === 0 && (failed > 0 || skipped.length > 0)) return 'failed';
  if (success > 0 && pending > 0) return 'processing';
  if (success > 0) return 'success';
  return 'pending';
}

// Derive a human trigger label from raw run metadata.
function triggerLabel(raw: Record<string, unknown>): string {
  const value = (
    str(raw.trigger, raw.source, raw.type, raw.mode, raw.kind, raw.executionType) ||
    (raw.isManual === true ? 'manual' : raw.automatic === true ? 'automatic' : '')
  ).toLowerCase();
  if (value.includes('manual') || value.includes('run_now') || value.includes('runnow')) return 'Manual · Run Now';
  if (value.includes('auto') || value.includes('schedul')) return 'Automatic';
  return 'Split run';
}

// Map a run status to a UI tone.
export function runStatusTone(status: string): 'success' | 'pending' | 'danger' | 'warning' | 'neutral' {
  switch (status) {
    case 'success':
    case 'completed':
      return 'success';
    case 'partially_completed':
    case 'partial':
      return 'warning';
    case 'failed':
      return 'danger';
    case 'pending':
    case 'processing':
      return 'pending';
    default:
      return 'neutral';
  }
}

// Human-readable label for a run status.
export function runStatusLabel(status: string): string {
  switch (status) {
    case 'success':
    case 'completed':
      return 'Successful';
    case 'partially_completed':
    case 'partial':
      return 'Partially completed';
    case 'failed':
      return 'Failed';
    case 'pending':
      return 'Pending';
    case 'processing':
      return 'Processing';
    default:
      return status ? status.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Split run';
  }
}

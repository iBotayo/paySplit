// Run Now modal: preview active rules and execute a split run.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, ListChecks, PlayCircle, TriangleAlert } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { formatMoney, formatTimeAgo } from '../lib/format';
import type { Income, Paged, RuleSummary, SplitRule, SplitRun } from '../lib/types';
import { normalizeRun, runStatusLabel, runStatusTone } from '../lib/splitRuns';
import { Modal } from './ui/Modal';
import { Button, ButtonLink } from './ui/Button';
import { Badge } from './ui/Badge';
import { EmptyState, ErrorState, Skeleton } from './ui/States';
import { KycGate, statusLabel } from './common';
import { useAuth } from '../lib/auth';

/** Modal to preview and run active split rules now. */
export function RunNowModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { kycApproved, user } = useAuth();
  const kycOk = kycApproved || user?.kycStatus === 'approved';
  const [result, setResult] = useState<SplitRun | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rulesQuery = useQuery({
    queryKey: ['split-rules', 'active-for-run'],
    queryFn: () => api<Paged<SplitRule>>('/split-rules', { query: { status: 'active', limit: 100 } }),
    enabled: open && kycOk,
  });
  const summaryQuery = useQuery({
    queryKey: ['split-rules', 'summary'],
    queryFn: () => api<RuleSummary>('/split-rules/summary'),
    enabled: open && kycOk,
  });
  const incomeQuery = useQuery({
    queryKey: ['income'],
    queryFn: () => api<{ income: Income | null }>('/setup/income'),
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      setResult(null);
      setError(null);
    }
  }, [open]);

  const runMutation = useMutation({
    mutationFn: () => api<SplitRun>('/split-runs', { method: 'POST' }),
    onSuccess: async (res) => {
      setResult(res);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['split-runs'] }),
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['salary-account'] }),
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['beneficiaries'] }),
        queryClient.invalidateQueries({ queryKey: ['split-rules'] }),
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      ]);
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const activeRules = rulesQuery.data?.data ?? [];
  const baseline = incomeQuery.data?.income?.monthlyAmount ?? summaryQuery.data?.baselineSalary ?? null;
  const totalPlanned = activeRules.reduce((sum, rule) => {
    if (typeof rule.plannedAmount === 'number') return sum + rule.plannedAmount;
    if (rule.method === 'percentage' && baseline) return sum + Math.round((baseline * rule.value) / 100);
    return sum + (rule.method === 'fixed' ? rule.value : 0);
  }, 0);

  const normalized = result ? normalizeRun(result) : null;

  return (
    <Modal
      open={open}
      onClose={() => (!runMutation.isPending ? onClose() : undefined)}
      title={result ? 'Split run result' : 'Run Now'}
      description={
        result
          ? undefined
          : 'Run your active rules now against eligible salary funds in your salary account. Funds already allocated are never split twice.'
      }
      size="lg"
      footer={
        result ? (
          <>
            {normalized?.id && (
              <ButtonLink to={`/app/split-runs/${normalized.id}`} variant="secondary" onClick={onClose}>
                View run details
              </ButtonLink>
            )}
            <Button onClick={onClose}>Done</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={runMutation.isPending}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setError(null);
                runMutation.mutate();
              }}
              loading={runMutation.isPending}
              disabled={!kycOk || rulesQuery.isLoading || activeRules.length === 0}
              leftIcon={<PlayCircle className="size-4" />}
            >
              {runMutation.isPending ? 'Running your split…' : 'Confirm & run split'}
            </Button>
          </>
        )
      }
    >
      {result && normalized ? (
        <RunResultView run={normalized} />
      ) : (
        <div className="space-y-4">
          {!kycOk ? (
            <KycGate
              title="Verify your identity to run a split"
              description="Run Now moves real funds from your salary account. Complete identity verification to unlock it."
              compact
            />
          ) : (
            <>
              {error && (
                <div className="rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
                  {error}
                </div>
              )}

              {rulesQuery.isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : rulesQuery.isError ? (
                <ErrorState error={rulesQuery.error} onRetry={() => rulesQuery.refetch()} compact />
              ) : activeRules.length === 0 ? (
                <EmptyState
                  icon={<ListChecks className="size-6" />}
                  title="No active rules to run"
                  description="Create or activate at least one split rule, then come back to run your split."
                  action={
                    <ButtonLink to="/app/split-rules/new" onClick={onClose} size="sm">
                      Create a split rule
                    </ButtonLink>
                  }
                />
              ) : (
                <>
                  <div className="overflow-hidden rounded-xl border border-ink-200">
                    <table className="w-full text-left">
                      <thead className="bg-ink-50">
                        <tr>
                          <th className="table-th">Priority</th>
                          <th className="table-th">Rule</th>
                          <th className="table-th hidden sm:table-cell">Allocation</th>
                          <th className="table-th text-right">Expected</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink-100">
                        {[...activeRules]
                          .sort((a, b) => a.priority - b.priority || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                          .map((rule) => {
                            const planned =
                              typeof rule.plannedAmount === 'number'
                                ? rule.plannedAmount
                                : rule.method === 'percentage' && baseline
                                  ? Math.round((baseline * rule.value) / 100)
                                  : rule.method === 'fixed'
                                    ? rule.value
                                    : 0;
                            return (
                              <tr key={rule.id}>
                                <td className="table-td font-semibold text-ink-900">#{rule.priority}</td>
                                <td className="table-td">
                                  <p className="font-medium text-ink-900">{rule.name}</p>
                                  <p className="mt-0.5 text-xs text-ink-500">
                                    {rule.destination?.name} · {rule.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary'}
                                  </p>
                                </td>
                                <td className="table-td hidden sm:table-cell">{rule.displayValue}</td>
                                <td className="table-td text-right font-semibold tabular-nums text-ink-900">{formatMoney(planned)}</td>
                              </tr>
                            );
                          })}
                      </tbody>
                      <tfoot className="bg-ink-50">
                        <tr>
                          <td className="table-td font-medium text-ink-600" colSpan={3}>
                            Total expected allocation
                          </td>
                          <td className="table-td text-right font-semibold tabular-nums text-ink-900">{formatMoney(totalPlanned)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <p className="flex items-start gap-2 text-[13px] leading-5 text-ink-500">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn-500" aria-hidden="true" />
                    Rules run from priority 1 upward. If the available salary cannot cover a rule in full, that rule is skipped — never partly paid — and later rules continue with what remains.
                  </p>
                </>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

// Result view shown after a run completes.
function RunResultView({ run }: { run: ReturnType<typeof normalizeRun> }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-ink-200 bg-ink-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{run.triggerLabel} · {formatTimeAgo(run.createdAt)}</p>
          <p className="mt-1 text-xl font-semibold tracking-[-0.01em] text-ink-900">
            {run.totalAllocated > 0 ? formatMoney(run.totalAllocated) : formatMoney(0)} allocated
          </p>
          {run.salaryAmount !== null && (
            <p className="mt-0.5 text-[13px] text-ink-500">
              From {formatMoney(run.salaryAmount)} available salary
              {run.remaining !== null ? ` · ${formatMoney(run.remaining)} stays in your salary account` : ''}
            </p>
          )}
        </div>
        <Badge tone={runStatusTone(run.status)} icon className="self-start sm:self-center">
          {runStatusLabel(run.status)}
        </Badge>
      </div>

      {run.items.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold text-ink-900">Rule breakdown</p>
          <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-200">
            {run.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-900">{item.name}</p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    Requested {formatMoney(item.requestedAmount)}
                    {item.destinationType === 'wallet' ? ' · Wallet' : ' · Beneficiary'}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-sm font-semibold tabular-nums text-ink-900">{formatMoney(item.allocatedAmount || item.requestedAmount)}</span>
                  <Badge tone={item.status === 'success' || item.status === 'completed' ? 'success' : item.status === 'pending' || item.status === 'processing' || item.status === 'retrying' ? 'pending' : item.status === 'failed' ? 'danger' : 'warning'} dot>
                    {item.status === 'retrying' ? 'Retrying' : statusLabel(item.status)}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {run.skipped.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-warn-700">
            <TriangleAlert className="size-4" aria-hidden="true" /> Skipped rules ({run.skipped.length})
          </p>
          <ul className="space-y-2">
            {run.skipped.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-warn-700">{item.name}</p>
                  <p className="mt-0.5 text-xs leading-5 text-warn-700/85">
                    {item.reason || 'Skipped — insufficient funds. Requested ' + formatMoney(item.requestedAmount) + '.'}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-warn-700">{formatMoney(item.requestedAmount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {run.status === 'success' && run.skipped.length === 0 && (
        <div className="flex items-center gap-2.5 rounded-xl bg-success-50 px-4 py-3 text-[13px] font-medium text-success-700">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> All active rules completed successfully.
        </div>
      )}

      <Link to="/app/transactions" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-600 hover:underline">
        View transaction history <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}


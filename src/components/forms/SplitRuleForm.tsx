// Split rule create/edit form.
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertCircle, AlertTriangle, ArrowRight, Info, Users, Wallet as WalletIcon } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cn } from '../../lib/cn';
import { formatMoney, formatNumber, koboToInput, parseNairaToKobo } from '../../lib/format';
import type { BeneficiaryRow, Income, Paged, RuleSummary, SplitRule, Wallet } from '../../lib/types';
import { Input, Select } from '../ui/Input';
import { Button } from '../ui/Button';
import { KycGate } from '../common';
import { useToast } from '../ui/Toast';

interface DestinationOption {
  id: string;
  name: string;
  balance?: number;
  bankName?: string;
  color?: string;
  existingRuleId?: string;
  existingRuleName?: string;
}

/** Form for creating or editing a split rule. */
export function SplitRuleForm({
  initial,
  preset,
  onSaved,
  onCancel,
  onReconfigure,
  hideActions = false,
  formId,
}: {
  initial?: SplitRule | null;
  preset?: { type: 'wallet' | 'beneficiary'; id: string } | null;
  onSaved?: (rule: SplitRule, intent: 'active' | 'paused') => void;
  onCancel?: () => void;
  onReconfigure?: (ruleId: string) => void;
  hideActions?: boolean;
  formId?: string;
}) {
  const queryClient = useQueryClient();
  const { kycApproved, user, refresh } = useAuth();
  const toast = useToast();
  const kycOk = kycApproved || user?.kycStatus === 'approved';

  const { data: wallets = [] } = useQuery({
    queryKey: ['wallets'],
    queryFn: () => api<Wallet[]>('/wallets'),
    enabled: kycOk,
  });
  const { data: beneficiaries } = useQuery({
    queryKey: ['beneficiaries', 'all'],
    queryFn: () => api<Paged<BeneficiaryRow>>('/beneficiaries', { query: { status: 'all', limit: 100 } }),
    enabled: kycOk,
  });
  const { data: rulesPage } = useQuery({
    queryKey: ['split-rules', 'all'],
    queryFn: () => api<Paged<SplitRule>>('/split-rules', { query: { status: 'all', limit: 100 } }),
    enabled: kycOk,
  });
  const { data: summary } = useQuery({
    queryKey: ['split-rules', 'summary'],
    queryFn: () => api<RuleSummary>('/split-rules/summary'),
    enabled: kycOk,
  });
  const { data: incomeRes } = useQuery({
    queryKey: ['income'],
    queryFn: () => api<{ income: Income | null }>('/setup/income'),
  });

  const rules = rulesPage?.data ?? [];
  const baseline = incomeRes?.income?.monthlyAmount ?? summary?.baselineSalary ?? null;

  const destinationLocked = !!initial;
  const [destType, setDestType] = useState<'wallet' | 'beneficiary'>(
    (initial?.destinationType as 'wallet' | 'beneficiary') || preset?.type || 'wallet',
  );
  const [walletId, setWalletId] = useState(initial?.destinationType === 'wallet' ? initial.destination.id : preset?.type === 'wallet' ? preset.id : '');
  const [beneficiaryId, setBeneficiaryId] = useState(
    initial?.destinationType === 'beneficiary' ? initial.destination.id : preset?.type === 'beneficiary' ? preset.id : '',
  );

  const [name, setName] = useState(initial?.name || '');
  const [method, setMethod] = useState<'fixed' | 'percentage'>((initial?.method as 'fixed' | 'percentage') || 'fixed');
  const [valueInput, setValueInput] = useState(
    initial ? (initial.method === 'percentage' ? String(initial.value) : koboToInput(initial.value)) : '',
  );
  const [priority, setPriority] = useState(() => {
    if (initial?.priority) return String(initial.priority);
    const max = rules.reduce((m, r) => Math.max(m, r.priority || 0), 0);
    return String(Math.min(100, max + 1 || 1));
  });
  const [errors, setErrors] = useState<{
    name?: string;
    destinationType?: string;
    destination?: string;
    method?: string;
    value?: string;
    priority?: string;
    form?: string;
  }>({});
  const [pendingIntent, setPendingIntent] = useState<'active' | 'paused' | null>(null);

  // Default a destination when data arrives and none is selected.
  useEffect(() => {
    if (destinationLocked) return;
    if (destType === 'wallet' && !walletId && wallets.length) setWalletId(wallets[0].id);
    if (destType === 'beneficiary' && !beneficiaryId && (beneficiaries?.data?.length ?? 0) > 0) setBeneficiaryId(beneficiaries!.data[0].id);
  }, [destType, walletId, beneficiaryId, wallets, beneficiaries, destinationLocked]);

  // Keep priority sensible after rules load (for new rules).
  useEffect(() => {
    if (initial) return;
    if (!rules.length) return;
    const max = rules.reduce((m, r) => Math.max(m, r.priority || 0), 0);
    setPriority((current) => (current === String(Math.min(100, max + 1 || 1)) || !current ? String(Math.min(100, max + 1 || 1)) : current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rules.length]);

  const options: DestinationOption[] = useMemo(() => {
    if (destType === 'wallet') {
      return wallets.map((w) => {
        const existing = rules.find((r) => r.id !== initial?.id && r.destinationType === 'wallet' && r.destination?.id === w.id);
        return { id: w.id, name: w.name, balance: w.balance, color: w.accentHex, existingRuleId: existing?.id, existingRuleName: existing?.name };
      });
    }
    return (beneficiaries?.data ?? []).map((b) => {
      const existing = rules.find((r) => r.id !== initial?.id && r.destinationType === 'beneficiary' && r.destination?.id === b.id);
      return { id: b.id, name: `${b.accountName} · ${b.bankName}`, bankName: b.bankName, color: '#8B3DF5', existingRuleId: existing?.id, existingRuleName: existing?.name };
    });
  }, [destType, wallets, beneficiaries, rules, initial?.id]);

  const selectedId = destType === 'wallet' ? walletId : beneficiaryId;
  const selectedOption = options.find((o) => o.id === selectedId);
  const editingRule = initial ? rules.find((r) => r.id === initial.id) ?? initial : null;

  const preview = useMemo(() => {
    const parsedValue = method === 'fixed' ? parseNairaToKobo(valueInput) : null;
    const pct = method === 'percentage' ? Number(valueInput) : null;
    let planned: number | null = null;
    if (method === 'fixed' && parsedValue !== null) planned = parsedValue;
    if (method === 'percentage' && pct !== null && Number.isFinite(pct) && baseline) {
      planned = Math.round((baseline * pct) / 100);
    }
    return { planned, parsedValue, pct };
  }, [method, valueInput, baseline]);

  const otherActiveRules = useMemo(
    () => rules.filter((r) => r.status === 'active' && r.id !== initial?.id),
    [rules, initial?.id],
  );

  const otherActiveTotal = useMemo(() => {
    return otherActiveRules.reduce((sum, r) => {
      if (typeof r.plannedAmount === 'number') return sum + r.plannedAmount;
      if (r.method === 'percentage' && baseline) return sum + Math.round((baseline * r.value) / 100);
      return sum + (r.method === 'fixed' ? r.value : 0);
    }, 0);
  }, [otherActiveRules, baseline]);

  const plannedForThis = preview.planned ?? (initial?.plannedAmount ?? 0);
  const totalIfActive = otherActiveTotal + plannedForThis;
  const overAllocated = baseline !== null && totalIfActive > baseline;
  const overBy = baseline !== null ? totalIfActive - baseline : 0;
  const remainder = baseline !== null ? baseline - totalIfActive : null;

  const mutation = useMutation({
    mutationFn: ({ body }: { body: Record<string, unknown>; intent: 'active' | 'paused' }) =>
      initial
        ? api<SplitRule>(`/split-rules/${initial.id}`, { method: 'PATCH', body })
        : api<SplitRule>('/split-rules', { method: 'POST', body }),
    onSuccess: async (res, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['split-rules'] }),
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['beneficiaries'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['setup'] }),
      ]);
      await refresh();
      const label = vars.intent === 'paused' ? 'Rule saved as paused' : initial ? 'Split rule updated' : 'Split rule activated';
      toast.success(label, 'Your rules run in priority order when your salary is available.');
      onSaved?.(res, vars.intent);
    },
  });

  async function submit(intent: 'active' | 'paused') {
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Give this rule a name, like “Rent savings” or “Mum support”.';
    else if (name.trim().length > 80) next.name = 'Rule name must be 80 characters or fewer.';
    if (!selectedId) next.destination = destType === 'wallet' ? 'Select a wallet destination.' : 'Select a beneficiary destination.';
    else if (selectedOption?.existingRuleId) next.destination = 'duplicate';

    if (method === 'fixed') {
      if (!valueInput.trim()) next.value = 'Enter the fixed amount to allocate.';
      else if (preview.parsedValue === null) next.value = 'Enter a valid amount greater than zero, like 30,000.';
    } else {
      if (!valueInput.trim()) next.value = 'Enter a percentage of your salary.';
      else if (!/^\d+(\.\d{1,2})?$/.test(valueInput.trim())) next.value = 'Use a number up to 2 decimal places, like 12.5.';
      else if (Number(valueInput) <= 0) next.value = 'Percentage must be greater than zero.';
      else if (Number(valueInput) > 100) next.value = 'Percentage cannot be more than 100%.';
    }

    const priorityNum = Number(priority);
    if (!priority.trim()) next.priority = 'Set a priority from 1 to 100.';
    else if (!Number.isInteger(priorityNum) || priorityNum < 1 || priorityNum > 100) next.priority = 'Priority must be a whole number from 1 to 100.';

    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    if (intent === 'active' && overAllocated && !initial) {
      setErrors({
        form: `These active rules would allocate ${formatMoney(totalIfActive)} from a ${formatMoney(baseline)} salary — ${formatMoney(overBy)} too much. Lower an amount or percentage, or save this rule as paused.`,
      });
      return;
    }
    if (intent === 'active' && overAllocated && initial) {
      setErrors({
        form: `With this rule active, your rules would allocate ${formatMoney(totalIfActive)} from a ${formatMoney(baseline)} salary. Lower an amount or percentage, or save as paused.`,
      });
      return;
    }

    setErrors({});
    setPendingIntent(intent);
    const body: Record<string, unknown> = {
      name: name.trim(),
      priority: priorityNum,
      destinationType: destType,
      method,
      value: method === 'fixed' ? (preview.parsedValue as number) : Number(valueInput),
      status: intent,
    };
    if (destType === 'wallet') body.walletId = walletId;
    else body.beneficiaryId = beneficiaryId;
    try {
      await mutation.mutateAsync({ body, intent });
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setPendingIntent(null);
    }
  }

  if (!kycOk) {
    return (
      <div className="space-y-4">
        <KycGate
          title="Identity verification required to create split rules"
          description="You can set up your salary income and wallets now. Once your identity is verified, you can add beneficiaries and activate split rules."
        />
        {onCancel && (
          <div className="flex justify-end">
            <Button variant="secondary" onClick={onCancel}>
              Close
            </Button>
          </div>
        )}
      </div>
    );
  }

  const busy = pendingIntent !== null;
  const noDestinations = destType === 'wallet' ? wallets.length === 0 : (beneficiaries?.data?.length ?? 0) === 0;
  const priorityOptions = Array.from({ length: 100 }, (_, i) => String(i + 1));
  if (priority && !priorityOptions.includes(String(priority))) priorityOptions.unshift(String(priority));

  return (
    <form
      id={formId}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        submit('active');
      }}
      noValidate
      className="space-y-4"
    >
      {errors.form && (
        <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{errors.form}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <Input
          label="Rule Name"
          placeholder="e.g. Payment for rent"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name === 'duplicate' ? undefined : errors.name}
          maxLength={80}
          required
        />
        <Select
          label="Priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          error={errors.priority}
          required
        >
          {priorityOptions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
      </div>

      {/* Destination */}
      <div>
        <p className="label">Destination Type <span className="text-danger-500">*</span></p>
        {destinationLocked && initial ? (
          <div className="flex items-center gap-3 rounded-xl border border-ink-200 bg-ink-50 px-4 py-3">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: initial.destination.color || '#33A7F5' }} aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink-900">{initial.destination.name}</p>
              <p className="text-xs capitalize text-ink-500">
                {initial.destinationType === 'wallet' ? 'PaySplit wallet' : 'Beneficiary transfer'}
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Destination type">
              {(['wallet', 'beneficiary'] as const).map((type) => {
                const active = destType === type;
                const TypeIcon = type === 'wallet' ? WalletIcon : Users;
                return (
                  <button
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setDestType(type);
                      setErrors((prev) => ({ ...prev, destination: undefined, destinationType: undefined }));
                    }}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
                      active
                        ? 'border-ink-900 bg-white ring-1 ring-ink-900'
                        : 'border-ink-200 bg-white hover:border-ink-300',
                    )}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink-50 text-ink-800">
                      <TypeIcon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-ink-900">
                        {type === 'wallet' ? 'Move to Wallet' : 'Send to Beneficiary'}
                      </span>
                      <span className="block truncate text-[11px] text-ink-500">
                        {type === 'wallet' ? 'Automated savings account' : 'Automated money payout'}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'flex size-4 shrink-0 items-center justify-center rounded-full border',
                        active ? 'border-ink-900' : 'border-ink-300',
                      )}
                      aria-hidden="true"
                    >
                      {active && <span className="size-2 rounded-full bg-ink-900" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {noDestinations ? (
              <div className="mt-3 flex flex-col gap-3 rounded-xl border border-ink-200 bg-ink-50 px-4 py-3.5 text-[13px] leading-5 text-ink-600 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  {destType === 'wallet'
                    ? 'You have not created a wallet yet. Create one first, then come back to add its rule.'
                    : 'You have not saved a beneficiary yet. Add one first, then come back to add its rule.'}
                </span>
                <Link
                  to={destType === 'wallet' ? '/app/wallets/new' : '/app/beneficiaries/new'}
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand-600 hover:underline"
                >
                  {destType === 'wallet' ? 'Create a wallet' : 'Add a beneficiary'} <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <>
                <label htmlFor="split-rule-destination" className="label mt-3">
                  <span>{destType === 'wallet' ? 'Select Wallet' : 'Select Beneficiary'}</span>
                  <span className="text-danger-500" aria-hidden="true">
                    *
                  </span>
                </label>
                <select
                  id="split-rule-destination"
                  aria-label="Destination"
                  value={selectedId}
                  onChange={(e) => {
                    if (destType === 'wallet') setWalletId(e.target.value);
                    else setBeneficiaryId(e.target.value);
                    setErrors((prev) => ({ ...prev, destination: undefined }));
                  }}
                  className={cn('input-base cursor-pointer', errors.destination && errors.destination !== 'duplicate' && 'border-danger-500')}
                >
                  <option value="">Select a destination</option>
                  {options.map((option) => (
                    <option key={option.id} value={option.id} disabled={!!option.existingRuleId}>
                      {destType === 'wallet'
                        ? `${option.name} (current bal: ${formatMoney(option.balance ?? 0)})`
                        : option.name}
                      {option.existingRuleId ? ' — already has a rule' : ''}
                    </option>
                  ))}
                </select>
                {errors.destination && errors.destination !== 'duplicate' && (
                  <p className="mt-1.5 text-[13px] text-danger-600" role="alert">
                    {errors.destination}
                  </p>
                )}
                {errors.destination === 'duplicate' && selectedOption?.existingRuleId && (
                  <div className="mt-2 flex flex-col gap-2 rounded-xl border border-warn-500/25 bg-warn-50 px-3.5 py-3 text-[13px] leading-5 text-warn-700 sm:flex-row sm:items-center sm:justify-between">
                    <span>This destination already has a rule (“{selectedOption.existingRuleName}”). Each destination can have only one rule.</span>
                    {onReconfigure ? (
                      <button
                        type="button"
                        onClick={() => onReconfigure(selectedOption.existingRuleId as string)}
                        className="shrink-0 font-semibold underline underline-offset-2"
                      >
                        Reconfigure that rule
                      </button>
                    ) : (
                      <Link to={`/app/split-rules/${selectedOption.existingRuleId}/edit`} className="shrink-0 font-semibold underline underline-offset-2">
                        Reconfigure that rule
                      </Link>
                    )}
                  </div>
                )}
                <p className="mt-1.5 text-[13px] text-ink-500">
                  Each {destType === 'wallet' ? 'wallet' : 'beneficiary'} can have one rule. Want to give to this {destType} twice? Combine it into one rule.
                </p>
              </>
            )}
          </>
        )}
      </div>

      {/* Allocation */}
      <div>
        <p className="label">Allocation Method &amp; Value <span className="text-danger-500" aria-hidden="true">*</span></p>
        <div className="inline-flex rounded-full bg-ink-100 p-1" role="radiogroup" aria-label="Allocation method">
          {(
            [
              { key: 'fixed', label: 'Fix Amount (₦)' },
              { key: 'percentage', label: 'Percentage (%)' },
            ] as const
          ).map((item) => {
            const active = method === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  if (method === item.key) return;
                  setMethod(item.key);
                  setValueInput('');
                }}
                className={cn(
                  'flex h-8 items-center justify-center rounded-full px-4 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
                  active ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          <Input
            aria-label={method === 'fixed' ? 'Amount' : 'Percentage of salary'}
            inputMode="decimal"
            placeholder={method === 'fixed' ? 'e.g. ₦30,000' : 'e.g. 12.5'}
            value={valueInput}
            onChange={(e) => {
              if (method === 'fixed') setValueInput(formatNumber(e.target.value));
              else setValueInput(e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 6));
            }}
            error={errors.value}
            hint={
              method === 'percentage'
                ? `Calculated from your original confirmed salary, not what is left after other rules.${
                    preview.planned !== null && baseline ? ` ${valueInput}% of ${formatMoney(baseline)} = ${formatMoney(preview.planned)}.` : ''
                  }`
                : 'Paid only when the full amount is available at the rule’s turn.'
            }
            required
          />
        </div>
      </div>

      {/* Allocation summary */}
      <div className="space-y-2.5">
        {overAllocated && baseline !== null ? (
          <div className="flex items-start gap-2 rounded-xl border border-danger-500/20 bg-danger-50 px-3.5 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              These rules would allocate <span className="font-semibold">{formatMoney(totalIfActive)}</span> from your {formatMoney(baseline)} salary — over by{' '}
              <span className="font-semibold">{formatMoney(overBy)}</span>. An active rule cannot exceed your salary — reduce an amount, or save this rule as paused.
            </span>
          </div>
        ) : (
          baseline !== null &&
          plannedForThis > 0 && (
            <p className="flex items-start gap-2 text-[13px] leading-5 text-ink-500">
              <Info className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" />
              <span>
                {method === 'fixed' && preview.planned !== null && (
                  <>This rule will allocate <span className="font-medium text-ink-800">{formatMoney(preview.planned)}</span> each cycle. </>
                )}
                Total active allocation: <span className="font-medium text-ink-800">{formatMoney(totalIfActive)}</span> of {formatMoney(baseline)} ·{' '}
                <span className="font-medium text-success-700">{formatMoney(remainder ?? 0)}</span> left in salary account.
              </span>
            </p>
          )
        )}
      </div>

      {editingRule && editingRule.status === 'paused' && (
        <p className="text-[13px] text-ink-500">This rule is currently paused and will not run until you activate it.</p>
      )}

      {!hideActions && (
        <div className="space-y-3 pt-1">
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={pendingIntent === 'active'}
            disabled={(busy && pendingIntent !== 'active') || noDestinations}
          >
            {pendingIntent === 'active' ? 'Saving…' : initial ? (initial.status === 'active' ? 'Save Changes' : 'Save & Activate') : 'Activate Split Rule'}
          </Button>
          <div className="flex items-center justify-between gap-3">
            {onCancel ? (
              <Button variant="ghost" size="sm" onClick={onCancel} disabled={busy} type="button">
                Cancel
              </Button>
            ) : (
              <span />
            )}
            <Button
              variant="secondary"
              size="sm"
              type="button"
              onClick={() => submit('paused')}
              loading={pendingIntent === 'paused'}
              disabled={(busy && pendingIntent !== 'paused') || noDestinations}
            >
              {pendingIntent === 'paused' ? 'Saving…' : 'Save as paused'}
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}

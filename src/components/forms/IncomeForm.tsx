// Income (salary source) form.
import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CalendarDays } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatMoney, formatNumber, koboToInput, parseNairaToKobo } from '../../lib/format';
import type { Income, SetupIncomeResponse } from '../../lib/types';
import { Input, Select } from '../ui/Input';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';

/** Form for setting salary income details. */
export function IncomeForm({
  initial,
  onSaved,
  onCancel,
  submitLabel = 'Save salary income',
  hideActions = false,
  formId,
}: {
  initial?: Income | null;
  onSaved?: (income: Income | null) => void;
  onCancel?: () => void;
  submitLabel?: string;
  hideActions?: boolean;
  formId?: string;
}) {
  const queryClient = useQueryClient();
  const { refresh } = useAuth();
  const toast = useToast();
  const [employerName, setEmployerName] = useState(initial?.employerName || '');
  const [amount, setAmount] = useState(koboToInput(initial?.monthlyAmount));
  const [paydayDay, setPaydayDay] = useState(String(initial?.paydayDay || 28));
  const [errors, setErrors] = useState<{ employerName?: string; amount?: string; paydayDay?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const mutation = useMutation({
    mutationFn: (body: { employerName: string; monthlyAmount: number; paydayDay: number }) =>
      api<SetupIncomeResponse>('/setup/income', { method: 'PUT', body }),
    onSuccess: async (res) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
        queryClient.invalidateQueries({ queryKey: ['income'] }),
        queryClient.invalidateQueries({ queryKey: ['split-rules'] }),
        queryClient.invalidateQueries({ queryKey: ['setup'] }),
      ]);
      await refresh();
      toast.success('Salary income saved', res.income?.nextPayday ? `Next expected payday: ${res.income.nextPayday}` : undefined);
      onSaved?.(res.income ?? null);
    },
  });

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!employerName.trim()) next.employerName = 'Enter your employer or salary source.';
    else if (employerName.trim().length > 120) next.employerName = 'Employer name must be 120 characters or fewer.';
    const kobo = parseNairaToKobo(amount);
    if (!amount.trim()) next.amount = 'Enter your expected monthly salary.';
    else if (kobo === null) next.amount = 'Enter a valid amount greater than zero, like 600,000.';
    else if (kobo > 100_000_000_000) next.amount = 'That amount is too large. Enter an amount below ₦1,000,000,000.';
    const day = Number(paydayDay);
    if (!Number.isInteger(day) || day < 1 || day > 31) next.paydayDay = 'Choose a day between 1 and 31.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await mutation.mutateAsync({ employerName: employerName.trim(), monthlyAmount: kobo as number, paydayDay: day });
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form id={formId} onSubmit={onSubmit} noValidate className="space-y-4">
      {errors.form && (
        <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{errors.form}</span>
        </div>
      )}

      <Input
        label="Employer"
        placeholder="e.g. Talent Nation"
        value={employerName}
        onChange={(e) => setEmployerName(e.target.value)}
        error={errors.employerName}
        maxLength={120}
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Monthly Salary Amount"
          inputMode="decimal"
          placeholder="e.g. 850,000"
          value={amount}
          onChange={(e) => setAmount(formatNumber(e.target.value))}
          error={errors.amount}
          leftIcon={<span className="text-sm font-medium text-ink-500">₦</span>}
          hint={parseNairaToKobo(amount) ? `You will see ${formatMoney(parseNairaToKobo(amount))} in previews.` : 'Gross or net amount you expect to receive.'}
          required
        />
        <Select
          label="Expected Payday Day of Month"
          value={paydayDay}
          onChange={(e) => setPaydayDay(e.target.value)}
          error={errors.paydayDay}
          hint="Day falls on the last day for shorter months."
          required
        >
          {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
            <option key={day} value={String(day)}>
              {day}{day === 1 ? 'st' : day === 2 ? 'nd' : day === 3 ? 'rd' : day === 21 || day === 31 ? 'st' : day === 22 ? 'nd' : day === 23 ? 'rd' : 'th'} of each month
            </option>
          ))}
        </Select>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl bg-brand-50 px-4 py-3 text-[13px] leading-5 text-brand-800">
        <CalendarDays className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          This date is an estimate used to show your next expected salary and split date. PaySplit only runs a split after your salary is confirmed and available.
        </p>
      </div>

      {!hideActions && (
        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel} disabled={submitting} type="button">
              Cancel
            </Button>
          )}
          <Button type="submit" loading={submitting}>
            {submitting ? 'Saving…' : submitLabel}
          </Button>
        </div>
      )}
    </form>
  );
}

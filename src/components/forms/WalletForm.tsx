// Wallet create/edit form.
import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cn } from '../../lib/cn';
import { formatMoney, formatNumber, koboToInput, parseNairaToKobo } from '../../lib/format';
import type { AccentColor, Category, Wallet } from '../../lib/types';
import { Input, Select } from '../ui/Input';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';

const FALLBACK_COLORS: AccentColor[] = [
  { key: 'green', hex: '#22A447' },
  { key: 'orange', hex: '#F5582A' },
  { key: 'purple', hex: '#8B3DF5' },
  { key: 'blue', hex: '#4BA3F2' },
  { key: 'red', hex: '#E5484D' },
  { key: 'yellow', hex: '#F5B82A' },
  { key: 'teal', hex: '#14B8A6' },
  { key: 'pink', hex: '#EC4899' },
];

/** Form for creating or editing a wallet. */
export function WalletForm({
  initial,
  mode,
  onSaved,
  onCancel,
  showSaveAndRule = true,
  hideActions = false,
  formId,
}: {
  initial?: Wallet | null;
  mode: 'create' | 'edit';
  onSaved?: (wallet: Wallet, intent: 'save' | 'save-rule') => void;
  onCancel?: () => void;
  showSaveAndRule?: boolean;
  hideActions?: boolean;
  formId?: string;
}) {
  const queryClient = useQueryClient();
  const { refresh } = useAuth();
  const toast = useToast();
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<Category[]>('/categories'),
    staleTime: 10 * 60 * 1000,
  });
  const { data: colors = FALLBACK_COLORS } = useQuery({
    queryKey: ['wallet-colors'],
    queryFn: () => api<AccentColor[]>('/wallets/accent-colors'),
    staleTime: 10 * 60 * 1000,
  });

  const [name, setName] = useState(initial?.name || '');
  const [categoryId, setCategoryId] = useState(initial?.category?.id || '');
  const [accentColor, setAccentColor] = useState(initial?.accentColor || 'green');
  const [target, setTarget] = useState(koboToInput(initial?.targetAmount));
  const [noTarget, setNoTarget] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; categoryId?: string; target?: string; form?: string }>({});
  const [pendingIntent, setPendingIntent] = useState<'save' | 'save-rule' | null>(null);

  const mutation = useMutation({
    mutationFn: ({ body }: { body: Record<string, unknown>; intent: 'save' | 'save-rule' }) =>
      mode === 'create'
        ? api<Wallet>('/wallets', { method: 'POST', body })
        : api<Wallet>(`/wallets/${initial?.id}`, { method: 'PATCH', body }),
    onSuccess: async (wallet, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['setup'] }),
        queryClient.invalidateQueries({ queryKey: ['wallets', 'activity'] }),
      ]);
      await refresh();
      toast.success(mode === 'create' ? 'Wallet created' : 'Wallet updated', wallet?.name ? `${wallet.name} is ready.` : undefined);
      onSaved?.(wallet, vars.intent);
    },
  });

  async function submit(intent: 'save' | 'save-rule') {
    const next: typeof errors = {};
    const trimmedName = name.trim();
    if (!trimmedName) next.name = 'Give your wallet a name.';
    else if (trimmedName.length > 60) next.name = 'Wallet name must be 60 characters or fewer.';
    if (!categoryId) next.categoryId = 'Choose a category for this wallet.';
    let targetAmount: number | null = null;
    if (!noTarget && target.trim()) {
      targetAmount = parseNairaToKobo(target);
      if (targetAmount === null) next.target = 'Enter a valid target amount, like 1,500,000, or leave it empty.';
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    setPendingIntent(intent);
    try {
      const body: Record<string, unknown> = {
        name: trimmedName,
        categoryId,
        accentColor,
        targetAmount,
      };
      await mutation.mutateAsync({ body, intent });
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setPendingIntent(null);
    }
  }

  const busy = pendingIntent !== null;

  return (
    <form
      id={formId}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        submit(mode === 'create' ? 'save' : 'save');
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

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Wallet Name"
          placeholder="e.g. Children school fees"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          maxLength={60}
          hint={`${name.trim().length}/60 characters`}
          required
        />

        <Select
          label="Select Category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          error={errors.categoryId}
          required
        >
          <option value="">Select a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
        <Input
          label="Budget Target Amount (₦)"
          optional
          disabled={noTarget}
          inputMode="decimal"
          placeholder="e.g. 1,500,000"
          value={noTarget ? '' : target}
          onChange={(e) => setTarget(formatNumber(e.target.value))}
          error={errors.target}
          leftIcon={<span className="text-sm font-medium text-ink-500">₦</span>}
          hint={
            noTarget
              ? 'No target amount will be saved.'
              : target && parseNairaToKobo(target)
                ? `Target: ${formatMoney(parseNairaToKobo(target))}. A target is a goal marker — it does not lock funds.`
                : 'Leave empty for a wallet with no targeted amount.'
          }
        />
        <label className="flex cursor-pointer select-none items-center gap-2.5 rounded-xl border border-ink-200 px-4 py-3 text-sm text-ink-700 sm:mt-7">
          <input
            type="checkbox"
            checked={noTarget}
            onChange={(e) => {
              setNoTarget(e.target.checked);
              setErrors((prev) => ({ ...prev, target: undefined }));
            }}
            className="size-4 rounded border-ink-300 accent-brand-500"
          />
          No Targeted Amount
        </label>
      </div>

      <div>
        <p className="label">Accent Colour</p>
        <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Wallet accent colour">
          {colors.map((color) => {
            const selected = accentColor === color.key;
            return (
              <button
                key={color.key}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${color.key} accent`}
                onClick={() => setAccentColor(color.key)}
                className={cn(
                  'flex size-10 items-center justify-center rounded-xl border-2 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
                  selected ? 'border-ink-900' : 'border-transparent hover:border-ink-300',
                )}
                style={{ backgroundColor: `${color.hex}1F` }}
              >
                <span className="flex size-6 items-center justify-center rounded-lg" style={{ backgroundColor: color.hex }}>
                  {selected && <Check className="size-3.5 text-white" aria-hidden="true" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {!hideActions && (
        <div className={cn('flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center', mode === 'create' && showSaveAndRule ? 'sm:justify-between' : 'sm:justify-end')}>
          {onCancel && mode !== 'create' && (
            <Button variant="ghost" onClick={onCancel} disabled={busy} type="button">
              Cancel
            </Button>
          )}
          {mode === 'create' && showSaveAndRule ? (
            <>
              <Button
                variant="secondary"
                type="submit"
                loading={pendingIntent === 'save'}
                disabled={busy && pendingIntent !== 'save'}
                className="sm:min-w-[190px]"
              >
                {pendingIntent === 'save' ? 'Saving…' : 'Save'}
              </Button>
              <Button
                type="button"
                onClick={() => submit('save-rule')}
                loading={pendingIntent === 'save-rule'}
                disabled={busy && pendingIntent !== 'save-rule'}
                className="sm:min-w-[190px]"
              >
                Create Rule
              </Button>
            </>
          ) : (
            <Button type="submit" loading={pendingIntent === 'save'} disabled={busy && pendingIntent !== 'save'} className="sm:min-w-[160px]">
              {pendingIntent === 'save' ? 'Saving…' : mode === 'create' ? 'Save' : 'Save changes'}
            </Button>
          )}
        </div>
      )}
    </form>
  );
}

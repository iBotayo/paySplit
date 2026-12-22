// Beneficiary create/edit form.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, BadgeCheck, Landmark, Search } from 'lucide-react';
import { api, ApiError, errorMessage } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cn } from '../../lib/cn';
import { digitsOnly } from '../../lib/validation';
import type { Bank, BeneficiaryDetail, BeneficiaryRow, Category } from '../../lib/types';
import { Input, Select, Textarea } from '../ui/Input';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/States';
import { KycGate } from '../common';
import { useToast } from '../ui/Toast';

interface ResolveResponse {
  accountName?: string;
  account_name?: string;
  name?: string;
  bankName?: string;
  bank_name?: string;
  data?: { accountName?: string; account_name?: string; name?: string };
}

function extractAccountName(res: ResolveResponse | null): string | null {
  if (!res) return null;
  const candidate = res.accountName || res.account_name || res.name || res.data?.accountName || res.data?.account_name || res.data?.name;
  return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : null;
}

/** Form for creating or editing a beneficiary. */
export function BeneficiaryForm({
  initial,
  mode,
  onSaved,
  onCancel,
  showSaveAndRule = true,
  hideActions = false,
  formId,
}: {
  initial?: BeneficiaryDetail | BeneficiaryRow | null;
  mode: 'create' | 'edit';
  onSaved?: (beneficiary: BeneficiaryDetail | null, intent: 'save' | 'save-rule') => void;
  onCancel?: () => void;
  showSaveAndRule?: boolean;
  hideActions?: boolean;
  formId?: string;
}) {
  const queryClient = useQueryClient();
  const { kycApproved, user, refresh } = useAuth();
  const toast = useToast();
  const kycOk = kycApproved || user?.kycStatus === 'approved';

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<Category[]>('/categories'),
    staleTime: 10 * 60 * 1000,
  });
  const { data: banks = [] } = useQuery({
    queryKey: ['banks'],
    queryFn: () => api<Bank[]>('/banks'),
    staleTime: 60 * 60 * 1000,
    enabled: kycOk && mode === 'create',
  });

  const [categoryId, setCategoryId] = useState(initial?.category?.id || '');
  const [bankCode, setBankCode] = useState(initial?.bankCode || '');
  const [bankSearch, setBankSearch] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [narration, setNarration] = useState(initial?.narration || '');
  const [errors, setErrors] = useState<{ categoryId?: string; bankCode?: string; accountNumber?: string; narration?: string; form?: string }>({});
  const [pendingIntent, setPendingIntent] = useState<'save' | 'save-rule' | null>(null);

  const [resolution, setResolution] = useState<{
    status: 'idle' | 'loading' | 'success' | 'error';
    name?: string | null;
    message?: string | null;
  }>({ status: 'idle' });
  const lastLookupKey = useRef('');

  const mutation = useMutation({
    mutationFn: ({ body }: { body: Record<string, unknown>; intent: 'save' | 'save-rule' }) =>
      mode === 'create'
        ? api<BeneficiaryDetail>('/beneficiaries', { method: 'POST', body })
        : api<BeneficiaryDetail>(`/beneficiaries/${initial?.id}`, { method: 'PATCH', body }),
    onSuccess: async (res, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['beneficiaries'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['setup'] }),
      ]);
      await refresh();
      toast.success(mode === 'create' ? 'Beneficiary saved' : 'Beneficiary updated', res?.accountName ? `${res.accountName} is ready to receive transfers.` : undefined);
      onSaved?.(res, vars.intent);
    },
  });

  useEffect(() => {
    if (mode !== 'create' || !bankCode || accountNumber.length !== 10) {
      if (mode === 'create' && accountNumber.length < 10) setResolution({ status: 'idle' });
      return;
    }
    const key = `${bankCode}:${accountNumber}`;
    if (lastLookupKey.current === key) return;
    lastLookupKey.current = key;
    let cancelled = false;
    setResolution({ status: 'loading' });
    (async () => {
      try {
        const res = await api<ResolveResponse>('/beneficiaries/resolve', {
          method: 'POST',
          body: { bankCode, accountNumber },
        });
        if (cancelled) return;
        const name = extractAccountName(res);
        if (name) setResolution({ status: 'success', name });
        else setResolution({ status: 'error', message: 'We could not confirm the account name. Check the details and try again.' });
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.code === 'KYC_REQUIRED') {
          setResolution({ status: 'error', message: 'Complete identity verification to look up account names.' });
        } else {
          setResolution({ status: 'error', message: errorMessage(error) });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bankCode, accountNumber, mode]);

  const filteredBanks = useMemo(() => {
    const q = bankSearch.trim().toLowerCase();
    if (!q) return banks;
    return banks.filter((bank) => bank.name.toLowerCase().includes(q) || bank.code.includes(q));
  }, [banks, bankSearch]);

  async function submit(intent: 'save' | 'save-rule') {
    const next: typeof errors = {};
    if (!categoryId) next.categoryId = 'Choose a category for this beneficiary.';
    if (narration.length > 100) next.narration = 'Narration must be 100 characters or fewer.';
    if (mode === 'create') {
      if (!bankCode) next.bankCode = 'Select the beneficiary’s bank.';
      if (accountNumber.length !== 10) next.accountNumber = 'Enter the 10-digit account number (NUBAN).';
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    setPendingIntent(intent);
    try {
      const body: Record<string, unknown> =
        mode === 'create'
          ? {
              bankCode,
              accountNumber,
              categoryId,
              narration: narration.trim() || undefined,
            }
          : {
              categoryId,
              narration: narration.trim() || undefined,
            };
      await mutation.mutateAsync({ body, intent });
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setPendingIntent(null);
    }
  }

  if (mode === 'create' && !kycOk) {
    return (
      <div className="space-y-4">
        <KycGate
          title="Identity verification required to add beneficiaries"
          description="For your protection, PaySplit only lets verified users save payout details and send money to beneficiaries. It takes about 2 minutes."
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

  return (
    <form
      id={formId}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        submit('save');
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

      {mode === 'edit' && initial && (
        <div className="flex items-start gap-3 rounded-xl border border-ink-200 bg-ink-50 px-4 py-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
            <Landmark className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink-900">{initial.accountName}</p>
            <p className="mt-0.5 text-[13px] text-ink-500">
              {initial.bankName} · {initial.maskedAccountNumber}
            </p>
            <p className="mt-1 text-xs text-ink-400">Bank and account details cannot be edited here. Add a new beneficiary to use different payout details.</p>
          </div>
        </div>
      )}

      {mode === 'create' && (
        <>
          <div>
            <div className="mb-1.5 flex items-end justify-between gap-3">
              <label htmlFor="beneficiary-bank-search" className="text-sm font-medium text-ink-700">
                Bank Name <span className="text-danger-500">*</span>
              </label>
              <span className="text-xs text-ink-400">Nigerian banks</span>
            </div>
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <input
                id="beneficiary-bank-search"
                type="search"
                value={bankSearch}
                onChange={(e) => setBankSearch(e.target.value)}
                placeholder="Search for a bank, e.g. Access"
                className="input-base pl-10"
                aria-label="Search banks"
              />
            </div>
            <Select
              value={bankCode}
              onChange={(e) => {
                setBankCode(e.target.value);
                lastLookupKey.current = '';
              }}
              error={errors.bankCode}
              required
              aria-label="Bank name"
            >
              <option value="">{banks.length === 0 ? 'Loading banks…' : 'Select a bank'}</option>
              {bankCode && !filteredBanks.some((b) => b.code === bankCode) && (
                <option value={bankCode}>{(banks.find((b) => b.code === bankCode) || { name: 'Selected bank' }).name}</option>
              )}
              {filteredBanks.map((bank) => (
                <option key={bank.code} value={bank.code}>
                  {bank.name}
                </option>
              ))}
            </Select>
            {bankSearch && filteredBanks.length === 0 && <p className="mt-1.5 text-[13px] text-ink-500">No bank matches “{bankSearch}”. Clear the search to see all banks.</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
            <div>
              <Input
                label="Account Number (10 Digits)"
                inputMode="numeric"
                placeholder="e.g. 1234567898"
                value={accountNumber}
                onChange={(e) => {
                  setAccountNumber(digitsOnly(e.target.value, 10));
                }}
                error={errors.accountNumber}
                leftIcon={<Landmark className="size-4" />}
                maxLength={10}
                required
              />
              <div className="mt-2 min-h-[24px]" aria-live="polite">
              {resolution.status === 'loading' && <Spinner label="Looking up account name…" className="size-4" />}
              {resolution.status === 'success' && (
                <div className="flex items-center gap-2 rounded-lg bg-success-50 px-3 py-2 text-[13px] font-medium text-success-700">
                  <BadgeCheck className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{resolution.name}</span>
                </div>
              )}
              {resolution.status === 'error' && (
                <p className="flex items-start gap-1.5 text-[13px] leading-5 text-danger-600" role="alert">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {resolution.message}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        lastLookupKey.current = '';
                        const key = `${bankCode}:${accountNumber}`;
                        if (bankCode && accountNumber.length === 10) {
                          setResolution({ status: 'loading' });
                          api<ResolveResponse>('/beneficiaries/resolve', { method: 'POST', body: { bankCode, accountNumber } })
                            .then((res) => {
                              const name = extractAccountName(res);
                              if (name) setResolution({ status: 'success', name });
                              else setResolution({ status: 'error', message: 'We could not confirm the account name. Check the details and try again.' });
                              lastLookupKey.current = key;
                            })
                            .catch((error) => {
                              setResolution({ status: 'error', message: errorMessage(error) });
                              lastLookupKey.current = key;
                            });
                        }
                      }}
                      className="font-semibold underline underline-offset-2"
                    >
                      Try again
                    </button>
                  </span>
                </p>
              )}
              </div>
            </div>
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
        </>
      )}

      {mode === 'edit' && (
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
      )}

      <Textarea
        label="Payment Narration / Reference Note (optional)"
        placeholder="e.g., payment for rent"
        value={narration}
        onChange={(e) => setNarration(e.target.value)}
        error={errors.narration}
        maxLength={100}
        className="min-h-[48px]"
      />

      <div className="rounded-xl bg-brand-50 px-4 py-3 text-[13px] leading-5 text-brand-800">
        Saving a beneficiary does not send money. Transfers only happen when a split rule for this beneficiary runs.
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
              {pendingIntent === 'save' ? 'Saving…' : mode === 'create' ? 'Create Beneficiary' : 'Save changes'}
            </Button>
          )}
        </div>
      )}
    </form>
  );
}

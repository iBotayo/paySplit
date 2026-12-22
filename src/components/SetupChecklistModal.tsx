// Setup checklist modal guiding first-time configuration.
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  Landmark,
  PartyPopper,
  PiggyBank,
  Split,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import type { Income, SalaryAccount } from '../lib/types';
import { Modal } from './ui/Modal';
import { Button, ButtonLink } from './ui/Button';
import { ProgressBar } from './ui/Progress';
import { IncomeForm } from './forms/IncomeForm';
import { WalletForm } from './forms/WalletForm';
import { BeneficiaryForm } from './forms/BeneficiaryForm';
import { SplitRuleForm } from './forms/SplitRuleForm';

type StepKey = 'income' | 'account' | 'wallet' | 'beneficiary' | 'rule';

const STEPS: Array<{ key: StepKey; title: string; short: string; sub: string; icon: typeof Wallet }> = [
  { key: 'income', title: 'Salary Income Source', short: 'Income', sub: 'Salary Info', icon: Wallet },
  { key: 'account', title: 'Add a payment method', short: 'Link Account', sub: 'Payout Source', icon: Landmark },
  { key: 'wallet', title: 'Create First Wallet', short: 'Wallets', sub: 'Savings Pocket', icon: PiggyBank },
  { key: 'beneficiary', title: 'Create First Recipient/Beneficiary', short: 'Recipients', sub: 'Beneficiary', icon: Users },
  { key: 'rule', title: 'Create First Split Rule', short: 'Rules', sub: 'Split Strategy', icon: Split },
];

const FORM_IDS: Partial<Record<StepKey, string>> = {
  income: 'setup-income-form',
  wallet: 'setup-wallet-form',
  beneficiary: 'setup-beneficiary-form',
  rule: 'setup-rule-form',
};

/** Modal wizard for completing initial setup steps. */
/** Modal wizard for completing initial setup steps. */
export function SetupChecklistModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { onboarding, refresh, kycApproved, user } = useAuth();
  const checklist = onboarding?.setupChecklist;
  const approved = kycApproved || user?.kycStatus === 'approved';

  const [step, setStep] = useState<StepKey>('income');
  const [finished, setFinished] = useState(false);
  const [accountPassed, setAccountPassed] = useState(false);
  const [payMethod, setPayMethod] = useState<'card' | 'bank'>('bank');

  const { data: incomeRes } = useQuery({
    queryKey: ['income'],
    queryFn: () => api<{ income: Income | null }>('/setup/income'),
    enabled: open,
  });
  const { data: salaryAccount } = useQuery({
    queryKey: ['salary-account'],
    queryFn: () => api<SalaryAccount>('/salary-account'),
    enabled: open,
  });

  const doneMap = useMemo<Record<StepKey, boolean>>(
    () => ({
      income: !!checklist?.salaryDateSet,
      account: accountPassed || !!salaryAccount?.accountNumber,
      wallet: !!checklist?.hasWallet,
      beneficiary: !!checklist?.hasBeneficiary,
      rule: !!checklist?.hasSplitRule,
    }),
    [checklist, accountPassed, salaryAccount?.accountNumber],
  );

  useEffect(() => {
    if (!open) return;
    setFinished(false);
    setAccountPassed(false);
    // The link-account step is informational, so open the first incomplete form step.
    const firstActionable = (['income', 'wallet', 'beneficiary', 'rule'] as StepKey[]).find((key) => !doneMap[key]) ?? 'rule';
    setStep(firstActionable);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open && checklist?.completed) setFinished(true);
  }, [open, checklist?.completed]);

  const completedCount = STEPS.filter((s) => doneMap[s.key]).length;
  const percent = checklist?.completed ? 100 : Math.round((completedCount / STEPS.length) * 100);
  const currentIndex = STEPS.findIndex((s) => s.key === step);
  const stepMeta = STEPS.find((s) => s.key === step) || STEPS[0];

  async function advance(from: StepKey) {
    await refresh();
    if (from === 'account') setAccountPassed(true);
    const order: StepKey[] = ['income', 'account', 'wallet', 'beneficiary', 'rule'];
    const idx = order.indexOf(from);
    if (from === 'rule' || idx === order.length - 1) {
      setFinished(true);
      return;
    }
    setStep(order[idx + 1]);
  }

  function goBack() {
    const idx = STEPS.findIndex((s) => s.key === step);
    if (idx > 0) setStep(STEPS[idx - 1].key);
  }

  const nextLabel =
    step === 'rule' ? 'Complete Setup & Launch Dashboard' : step === 'account' ? 'Continue' : step === 'wallet' ? 'Next' : 'Next';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={finished ? undefined : 'Configure your Salary Partitions'}
      description={finished ? undefined : 'Complete 5 steps to activate automated payroll distribution.'}
      size="lg"
      hideClose={finished}
      className={finished ? undefined : 'sm:max-w-[620px]'}
    >
      {finished ? (
        <div className="py-4 text-center">
          <span className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-success-50 text-success-600">
            <PartyPopper className="size-8" aria-hidden="true" />
          </span>
          <h2 className="text-xl font-semibold tracking-[-0.01em] text-ink-900">You're all set!</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-500">
            Your salary income, wallet, beneficiary and split rule are configured. When your salary arrives, PaySplit will run your rules automatically — and you can use Run Now any time eligible funds are available.
          </p>
          <div className="mx-auto mt-6 grid max-w-md gap-2 text-left">
            {STEPS.filter((s) => s.key !== 'account').map((s) => (
              <div key={s.key} className="flex items-center gap-2.5 rounded-xl bg-success-50 px-3.5 py-2.5 text-[13px] font-medium text-success-700">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> {s.title}
              </div>
            ))}
          </div>
          <div className="mt-6 flex justify-center">
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 pb-1">
          {/* Stepper */}
          <ol className="flex items-start justify-between gap-1 sm:gap-2" aria-label="Setup steps">
            {STEPS.map((s, index) => {
              const done = doneMap[s.key] && s.key !== step;
              const active = s.key === step;
              const Icon = s.icon;
              return (
                <li key={s.key} className="relative flex min-w-0 flex-1 flex-col items-center text-center">
                  {index < STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute left-[calc(50%+22px)] top-5 hidden h-[2px] w-[calc(100%-44px)] rounded-full sm:block',
                        doneMap[s.key] ? 'bg-brand-500' : 'bg-ink-200',
                      )}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (index <= currentIndex || doneMap[s.key]) setStep(s.key);
                    }}
                    className="group flex flex-col items-center gap-1.5"
                    aria-current={active ? 'step' : undefined}
                  >
                    <span
                      className={cn(
                        'relative z-10 flex size-10 items-center justify-center rounded-xl border transition',
                        active
                          ? 'border-brand-500 bg-brand-50 text-brand-600 ring-4 ring-brand-500/10'
                          : done
                            ? 'border-brand-300 bg-white text-brand-500'
                            : 'border-ink-200 bg-white text-ink-400',
                      )}
                    >
                      {done ? <Check className="size-5" aria-hidden="true" /> : <Icon className="size-[18px]" aria-hidden="true" />}
                    </span>
                    <span className={cn('text-[11px] font-semibold leading-4 sm:text-xs', active ? 'text-ink-900' : 'text-ink-600')}>
                      {s.short}
                    </span>
                    <span className="text-[10px] leading-3 text-ink-400">{s.sub}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div>
            <div className="mb-2 flex items-center justify-between text-[12px]">
              <span className="font-medium text-ink-600">
                {completedCount} of {STEPS.length} steps complete
              </span>
              <span className="font-semibold text-brand-600">{percent}%</span>
            </div>
            <ProgressBar value={percent} label="Setup progress" className="h-1.5" />
          </div>

          <div className="rounded-2xl border border-ink-200 bg-white p-5">
            {step !== 'account' && (
              <h3 className="mb-4 text-[15px] font-semibold text-ink-900">{stepMeta.title}</h3>
            )}

            {step === 'income' && (
              <IncomeForm
                initial={incomeRes?.income || null}
                onSaved={() => advance('income')}
                submitLabel="Save & continue"
                hideActions
                formId={FORM_IDS.income}
              />
            )}

            {step === 'account' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-[15px] font-semibold text-ink-900">Add a payment method</h3>
                  <p className="mt-0.5 text-[13px] text-ink-500">
                    Your dedicated PaySplit salary account is your salary payout source. Card linking is not available yet.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={payMethod === 'card'}
                    disabled
                    onClick={() => setPayMethod('card')}
                    className="flex cursor-not-allowed items-start gap-3 rounded-xl border border-ink-200 bg-ink-50/60 p-4 text-left opacity-70"
                  >
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink-900">Link a debit card</span>
                      <span className="mt-0.5 block text-xs leading-5 text-ink-500">
                        Verify your card with a one-time charge — refunded to your remaining balance. Coming soon.
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={payMethod === 'bank'}
                    onClick={() => setPayMethod('bank')}
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
                      payMethod === 'bank' ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-500' : 'border-ink-200 bg-white hover:border-ink-300',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
                        payMethod === 'bank' ? 'border-brand-500 bg-brand-500 text-white' : 'border-ink-300 bg-white',
                      )}
                      aria-hidden="true"
                    >
                      {payMethod === 'bank' && <span className="size-1.5 rounded-full bg-white" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink-900">Link a bank account</span>
                      <span className="mt-0.5 block text-xs leading-5 text-ink-500">
                        Set up a direct debit so you can add money straight from your bank account.
                      </span>
                    </span>
                  </button>
                </div>

                <div className="rounded-xl border border-ink-200 bg-ink-50/60 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Your salary account (payout source)</p>
                  {salaryAccount?.accountNumber ? (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink-900">{salaryAccount.accountName || 'PaySplit salary account'}</p>
                        <p className="text-[13px] text-ink-500">
                          {salaryAccount.bankName ? `${salaryAccount.bankName} · ` : ''}
                          {salaryAccount.accountNumber}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-semibold text-success-700">
                        <CheckCircle2 className="size-3" aria-hidden="true" /> Active
                      </span>
                    </div>
                  ) : (
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-[13px] leading-5 text-ink-500">
                        {approved
                          ? 'Your salary account is being provisioned. You can continue setup and check it later in Settings.'
                          : 'Your salary account is created automatically once your identity verification is approved.'}
                      </p>
                      {!approved && (
                        <ButtonLink to="/app/kyc" size="sm" variant="secondary" onClick={onClose}>
                          Complete KYC
                        </ButtonLink>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 'wallet' && (
              <WalletForm
                mode="create"
                showSaveAndRule={false}
                onSaved={() => advance('wallet')}
                onCancel={() => advance('wallet')}
                hideActions
                formId={FORM_IDS.wallet}
              />
            )}

            {step === 'beneficiary' && (
              <div className="space-y-3">
                {!approved && (
                  <div className="rounded-xl bg-ink-50 px-3.5 py-3 text-[13px] leading-5 text-ink-600">
                    <span className="font-medium text-ink-800">Heads up:</span> the API requires identity verification before a beneficiary can be saved. You can skip this step for now and come back after KYC.
                  </div>
                )}
                <BeneficiaryForm
                  mode="create"
                  showSaveAndRule={false}
                  onSaved={() => advance('beneficiary')}
                  onCancel={() => advance('beneficiary')}
                  hideActions
                  formId={FORM_IDS.beneficiary}
                />
                {!approved && (
                  <ButtonLink to="/app/kyc" onClick={onClose} variant="soft" fullWidth>
                    Complete identity verification
                  </ButtonLink>
                )}
              </div>
            )}

            {step === 'rule' && (
              <div className="space-y-3">
                {!approved && (
                  <div className="rounded-xl bg-ink-50 px-3.5 py-3 text-[13px] leading-5 text-ink-600">
                    <span className="font-medium text-ink-800">Heads up:</span> the API requires identity verification before split rules can be created. Finish KYC to unlock this step.
                  </div>
                )}
                <SplitRuleForm
                  onSaved={() => advance('rule')}
                  onCancel={() => advance('rule')}
                  hideActions
                  formId={FORM_IDS.rule}
                />
                {!approved && (
                  <ButtonLink to="/app/kyc" onClick={onClose} variant="soft" fullWidth>
                    Complete identity verification
                  </ButtonLink>
                )}
              </div>
            )}
          </div>

          {/* Footer actions */}
          {step === 'account' ? (
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                  setAccountPassed(true);
                  advance('account');
                }}
              >
                Skip
              </Button>
              <Button size="lg" onClick={() => advance('account')}>
                {nextLabel}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" size="lg" onClick={() => (step === 'income' ? advance('income') : goBack())}>
                {step === 'income' ? 'Skip' : 'Go Back'}
              </Button>
              <Button size="lg" type="submit" form={FORM_IDS[step]}>
                {nextLabel}
              </Button>
            </div>
          )}

          <p className="flex items-center justify-center gap-1 text-center text-xs text-ink-400">
            <ChevronLeft className="size-3.5" aria-hidden="true" /> You can leave and resume later — completed steps are saved.
          </p>
        </div>
      )}
    </Modal>
  );
}

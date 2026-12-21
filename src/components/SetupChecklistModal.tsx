import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, PartyPopper, PiggyBank, ShieldCheck, Split, Users, Wallet } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import type { Income } from '../lib/types';
import { Modal } from './ui/Modal';
import { Button, ButtonLink } from './ui/Button';
import { ProgressBar } from './ui/Progress';
import { IncomeForm } from './forms/IncomeForm';
import { WalletForm } from './forms/WalletForm';
import { BeneficiaryForm } from './forms/BeneficiaryForm';
import { SplitRuleForm } from './forms/SplitRuleForm';

type StepKey = 'income' | 'wallet' | 'beneficiary' | 'rule' | 'review';

const STEPS: Array<{ key: StepKey; title: string; blurb: string; icon: typeof Wallet }> = [
  { key: 'income', title: 'Salary income source', blurb: 'Employer, monthly salary, payday', icon: Wallet },
  { key: 'wallet', title: 'Create a wallet', blurb: 'A savings goal or purpose', icon: PiggyBank },
  { key: 'beneficiary', title: 'Add a beneficiary', blurb: 'Someone you send money to', icon: Users },
  { key: 'rule', title: 'Create a split rule', blurb: 'How your salary is divided', icon: Split },
  { key: 'review', title: 'Review & activate', blurb: 'Confirm everything is ready', icon: CheckCircle2 },
];

export function SetupChecklistModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { onboarding, refresh, kycApproved, user } = useAuth();
  const checklist = onboarding?.setupChecklist;
  const approved = kycApproved || user?.kycStatus === 'approved';

  const [step, setStep] = useState<StepKey>('income');
  const [finished, setFinished] = useState(false);

  const { data: incomeRes } = useQuery({
    queryKey: ['income'],
    queryFn: () => api<{ income: Income | null }>('/setup/income'),
    enabled: open,
  });

  const doneMap = useMemo<Record<StepKey, boolean>>(
    () => ({
      income: !!checklist?.salaryDateSet,
      wallet: !!checklist?.hasWallet,
      beneficiary: !!checklist?.hasBeneficiary,
      rule: !!checklist?.hasSplitRule,
      review: !!checklist?.completed,
    }),
    [checklist],
  );

  const firstIncomplete = (): StepKey => STEPS.find((s) => !doneMap[s.key])?.key || 'review';

  useEffect(() => {
    if (!open) return;
    setFinished(false);
    setStep(firstIncomplete());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open && checklist?.completed) setFinished(true);
  }, [open, checklist?.completed]);

  const completedCount = STEPS.filter((s) => doneMap[s.key]).length;
  const percent = checklist?.completed ? 100 : Math.round((completedCount / STEPS.length) * 100);
  const currentIndex = STEPS.findIndex((s) => s.key === step);

  async function advance(from: StepKey) {
    await refresh();
    const order: StepKey[] = ['income', 'wallet', 'beneficiary', 'rule', 'review'];
    const idx = order.indexOf(from);
    for (let i = idx + 1; i < order.length; i++) {
      setStep(order[i]);
      return;
    }
    setFinished(true);
  }

  const stepMeta = STEPS.find((s) => s.key === step) || STEPS[0];

  function canGoTo(index: number): boolean {
    // Allow navigating to completed steps or the next one after the furthest reached.
    if (index <= currentIndex) return true;
    return STEPS.slice(0, index).every((s) => doneMap[s.key]);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={finished ? undefined : 'Complete your account setup'}
      description={finished ? undefined : 'Five quick steps so PaySplit can split your salary automatically.'}
      size="lg"
      hideClose={finished}
      footer={
        finished ? (
          <>
            <ButtonLink to="/app" variant="secondary" onClick={onClose}>
              Back to dashboard
            </ButtonLink>
            <Button onClick={onClose}>Done</Button>
          </>
        ) : step === 'review' ? (
          <>
            <Button variant="ghost" onClick={() => setStep('rule')}>
              Back
            </Button>
            <Button onClick={() => { setFinished(true); }} leftIcon={<PartyPopper className="size-4" />}>
              Finish setup
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>
              Skip for now
            </Button>
          </>
        )
      }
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
            {STEPS.slice(0, 4).map((s) => (
              <div key={s.key} className="flex items-center gap-2.5 rounded-xl bg-success-50 px-3.5 py-2.5 text-[13px] font-medium text-success-700">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> {s.title}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex items-center justify-between text-[13px]">
              <span className="font-medium text-ink-700">
                {completedCount} of {STEPS.length} steps complete
              </span>
              <span className="font-semibold text-brand-700">{percent}%</span>
            </div>
            <ProgressBar value={percent} label="Setup progress" />
          </div>

          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {STEPS.map((s, index) => {
              const done = doneMap[s.key];
              const active = s.key === step;
              return (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => {
                      if (canGoTo(index)) setStep(s.key);
                    }}
                    disabled={!canGoTo(index)}
                    className={cn(
                      'flex w-full flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition',
                      active
                        ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500'
                        : done
                          ? 'border-success-500/25 bg-success-50/60 hover:border-success-500/50'
                          : 'border-ink-200 bg-white opacity-60',
                    )}
                    aria-current={active ? 'step' : undefined}
                  >
                    <span className={cn('flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide', done ? 'text-success-600' : active ? 'text-brand-700' : 'text-ink-400')}>
                      {done ? <Check className="size-3.5" aria-hidden="true" /> : <span>{index + 1}</span>}
                      {done ? 'Done' : active ? 'Current' : 'Step ' + (index + 1)}
                    </span>
                    <span className={cn('text-[12px] font-semibold leading-4', active ? 'text-brand-900' : 'text-ink-800')}>{s.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="rounded-2xl border border-ink-200 bg-white p-5">
            <div className="mb-4 flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <stepMeta.icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-ink-900">
                  Step {currentIndex + 1}: {stepMeta.title}
                </h3>
                <p className="mt-0.5 text-[13px] text-ink-500">{stepMeta.blurb}</p>
              </div>
            </div>

            {step === 'income' && (
              <IncomeForm
                initial={incomeRes?.income || null}
                onSaved={() => advance('income')}
                submitLabel="Save & continue"
              />
            )}

            {step === 'wallet' && (
              <WalletForm
                mode="create"
                showSaveAndRule={false}
                onSaved={() => advance('wallet')}
                onCancel={() => advance('wallet')}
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
                />
                {!approved && (
                  <ButtonLink to="/app/kyc" onClick={onClose} variant="soft" fullWidth leftIcon={<ShieldCheck className="size-4" />}>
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
                />
                {!approved && (
                  <ButtonLink to="/app/kyc" onClick={onClose} variant="soft" fullWidth leftIcon={<ShieldCheck className="size-4" />}>
                    Complete identity verification
                  </ButtonLink>
                )}
              </div>
            )}

            {step === 'review' && (
              <div className="space-y-3">
                <p className="text-[13px] leading-5 text-ink-500">
                  Review the items below. Everything marked done means your salary can be split automatically on payday.
                </p>
                <div className="grid gap-2">
                  {STEPS.slice(0, 4).map((s) => (
                    <div
                      key={s.key}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-[13px] font-medium',
                        doneMap[s.key] ? 'border-success-500/25 bg-success-50 text-success-700' : 'border-ink-200 bg-ink-50 text-ink-600',
                      )}
                    >
                      <span className="flex items-center gap-2">
                        {doneMap[s.key] ? <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> : <span className="size-4 shrink-0 rounded-full border border-ink-300" />}
                        {s.title}
                      </span>
                      {!doneMap[s.key] && (
                        <button
                          type="button"
                          onClick={() => setStep(s.key)}
                          className="text-[12px] font-semibold text-brand-600 hover:underline"
                        >
                          Complete
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {!STEPS.slice(0, 4).every((s) => doneMap[s.key]) && (
                  <p className="text-[12px] leading-5 text-ink-500">
                    You can finish now and complete the remaining steps later — your progress is saved.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                const idx = STEPS.findIndex((s) => s.key === step);
                if (idx > 0) setStep(STEPS[idx - 1].key);
              }}
              disabled={currentIndex === 0}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 disabled:opacity-40"
            >
              <ChevronLeft className="size-4" aria-hidden="true" /> Back
            </button>
            {step !== 'review' && (
              <button
                type="button"
                onClick={() => {
                  const idx = STEPS.findIndex((s) => s.key === step);
                  if (idx < STEPS.length - 1) setStep(STEPS[idx + 1].key);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-brand-600 transition hover:bg-brand-50"
              >
                Skip step <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="flex items-center justify-center gap-1 text-xs text-ink-400">
            <ChevronRight className="size-3.5" aria-hidden="true" /> You can leave and resume later — completed steps are saved.
          </p>
        </div>
      )}
    </Modal>
  );
}

export { Wallet };

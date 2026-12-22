// Kyc page.
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  CheckCircle2,
  Clock3,
  IdCard,
  Info,
  RefreshCw,
  RotateCcw,
  ScanFace,
  ShieldCheck,
  Upload,
  UserRound,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { digitsOnly } from '../lib/validation';
import { formatDateTime, kycStatusLabel } from '../lib/format';
import type { KycCountry, KycStatus, SalaryAccount } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { InlineAlert, PageLoader, ErrorState } from '../components/ui/States';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';

type StepKey = 'profile' | 'identity' | 'liveness';

function isPassed(status?: string | null) {
  return ['passed', 'approved', 'verified', 'success', 'completed', 'done'].includes((status || '').toLowerCase());
}

const STEP_ORDER: StepKey[] = ['profile', 'identity', 'liveness'];

/** KYC verification flow page. */
export default function Kyc() {
  const { refresh, kycApproved, user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [step, setStep] = useState<StepKey>('profile');
  const [approvedOpen, setApprovedOpen] = useState(false);

  const statusQ = useQuery({
    queryKey: ['kyc', 'status'],
    queryFn: () => api<KycStatus>('/kyc/status'),
  });
  const countriesQ = useQuery({
    queryKey: ['kyc', 'countries'],
    queryFn: () => api<KycCountry[]>('/kyc/countries'),
    staleTime: 10 * 60 * 1000,
  });
  const salaryAccountQ = useQuery({
    queryKey: ['salary-account'],
    queryFn: () => api<SalaryAccount>('/salary-account'),
  });

  const status = statusQ.data;
  const countries = countriesQ.data ?? [];

  const invalidateAll = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['kyc'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['salary-account'] }),
      queryClient.invalidateQueries({ queryKey: ['setup'] }),
      queryClient.invalidateQueries({ queryKey: ['profile'] }),
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    ]);
    await refresh();
  }, [queryClient, refresh]);

  // Resume at the API's currentStep.
  useEffect(() => {
    if (!status) return;
    const current = status.currentStep as StepKey | 'complete';
    if (current === 'complete' || status.kycStatus === 'approved') return;
    if (STEP_ORDER.includes(current as StepKey)) {
      setStep(current as StepKey);
    } else if (status.steps.profile.completed && !isPassed(status.steps.identity.status)) {
      setStep('identity');
    } else if (isPassed(status.steps.identity.status) && !isPassed(status.steps.liveness.status)) {
      setStep('liveness');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status?.currentStep, status?.kycStatus]);

  const approved = status?.kycStatus === 'approved' || kycApproved;
  const profileCountry = useMemo(
    () => countries.find((c) => c.code === status?.steps.profile.countryCode) || null,
    [countries, status?.steps.profile.countryCode],
  );
  const region = status?.steps.identity.region || profileCountry?.region || 'nigeria';

  if (statusQ.isLoading) return <PageLoader label="Loading your verification status…" />;
  if (statusQ.isError || !status) {
    return <ErrorState error={statusQ.error} onRetry={() => statusQ.refetch()} title="We could not load your verification status" />;
  }

  const stepCompleted: Record<StepKey, boolean> = {
    profile: !!status.steps.profile.completed,
    identity: isPassed(status.steps.identity.status) || status.kycStatus === 'approved',
    liveness: isPassed(status.steps.liveness.status) || status.kycStatus === 'approved',
  };
  const highestReachable = approved
    ? 2
    : stepCompleted.profile && stepCompleted.identity
      ? 2
      : stepCompleted.profile
        ? 1
        : 0;

  async function onApproved() {
    await invalidateAll();
    setApprovedOpen(true);
  }

  return (
    <div>
      <PageHeader
        title="Complete KYC"
        breadcrumb={[{ label: 'Dashboard', to: '/app' }, { label: 'Onboarding' }]}
      />

      {approved ? (
        <div className="space-y-5">
          <section className="panel overflow-hidden">
            <div className="border-b border-ink-100 bg-gradient-to-br from-success-50 to-white px-5 py-10 text-center sm:px-8">
              <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-white text-success-600 shadow-card">
                <BadgeCheck className="size-8" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-[22px] font-medium tracking-[-0.01em] text-ink-900">Your identity is approved</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-500">
                All mandatory checks passed. Your salary account and financial features are unlocked. Your salary account is provisioned automatically once eligible.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <ButtonLink to="/app" rightIcon={<ArrowRight className="size-4" />}>
                  Go to dashboard
                </ButtonLink>
                <ButtonLink to="/app/settings?tab=salary" variant="secondary">
                  View salary account
                </ButtonLink>
              </div>
            </div>
            <ul className="divide-y divide-ink-100">
              <VerificationCheck label="Profile basics" detail={`${profileCountry?.name || status.steps.profile.countryCode || 'Country'} · ${status.steps.profile.phoneNumber || 'Phone saved'}`} done />
              <VerificationCheck
                label="Identity verification"
                detail={
                  status.steps.identity.method
                    ? `${(status.steps.identity.method || '').toUpperCase()} ${status.steps.identity.maskedIdNumber || ''}`.trim()
                    : 'Identity confirmed'
                }
                done
              />
              <VerificationCheck label="Liveness check" detail="Biometric selfie matched" done />
            </ul>
          </section>

          {salaryAccountQ.data?.actionRequired === 'add_bvn_or_nin' && (
            <SalaryAccountIdentityCard onDone={invalidateAll} />
          )}
        </div>
      ) : (
        <div className="panel p-3 sm:p-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(300px,430px)_1fr]">
            {/* Left panel — step artwork and progress */}
            <aside className="flex flex-col items-center rounded-2xl bg-gradient-to-b from-[#EAF6FF] via-[#F4FAFF] to-[#FBFDFF] px-6 py-10 text-center">
              <span className="relative mb-8 inline-flex size-[92px] items-center justify-center rounded-2xl border border-white bg-white/70 text-brand-500 shadow-[0_10px_30px_-12px_rgba(51,167,245,0.45)]" aria-hidden="true">
                <span className="absolute -left-2.5 top-3 h-[62px] w-16 rounded-lg border border-brand-100 bg-white/70" />
                <span className="absolute -right-2.5 top-5 h-[62px] w-16 rounded-lg border border-brand-100 bg-white/70" />
                <IdCard className="relative size-11" strokeWidth={1.4} />
              </span>
              <ol className="w-full max-w-[280px] text-left" aria-label="Verification steps">
                {([
                  { key: 'profile' as const, label: 'Profile Basics', icon: UserRound },
                  { key: 'identity' as const, label: 'Identity Verification', icon: IdCard },
                  { key: 'liveness' as const, label: 'Biometrics Liveness', icon: ScanFace },
                  { key: 'result' as const, label: 'Verification Result', icon: ShieldCheck },
                ]).map((item, index, arr) => {
                  const isResult = item.key === 'result';
                  const key = item.key as StepKey;
                  const done = !isResult && stepCompleted[key];
                  const active = isResult ? approved || isPassed(status.steps.liveness.status) : item.key === step;
                  const reachable = !isResult && (index <= highestReachable || done);
                  const Icon = item.icon;
                  return (
                    <li key={item.key} className="relative flex items-center gap-3 pb-6 last:pb-0">
                      {index < arr.length - 1 && (
                        <span
                          aria-hidden="true"
                          className={cn('absolute left-[17px] top-9 h-[calc(100%-28px)] w-0.5 rounded-full', done ? 'bg-brand-400' : 'bg-ink-200')}
                        />
                      )}
                      <button
                        type="button"
                        disabled={!reachable || active}
                        onClick={() => reachable && setStep(key)}
                        aria-current={active ? 'step' : undefined}
                        className={cn(
                          'group flex w-full items-center gap-3 text-left',
                          reachable && !active ? 'cursor-pointer' : 'cursor-default',
                        )}
                      >
                        <span
                          className={cn(
                            'relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border transition',
                            active
                              ? 'border-brand-500 bg-brand-500 text-white shadow-[0_6px_16px_-6px_rgba(51,167,245,0.8)]'
                              : done
                                ? 'border-brand-200 bg-brand-50 text-brand-600'
                                : 'border-ink-200 bg-white text-ink-400',
                          )}
                        >
                          {done ? <Check className="size-4" aria-hidden="true" /> : <Icon className="size-4" aria-hidden="true" />}
                        </span>
                        <span
                          className={cn(
                            'text-[15px] font-medium transition',
                            active ? 'text-brand-600' : done ? 'text-ink-700' : 'text-ink-400',
                            reachable && !active && 'group-hover:text-brand-600',
                          )}
                        >
                          {item.label}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-10 max-w-[250px] text-sm leading-6 text-ink-700">
                We&apos;ll use this number for verification and messages about your account.
              </p>
            </aside>

            {/* Right panel — step form */}
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center justify-between px-2 py-2.5 sm:px-4">
                <button
                  type="button"
                  disabled={step === 'profile'}
                  onClick={() => {
                    const idx = STEP_ORDER.indexOf(step);
                    if (idx > 0) setStep(STEP_ORDER[idx - 1]);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg py-1 pr-2 text-sm text-ink-500 transition hover:text-ink-900 disabled:invisible"
                >
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden="true">
                    <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Previous
                </button>
                {step !== 'liveness' && !stepCompleted.liveness && (
                  <button
                    type="button"
                    onClick={() => {
                      const idx = STEP_ORDER.indexOf(step);
                      if (idx < STEP_ORDER.length - 1) setStep(STEP_ORDER[idx + 1]);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg py-1 pl-2 text-sm font-medium text-brand-500 transition hover:text-brand-700"
                  >
                    Skip step
                    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden="true">
                      <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
              </div>

              {(status.kycStatus === 'pending_review' || status.kycStatus === 'pending' ||
                (status.steps.identity.retryAvailableAt && new Date(status.steps.identity.retryAvailableAt).getTime() > Date.now())) && (
                <div className="space-y-3 px-2 pb-4 sm:px-4">
                  {(status.kycStatus === 'pending_review' || status.kycStatus === 'pending') && (
                    <InlineAlert tone="warning" title="Your verification is pending review" className="!border-warn-500/25 !bg-warn-50 !text-warn-700">
                      Your checks were submitted and are awaiting a provider result. Pending is not approval — money movement stays locked until the status becomes Approved. We will notify you when it changes.
                    </InlineAlert>
                  )}
                  {status.steps.identity.retryAvailableAt && new Date(status.steps.identity.retryAvailableAt).getTime() > Date.now() && (
                    <InlineAlert tone="warning" title="Identity verification is on a short cooldown">
                      Too many attempts were made. You can try again after {formatDateTime(status.steps.identity.retryAvailableAt)}.
                    </InlineAlert>
                  )}
                </div>
              )}

              <section className="flex flex-1 flex-col rounded-3xl border border-ink-200 bg-white p-5 sm:p-9">
                {step === 'profile' && (
                  <ProfileStep
                    status={status}
                    countries={countries}
                    onDone={async () => {
                      await invalidateAll();
                      setStep('identity');
                    }}
                  />
                )}
                {step === 'identity' && (
                  <IdentityStep
                    status={status}
                    profileCountry={profileCountry}
                    region={region}
                    onDone={async () => {
                      await invalidateAll();
                      setStep('liveness');
                    }}
                    onRefresh={invalidateAll}
                    onApproved={onApproved}
                    onGoProfile={() => setStep('profile')}
                    onGoLiveness={() => setStep('liveness')}
                  />
                )}
                {step === 'liveness' && (
                  <LivenessStep
                    status={status}
                    onApproved={onApproved}
                    onSubmitted={invalidateAll}
                    onBack={() => setStep('identity')}
                  />
                )}
              </section>

              {step !== 'profile' && status.steps.profile.completed && (
                <p className="mt-3 flex items-start gap-2 px-2 text-xs leading-5 text-ink-500 sm:px-4">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  Your BVN or NIN is sent directly to our approved verification provider and stored masked. PaySplit never exposes it in full.
                </p>
              )}

              {user?.kycStatus !== 'approved' && step !== 'liveness' && status.steps.profile.completed && isPassed(status.steps.identity.status) && (
                <div className="mt-3 flex justify-end px-2 sm:px-4">
                  <Button onClick={() => setStep('liveness')} rightIcon={<ArrowRight className="size-4" />}>
                    Continue to liveness
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Modal
        open={approvedOpen}
        onClose={() => {
          setApprovedOpen(false);
          navigate('/app');
        }}
        hideClose
        size="sm"
      >
        <div className="py-3 text-center">
          <div className="relative mx-auto mb-4 flex size-28 items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 140 140" className="absolute inset-0 size-full text-ink-200">
              {Array.from({ length: 16 }).map((_, i) => (
                <g key={i} transform={`rotate(${i * 22.5} 70 70)`}>
                  <polygon points="70,4 75,40 65,40" fill="currentColor" />
                </g>
              ))}
            </svg>
            <span className="relative flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-[#0B1520] text-white shadow-pop ring-8 ring-white">
              <Check className="size-10" strokeWidth={3} />
            </span>
          </div>
          <h2 className="text-xl font-semibold tracking-[-0.01em] text-ink-900">Identity Approved</h2>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-ink-500">
            Your identity and liveness checks have been authenticated by the provider.
          </p>
          <Button
            size="lg"
            fullWidth
            className="mt-5"
            onClick={() => {
              try {
                sessionStorage.removeItem('paysplit.setupAutoOpened');
              } catch {
                /* storage unavailable */
              }
              setApprovedOpen(false);
              navigate('/app');
            }}
          >
            Continue to Setup Checklist
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function VerificationCheck({ label, detail, done }: { label: string; detail: string; done: boolean }) {
  return (
    <li className="flex items-center gap-3.5 px-5 py-4 sm:px-8">
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full', done ? 'bg-success-100 text-success-700' : 'bg-ink-100 text-ink-400')}>
        {done ? <CheckCircle2 className="size-5" aria-hidden="true" /> : <Clock3 className="size-5" aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink-900">{label}</p>
        <p className="mt-0.5 truncate text-[13px] text-ink-500">{detail}</p>
      </div>
      <Badge tone={done ? 'success' : 'neutral'} dot>
        {done ? 'Passed' : 'Pending'}
      </Badge>
    </li>
  );
}

/* ---------------------------------- Step 1 ---------------------------------- */

function ProfileStep({
  status,
  countries,
  onDone,
}: {
  status: KycStatus;
  countries: KycCountry[];
  onDone: () => Promise<void>;
}) {
  const toast = useToast();
  const [countryCode, setCountryCode] = useState(status.steps.profile.countryCode || 'NG');
  const [phone, setPhone] = useState(
    (status.steps.profile.phoneNumber || '').replace(/^\+\d{1,3}\s?/, ''),
  );
  const [errors, setErrors] = useState<{ countryCode?: string; phone?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const country = countries.find((c) => c.code === countryCode);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!countryCode) next.countryCode = 'Select your country.';
    const digits = digitsOnly(phone);
    if (!digits) next.phone = 'Enter your mobile phone number.';
    else if (digits.length < 7 || digits.length > 15) next.phone = 'Enter a valid mobile number for your country.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await api('/kyc/profile', { method: 'PUT', body: { countryCode, phoneNumber: phone.trim() } });
      toast.success('Profile saved', 'Next: verify your identity with BVN or NIN, or your ID document.');
      await onDone();
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <StepHeading
        title="Profile Basics"
        description="Select your operating region and default currency for salary processing."
      />

      <div className="mt-6 space-y-4">
        {errors.form && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{errors.form}</span>
          </div>
        )}

        <Select
          label="Country"
          value={countryCode}
          onChange={(e) => setCountryCode(e.target.value)}
          error={errors.countryCode}
          hint="Supported launch countries: Nigeria, Ghana, Kenya, South Africa, United Kingdom and United States."
          required
          disabled={status.steps.profile.completed}
        >
          {countries.length === 0 && <option value="">Loading countries…</option>}
          {countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} ({c.dialCode}) · {c.currency}
            </option>
          ))}
        </Select>

        <Input
          label="Mobile Phone Number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="e.g. 803 456 7890"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errors.phone}
          leftIcon={<span className="text-sm font-medium text-ink-500">{country?.dialCode || '+'}</span>}
          hint={
            country?.region === 'nigeria'
              ? 'Nigerian numbers: 10 digits without the country code (e.g. 803 456 7890).'
              : 'Enter your local mobile number, e.g. 7700 900123.'
          }
          required
          disabled={status.steps.profile.completed}
        />

        <div className="flex items-start gap-2.5 rounded-xl bg-brand-50 px-4 py-3 text-[13px] leading-5 text-brand-800">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            {country?.region === 'nigeria'
              ? 'For Nigeria, you will verify with either your BVN or your NIN — you do not need both.'
              : 'For international verification, you will upload your passport or driver’s licence, then complete a liveness check.'}
          </p>
        </div>

        {status.steps.profile.completed ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-success-500/20 bg-success-50 px-4 py-3 text-[13px] leading-5 text-success-700">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>Profile saved: {country?.name || status.steps.profile.countryCode} · {status.steps.profile.phoneNumber}. Continue to identity verification.</span>
          </div>
        ) : null}

        <Button type="submit" size="lg" fullWidth loading={submitting}>
          {submitting ? 'Saving…' : 'Continue'}
        </Button>
      </div>
    </form>
  );
}

/* ---------------------------------- Step 2 ---------------------------------- */

function IdentityStep({
  status,
  profileCountry,
  region,
  onDone,
  onRefresh,
  onApproved,
  onGoProfile,
  onGoLiveness,
}: {
  status: KycStatus;
  profileCountry: KycCountry | null;
  region: string;
  onDone: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onApproved: () => Promise<void>;
  onGoProfile: () => void;
  onGoLiveness: () => void;
}) {
  if (!status.steps.profile.completed) {
    return (
      <div>
        <StepHeading title="Identity verification" description="First, complete your profile basics so we know which check to run." />
        <div className="mt-6 rounded-xl border border-dashed border-ink-200 bg-ink-50/60 px-4 py-6 text-center">
          <p className="text-sm font-semibold text-ink-800">Profile basics not completed yet</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] leading-5 text-ink-500">
            Your country determines whether you verify with a BVN/NIN or an international ID document.
          </p>
          <Button className="mt-4" onClick={onGoProfile}>
            Complete profile basics
          </Button>
        </div>
      </div>
    );
  }

  if (isPassed(status.steps.identity.status)) {
    return (
      <div>
        <StepHeading title="Identity verification" description="Your identity has been confirmed." />
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-success-500/20 bg-success-50 px-4 py-4">
          <CheckCircle2 className="mt-1 size-5 shrink-0 text-success-600" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-success-700">Identity verified</p>
            <p className="mt-0.5 text-[13px] text-success-700/85">
              {status.steps.identity.method ? `${status.steps.identity.method.toUpperCase()} ${status.steps.identity.maskedIdNumber || ''}`.trim() : 'ID confirmed'} · status: {kycStatusLabel(status.steps.identity.status)}
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <Button onClick={onGoLiveness} rightIcon={<ArrowRight className="size-4" />}>
            Continue to liveness check
          </Button>
        </div>
      </div>
    );
  }

  return (
    <IdentityRegionPicker
      status={status}
      region={region}
      countryName={profileCountry?.name || 'your country'}
      onDone={onDone}
      onRefresh={onRefresh}
      onApproved={onApproved}
    />
  );
}

function IdentityRegionPicker({
  status,
  region,
  countryName,
  onDone,
  onRefresh,
  onApproved,
}: {
  status: KycStatus;
  region: string;
  countryName: string;
  onDone: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onApproved: () => Promise<void>;
}) {
  const [regionOverride, setRegionOverride] = useState<'nigeria' | 'international' | null>(null);
  const regionChoice = regionOverride ?? (region === 'international' ? 'international' : 'nigeria');

  return (
    <div>
      <StepHeading
        title="Select Verification Region"
        description="Provide government identification credentials corresponding to your country."
      />

      <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Verification region">
        {(
          [
            { key: 'nigeria', title: 'Nigeria Identity', body: 'BVN + NIN' },
            { key: 'international', title: 'International ID', body: `Passport / Driver's License · ${countryName}` },
          ] as const
        ).map((item) => {
          const active = regionChoice === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setRegionOverride(item.key)}
              className={cn(
                'flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
                active ? 'border-brand-500 bg-brand-50/40 ring-1 ring-brand-500' : 'border-ink-200 bg-white hover:border-ink-300',
              )}
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink-900">{item.title}</span>
                <span className="mt-1 block text-xs text-ink-500">{item.body}</span>
              </span>
              <span
                className={cn(
                  'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
                  active ? 'border-brand-500 bg-brand-500 text-white' : 'border-ink-300 bg-white',
                )}
                aria-hidden="true"
              >
                {active && <span className="size-1.5 rounded-full bg-white" />}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {regionChoice === 'nigeria' ? (
          <NigeriaIdentityForm status={status} onDone={onDone} onRefresh={onRefresh} onApproved={onApproved} />
        ) : (
          <InternationalIdentityForm status={status} countryName={countryName} onDone={onDone} onRefresh={onRefresh} onApproved={onApproved} />
        )}
      </div>
    </div>
  );
}

function NigeriaIdentityForm({
  status,
  onDone,
  onRefresh,
  onApproved,
}: {
  status: KycStatus;
  onDone: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onApproved: () => Promise<void>;
}) {
  const toast = useToast();
  const [method, setMethod] = useState<'bvn' | 'nin'>('bvn');
  const [idNumber, setIdNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const attempts = status.steps.identity.attemptsRemaining;
  const cooldown = status.steps.identity.retryAvailableAt && new Date(status.steps.identity.retryAvailableAt).getTime() > Date.now();
  const blocked = attempts === 0 || !!cooldown;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (idNumber.length !== 11) {
      setError(`Enter your 11-digit ${method.toUpperCase()}.`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api<Record<string, unknown>>('/kyc/identity/nigeria', {
        method: 'POST',
        body: { method, idNumber },
      });
      const nextStatus = String(res?.kycStatus || res?.status || '');
      const nextStep = String(res?.nextStep || '');
      const identityStatus = String(res?.identityStatus || (res as any)?.steps?.identity?.status || '');
      // Confirm with a fresh status read so we only advance when identity is actually verified.
      let fresh: KycStatus | null = null;
      try {
        fresh = await api<KycStatus>('/kyc/status');
      } catch {
        fresh = null;
      }
      const verified =
        nextStatus === 'approved' ||
        identityStatus.toLowerCase() === 'passed' ||
        identityStatus.toLowerCase() === 'verified' ||
        identityStatus.toLowerCase() === 'approved' ||
        nextStep === 'liveness' ||
        nextStep === 'complete' ||
        (fresh?.kycStatus === 'approved') ||
        (fresh ? isPassed(fresh.steps.identity.status) : false) ||
        (fresh?.currentStep === 'liveness' || fresh?.currentStep === 'complete');
      if (nextStatus === 'approved' || (fresh?.kycStatus === 'approved')) {
        toast.success(`${method.toUpperCase()} accepted`, 'Next: complete your liveness (selfie) check.');
        await onApproved();
      } else if (verified) {
        toast.success(`${method.toUpperCase()} accepted`, 'Next: complete your liveness (selfie) check.');
        await onDone();
      } else {
        const reason =
          (typeof res?.message === 'string' && res.message) ||
          fresh?.steps.identity.failureReason ||
          status.steps.identity.failureReason ||
          'Identity not found. Please check the number and try again.';
        setError(reason);
        toast.error ? toast.error('Identity not verified', reason) : null;
        await onRefresh();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const remaining = err.payload?.attemptsRemaining;
        setError(typeof remaining === 'number' ? `${err.message} (${remaining} attempt${remaining === 1 ? '' : 's'} remaining)` : err.message);
      } else {
        setError('We could not verify that number right now. Check your connection and try again.');
      }
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="space-y-4">
        {status.steps.identity.failureReason && !error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700" role="status">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>Last attempt: {status.steps.identity.failureReason}</span>
          </div>
        )}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {cooldown && status.steps.identity.retryAvailableAt && (
          <div className="rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700">
            Too many attempts. You can try again after {formatDateTime(status.steps.identity.retryAvailableAt)}.
          </div>
        )}

        <div>
          <p className="label">
            Select Identity Verification Method <span className="text-danger-500">*</span>
          </p>
          <div className="flex w-full flex-wrap items-center gap-1 rounded-xl bg-ink-100 p-1" role="radiogroup" aria-label="Identity document type">
            {(
              [
                { key: 'bvn', title: 'Bank Verification Number (BVN)' },
                { key: 'nin', title: 'National ID (NIN)' },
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
                    setMethod(item.key);
                    setIdNumber('');
                    setError(null);
                  }}
                  className={cn(
                    'inline-flex h-9 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition',
                    active ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900',
                  )}
                >
                  {item.title}
                </button>
              );
            })}
          </div>
        </div>

        <Input
          label={method === 'bvn' ? 'BVN' : 'NIN'}
          inputMode="numeric"
          placeholder="e.g., 22234918239"
          value={idNumber}
          onChange={(e) => setIdNumber(digitsOnly(e.target.value, 11))}
          maxLength={11}
          hint={
            method === 'bvn'
              ? 'Dial *565*0# on your registered mobile phone to check BVN. Your identifier is strictly encrypted and transmitted via secure TLS to the approved verification provider. It is never logged in plaintext.'
              : 'Dial *346# on your registered mobile phone to check NIN. Your identifier is strictly encrypted and transmitted via secure TLS to the approved verification provider. It is never logged in plaintext.'
          }
          required
          disabled={blocked}
        />

        {typeof attempts === 'number' && (
          <p className={cn('text-xs font-medium', attempts <= 1 ? 'text-danger-600' : 'text-ink-500')}>
            {attempts} attempt{attempts === 1 ? '' : 's'} remaining
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={submitting} disabled={blocked || idNumber.length !== 11}>
          {submitting ? 'Verifying…' : `Verify ${method.toUpperCase()}`}
        </Button>
      </div>
    </form>
  );
}

function InternationalIdentityForm({
  status,
  countryName,
  onDone,
  onRefresh,
  onApproved,
}: {
  status: KycStatus;
  countryName: string;
  onDone: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onApproved: () => Promise<void>;
}) {
  const toast = useToast();
  const [documentType, setDocumentType] = useState<'passport' | 'drivers_license'>('passport');
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const attempts = status.steps.identity.attemptsRemaining;
  const cooldown = status.steps.identity.retryAvailableAt && new Date(status.steps.identity.retryAvailableAt).getTime() > Date.now();
  const blocked = attempts === 0 || !!cooldown;

  function validateFile(file: File | null, label: string): string | null {
    if (!file) return null;
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) return `${label} must be a PNG or JPG image.`;
    if (file.size > 2 * 1024 * 1024) return `${label} must be 2MB or smaller.`;
    return null;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!front) {
      setError('Upload the front of your ID document.');
      return;
    }
    const frontError = validateFile(front, 'Front of document');
    const backError = validateFile(back, 'Back of document');
    if (frontError || backError) {
      setError(frontError || backError);
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('documentType', documentType);
      fd.append('front', front);
      if (back) fd.append('back', back);
      const res = await api<Record<string, unknown>>('/kyc/identity/international', { method: 'POST', formData: fd });
      const nextStatus = String(res?.kycStatus || res?.status || '');
      const nextStep = String(res?.nextStep || '');
      const identityStatus = String(res?.identityStatus || (res as any)?.steps?.identity?.status || '');
      let fresh: KycStatus | null = null;
      try {
        fresh = await api<KycStatus>('/kyc/status');
      } catch {
        fresh = null;
      }
      const verified =
        nextStatus === 'approved' ||
        identityStatus.toLowerCase() === 'passed' ||
        identityStatus.toLowerCase() === 'verified' ||
        identityStatus.toLowerCase() === 'approved' ||
        nextStep === 'liveness' ||
        nextStep === 'complete' ||
        (fresh?.kycStatus === 'approved') ||
        (fresh ? isPassed(fresh.steps.identity.status) : false) ||
        (fresh?.currentStep === 'liveness' || fresh?.currentStep === 'complete');
      if (nextStatus === 'approved' || (fresh?.kycStatus === 'approved')) {
        toast.success('Document uploaded', 'Next: complete your liveness (selfie) check.');
        await onApproved();
      } else if (verified) {
        toast.success('Document uploaded', 'Next: complete your liveness (selfie) check.');
        await onDone();
      } else {
        const reason =
          (typeof res?.message === 'string' && res.message) ||
          fresh?.steps.identity.failureReason ||
          status.steps.identity.failureReason ||
          'Identity not found. Please check your document and try again.';
        setError(reason);
        toast.error('Identity not verified', reason);
        await onRefresh();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'We could not upload your document right now. Try again.');
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="space-y-4">
        {status.steps.identity.failureReason && !error && (
          <div className="rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700">Last attempt: {status.steps.identity.failureReason}</div>
        )}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <p className="label">
            Select Identity Verification Method <span className="text-danger-500">*</span>
          </p>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Document type">
            {(
              [
                { key: 'passport', label: 'Passport' },
                { key: 'drivers_license', label: 'Driver’s License' },
              ] as const
            ).map((item) => {
              const active = documentType === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setDocumentType(item.key)}
                  className={cn(
                    'inline-flex h-11 items-center justify-center rounded-lg border text-sm font-medium transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
                    active ? 'border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-500' : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300',
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-ink-500">Upload your government-issued ID for {countryName}. We only accept the fields needed for your jurisdiction.</p>
        </div>

        <FilePicker
          id="kyc-front"
          label="Front of document"
          required
          file={front}
          onChange={(file) => {
            setFront(file);
            setError(null);
          }}
        />
        <FilePicker
          id="kyc-back"
          label="Back of document"
          optional
          file={back}
          onChange={(file) => {
            setBack(file);
            setError(null);
          }}
          hint={documentType === 'passport' ? 'Optional for passports (photo page is on the front).' : 'Upload the back if your licence has information on both sides.'}
        />

        <Button type="submit" size="lg" fullWidth loading={submitting} disabled={blocked || !front}>
          {submitting ? 'Uploading…' : 'Submit for verification'}
        </Button>
      </div>
    </form>
  );
}

/* ---------------------------------- Step 3 ---------------------------------- */

function LivenessStep({
  status,
  onApproved,
  onSubmitted,
  onBack,
}: {
  status: KycStatus;
  onApproved: () => Promise<void>;
  onSubmitted: () => Promise<void>;
  onBack: () => void;
}) {
  const toast = useToast();
  const [selfie, setSelfie] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const attempts = status.steps.liveness.attemptsRemaining;
  const cooldown = status.steps.liveness.retryAvailableAt && new Date(status.steps.liveness.retryAvailableAt).getTime() > Date.now();
  const blocked = attempts === 0 || !!cooldown;

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
  }, []);

  useEffect(() => () => {
    stopCamera();
    if (preview) URL.revokeObjectURL(preview);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseFile(file: File | null) {
    setError(null);
    if (preview) URL.revokeObjectURL(preview);
    if (!file) {
      setSelfie(null);
      setPreview(null);
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setError('Upload a PNG or JPG selfie.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Selfie must be 2MB or smaller.');
      return;
    }
    setSelfie(file);
    setPreview(URL.createObjectURL(file));
  }

  async function startCamera() {
    setCameraError(null);
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('This browser does not support a camera preview. Upload a selfie photo instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      }, 50);
    } catch {
      setCameraError('We could not access your camera. Allow camera permission in your browser, or upload a selfie photo instead.');
      stopCamera();
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setError('The camera is not ready yet. Wait a moment and try again.');
      return;
    }
    const size = Math.min(video.videoWidth, video.videoHeight);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, (video.videoWidth - size) / 2, (video.videoHeight - size) / 2, size, size, 0, 0, size, size);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError('We could not capture the photo. Try again or upload a selfie instead.');
          return;
        }
        const file = new File([blob], 'selfie.jpg', { type: 'image/jpeg' });
        stopCamera();
        chooseFile(file);
      },
      'image/jpeg',
      0.9,
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    stopCamera();
    if (!selfie) {
      setError('Take a photo or upload a selfie to continue.');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('selfie', selfie);
      const res = await api<Record<string, unknown>>('/kyc/liveness', { method: 'POST', formData: fd });
      const nextStatus = String(res?.kycStatus || res?.status || '');
      if (nextStatus === 'approved') {
        await onApproved();
      } else {
        await onSubmitted();
        toast.info('Liveness submitted', 'Your check is pending a provider result. We will notify you when the status changes.');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const remaining = err.payload?.attemptsRemaining;
        setError(typeof remaining === 'number' ? `${err.message} (${remaining} attempt${remaining === 1 ? '' : 's'} remaining)` : err.message);
      } else {
        setError('We could not complete the liveness check right now. Try again in a moment.');
      }
      await onSubmitted();
    } finally {
      setSubmitting(false);
    }
  }

  if (isPassed(status.steps.liveness.status) && status.kycStatus !== 'approved') {
    return (
      <div>
        <StepHeading title="Liveness check" description="Your selfie was submitted and matched." />
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-4 text-[13px] leading-5 text-warn-700">
          <Clock3 className="mt-1 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Pending review — not yet approved</p>
            <p className="mt-0.5">We are waiting for the final provider result. Money movement stays locked until your overall status becomes Approved. We will notify you when it changes.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <StepHeading
        title="Biometric Liveness Verification"
        description="Ensure you are in good lighting. Look directly into the camera frame."
      />

      <div className="mt-6 space-y-4">
        {status.steps.liveness.failureReason && !error && (
          <div className="rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700">Last attempt: {status.steps.liveness.failureReason}</div>
        )}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {cooldown && status.steps.liveness.retryAvailableAt && (
          <div className="rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700">
            Too many attempts. You can try again after {formatDateTime(status.steps.liveness.retryAvailableAt)}.
          </div>
        )}

        <div className="rounded-2xl border border-ink-200 bg-ink-50/60 p-4 sm:p-5">
          <p className="text-sm font-semibold text-ink-900">Before you start</p>
          <ul className="mt-3 grid gap-2 text-[13px] leading-5 text-ink-600 sm:grid-cols-2">
            {['Find a well-lit spot with an even light.', 'Remove glasses, hats and face coverings.', 'Look straight at the camera with your full face in frame.', 'Use a recent photo — no filters or other people.'].map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-success-600" aria-hidden="true" />
                {tip}
              </li>
            ))}
          </ul>
        </div>

        {!preview && (
          <div className="rounded-2xl border border-dashed border-ink-300 bg-white p-5">
            {cameraOn ? (
              <div className="mx-auto flex max-w-sm flex-col items-center gap-3">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-ink-900">
                  <video ref={videoRef} playsInline muted className="size-full scale-x-[-1] object-cover" aria-label="Camera preview" />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="h-[78%] w-[62%] rounded-[50%] border-4 border-success-500/80 shadow-[0_0_0_999px_rgba(0,0,0,0.3)]" />
                  </div>
                </div>
                <p className="text-center text-xs text-ink-500">Position your face inside the oval</p>
                <div className="flex w-full flex-col gap-2 sm:flex-row">
                  <Button type="button" onClick={capturePhoto} className="flex-1" leftIcon={<Camera className="size-4" />}>
                    Take shot
                  </Button>
                  <Button type="button" variant="secondary" onClick={stopCamera}>
                    Turn off camera
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <ScanFace className="size-7" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold text-ink-900">Take a selfie or upload a photo</p>
                <p className="mt-1 max-w-sm text-[13px] leading-5 text-ink-500">
                  Use your device camera for a live shot, or upload a clear selfie photo (PNG or JPG, up to 2MB).
                </p>
                {cameraError && (
                  <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-warn-50 px-3 py-2 text-left text-xs leading-5 text-warn-700">
                    <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> {cameraError}
                  </p>
                )}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <Button type="button" onClick={startCamera} disabled={blocked} leftIcon={<Camera className="size-4" />}>
                    Take shot with camera
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={blocked} leftIcon={<Upload className="size-4" />}>
                    Upload selfie photo
                  </Button>
                </div>
                <input
                  ref={fileInputRef}
                  id="kyc-selfie"
                  type="file"
                  accept="image/png,image/jpeg"
                  capture="user"
                  className="sr-only"
                  onChange={(e) => {
                    chooseFile(e.target.files?.[0] || null);
                    e.target.value = '';
                  }}
                  aria-label="Upload selfie photo"
                  disabled={blocked}
                />
              </div>
            )}
          </div>
        )}

        {preview && (
          <div className="rounded-2xl border border-ink-200 bg-white p-5">
            <div className="mx-auto flex max-w-sm flex-col items-center gap-3">
              <img src={preview} alt="Selfie preview" className="aspect-square w-full rounded-2xl object-cover" />
              <p className="text-[13px] text-ink-500">Check that your face is clearly visible and well lit.</p>
              <div className="flex w-full flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => {
                    chooseFile(null);
                    void startCamera();
                  }}
                  leftIcon={<RotateCcw className="size-4" />}
                  disabled={blocked}
                >
                  Retake
                </Button>
                <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={blocked} leftIcon={<RefreshCw className="size-4" />}>
                  Choose another
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink-50 px-4 py-3 text-[13px] text-ink-600">
          <span className="flex items-center gap-2">
            <Info className="size-4 shrink-0 text-brand-600" aria-hidden="true" />
            We run the liveness check, then match your selfie to your verified record. Approval is only shown after the provider result is received.
          </span>
          {typeof attempts === 'number' && (
            <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold', attempts <= 1 ? 'bg-danger-50 text-danger-700' : 'bg-white text-ink-700')}>
              {attempts} attempt{attempts === 1 ? '' : 's'} remaining
            </span>
          )}
        </div>

        <div className="flex flex-col-reverse justify-between gap-3 pt-1 sm:flex-row">
          <Button variant="ghost" type="button" onClick={onBack} disabled={submitting}>
            ← Back to identity
          </Button>
          <Button type="submit" loading={submitting} disabled={blocked || !selfie} leftIcon={<ShieldCheck className="size-4" />}>
            {submitting ? 'Checking your selfie…' : 'Submit liveness check'}
          </Button>
        </div>
      </div>
    </form>
  );
}

function FilePicker({
  id,
  label,
  required,
  optional,
  file,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  file: File | null;
  onChange: (file: File | null) => void;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="label flex items-center gap-1">
        <span>{label}</span>
        {required && <span className="text-danger-500" aria-hidden="true">*</span>}
        {optional && <span className="text-xs font-normal text-ink-400">Optional</span>}
      </label>
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-ink-300 bg-ink-50/40 px-4 py-6 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-white text-ink-500 shadow-sm">
          <Upload className="size-5" aria-hidden="true" />
        </span>
        {file ? (
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink-900">{file.name}</p>
            <p className="text-xs text-ink-500">{(file.size / 1024).toFixed(0)} KB</p>
          </div>
        ) : (
          <div>
            <button type="button" onClick={() => document.getElementById(id)?.click()} className="text-sm font-medium text-ink-800 underline-offset-2 hover:underline">
              Click to upload
            </button>
            <p className="mt-1 text-xs text-ink-500">PNG, JPG (up to 2MB)</p>
          </div>
        )}
        {file && (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" type="button" onClick={() => onChange(null)}>
              Remove
            </Button>
            <Button variant="secondary" size="sm" type="button" onClick={() => document.getElementById(id)?.click()}>
              Replace
            </Button>
          </div>
        )}
      </div>
      <input
        id={id}
        type="file"
        accept="image/png,image/jpeg"
        className="sr-only"
        onChange={(e) => {
          onChange(e.target.files?.[0] || null);
          e.target.value = '';
        }}
      />
      {hint && <p className="mt-1.5 text-[13px] leading-5 text-ink-500">{hint}</p>}
    </div>
  );
}

function StepHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex items-start gap-3.5">
      <div>
        <h2 className="text-[24px] font-medium leading-tight tracking-[-0.01em] text-ink-900">{title}</h2>
        <p className="mt-1.5 text-sm leading-6 text-ink-500">{description}</p>
      </div>
    </div>
  );
}

/* -------------------- Salary account identity action card ------------------- */

function SalaryAccountIdentityCard({ onDone }: { onDone: () => Promise<void> }) {
  const toast = useToast();
  const [method, setMethod] = useState<'bvn' | 'nin'>('bvn');
  const [idNumber, setIdNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (idNumber.length !== 11) {
      setError(`Enter your 11-digit ${method.toUpperCase()}.`);
      return;
    }
    setSubmitting(true);
    try {
      await api('/salary-account/identity', { method: 'POST', body: { method, idNumber } });
      toast.success('Details submitted', 'We are retrying your salary account with the updated identity details.');
      setIdNumber('');
      await onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-warn-50 text-warn-600">
          <AlertCircle className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-ink-900">Action needed on your salary account</h2>
          <p className="mt-1 text-[13px] leading-6 text-ink-500">
            Our banking partner needs a BVN or NIN to issue your salary account (for example, if you verified with a passport or your account was rejected). Add one here and we will retry automatically.
          </p>
        </div>
      </div>
      <div className="mt-4 space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Identifier type">
          {(['bvn', 'nin'] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={method === key}
              onClick={() => {
                setMethod(key);
                setIdNumber('');
              }}
              className={cn(
                'flex h-11 items-center justify-center rounded-xl border text-sm font-medium transition',
                method === key ? 'border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-500' : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300',
              )}
            >
              {key.toUpperCase()}
            </button>
          ))}
        </div>
        <Input
          label={`${method.toUpperCase()} number`}
          inputMode="numeric"
          placeholder="Enter 11 digits"
          value={idNumber}
          onChange={(e) => setIdNumber(digitsOnly(e.target.value, 11))}
          maxLength={11}
          required
        />
        <div className="flex justify-end">
          <Button type="submit" loading={submitting} disabled={idNumber.length !== 11}>
            {submitting ? 'Submitting…' : 'Submit & retry salary account'}
          </Button>
        </div>
      </div>
    </form>
  );
}


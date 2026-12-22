// SetPassword page.
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Eye, EyeOff, Lock, Star, X } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button, ButtonLink } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { api, ApiError, errorMessage, setupTokenStore } from '../lib/api';
import { useAuth } from '../lib/auth';
import { PASSWORD_RULES, passwordValid } from '../lib/validation';
import type { AuthResponse } from '../lib/types';

/** Set password page. */
export default function SetPassword() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const setupToken = setupTokenStore.get();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [welcome, setWelcome] = useState<{ firstName?: string } | null>(null);

  const checks = useMemo(() => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(password) })), [password]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!password) next.password = 'Create a password.';
    else if (!passwordValid(password)) next.password = 'Your password does not meet all the requirements below.';
    if (!confirmPassword) next.confirmPassword = 'Confirm your password.';
    else if (password !== confirmPassword) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const res = await api<AuthResponse>('/auth/password/set', {
        method: 'POST',
        token: setupToken,
        body: { password, confirmPassword },
      });
      setupTokenStore.clear();
      setSession(res.accessToken, res);
      setWelcome({ firstName: res.user?.firstName });
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 400)) {
        setErrors({ form: error.message });
      } else {
        setErrors({ form: errorMessage(error) });
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!setupToken && !welcome) {
    return (
      <AuthLayout title="Verification link expired" subtitle="Your email verification session has ended. Verify your email again to create a password.">
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-warn-500/25 bg-warn-50 px-4 py-3 text-[13px] leading-5 text-warn-700">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>For your security, the password setup step expires 15 minutes after you verify your email.</span>
          </div>
          <ButtonLink to="/verify-email" fullWidth size="lg">
            Verify my email again
          </ButtonLink>
          <p className="text-center text-sm text-ink-500">
            Already have a password?{' '}
            <Link to="/login" className="font-semibold text-brand-600 underline-offset-2 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create your password" subtitle="This password protects your salary account and any money movement.">
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {errors.form && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div>
              <span>{errors.form}</span>{' '}
              <Link to="/verify-email" className="font-semibold underline underline-offset-2">
                Send a new code
              </Link>
            </div>
          </div>
        )}

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Create a strong password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          leftIcon={<Lock className="size-4" />}
          required
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="inline-flex size-9 items-center justify-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          }
        />

        <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-xl bg-ink-50 p-4 sm:grid-cols-2" aria-label="Password requirements">
          {checks.map((check) => (
            <li key={check.key} className={`flex items-center gap-2 text-[13px] ${check.passed ? 'text-success-700' : 'text-ink-500'}`}>
              {check.passed ? (
                <Check className="size-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <X className="size-3.5 shrink-0 text-ink-400" aria-hidden="true" />
              )}
              <span>
                {check.label}
                <span className="sr-only">{check.passed ? ' — met' : ' — not met yet'}</span>
              </span>
            </li>
          ))}
        </ul>

        <Input
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={errors.confirmPassword}
          leftIcon={<Lock className="size-4" />}
          required
        />

        <Button type="submit" size="lg" fullWidth loading={submitting}>
          {submitting ? 'Creating your account…' : 'Create password'}
        </Button>
      </form>

      <WelcomeModal
        open={!!welcome}
        firstName={welcome?.firstName}
        onKyc={() => navigate('/app/kyc', { replace: true })}
        onDashboard={() => navigate('/app', { replace: true })}
      />
    </AuthLayout>
  );
}

function WelcomeModal({
  open,
  firstName,
  onKyc,
  onDashboard,
}: {
  open: boolean;
  firstName?: string;
  onKyc: () => void;
  onDashboard: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onKyc}
      hideClose
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onDashboard} className="sm:flex-1">
            Go to Dashboard
          </Button>
          <Button onClick={onKyc} className="sm:flex-1">
            Continue to KYC
          </Button>
        </>
      }
    >
      <div className="py-2 text-center">
        <div className="relative mx-auto mb-4 flex size-24 items-center justify-center" aria-hidden="true">
          <svg viewBox="0 0 120 120" className="absolute inset-0 size-full text-brand-500/15">
            {Array.from({ length: 12 }).map((_, i) => (
              <g key={i} transform={`rotate(${i * 30} 60 60)`}>
                <polygon points="60,6 64,34 56,34" fill="currentColor" />
              </g>
            ))}
          </svg>
          <span className="relative flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-[#0B1520] text-white shadow-pop">
            <Check className="size-7" strokeWidth={3} />
          </span>
        </div>
        <h2 className="text-xl font-semibold tracking-[-0.01em] text-ink-900">
          Welcome to PaySplit{firstName ? `, ${firstName}` : ''}
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-500">
          Your account and security credentials are confirmed. Let&apos;s personalise your profile and set up your salary partitions in under 3 minutes.
        </p>

        <div className="mt-5 grid gap-3 text-left sm:grid-cols-2">
          <div className="rounded-xl border border-ink-200 p-4">
            <span className="inline-flex items-center gap-1 rounded-full bg-ink-50 px-2.5 py-1 text-[11px] font-medium text-ink-500">
              <Star className="size-3" aria-hidden="true" /> Step 1
            </span>
            <p className="mt-2 text-sm font-semibold text-ink-900">Profile &amp; Identity Verification</p>
            <p className="mt-1 text-xs text-ink-500">Biometric liveness</p>
          </div>
          <div className="rounded-xl border border-ink-200 p-4">
            <span className="inline-flex items-center gap-1 rounded-full bg-ink-50 px-2.5 py-1 text-[11px] font-medium text-ink-500">
              <Star className="size-3" aria-hidden="true" /> Step 2
            </span>
            <p className="mt-2 text-sm font-semibold text-ink-900">Setup Checklist</p>
            <p className="mt-1 text-xs text-ink-500">Income, vaults &amp; rules</p>
          </div>
        </div>
      </div>
    </Modal>
  );
}

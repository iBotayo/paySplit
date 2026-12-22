// ForgotPassword page.
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, CheckCircle2, Eye, EyeOff, Lock, Mail, X } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { OtpInput } from '../components/ui/OtpInput';
import { api, ApiError, errorMessage } from '../lib/api';
import { isValidEmail, PASSWORD_RULES, passwordValid } from '../lib/validation';

type Step = 'email' | 'code' | 'reset' | 'done';

/** Forgot password page. */
export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const checks = useMemo(() => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(password) })), [password]);

  async function submitEmail(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldError(null);
    if (!email.trim() || !isValidEmail(email)) {
      setFieldError('Enter the email address linked to your account.');
      return;
    }
    setLoading(true);
    try {
      await api('/auth/password/forgot', { method: 'POST', body: { email: email.trim().toLowerCase() }, skipAuth: true });
      setStep('code');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function submitCode(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (code.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setLoading(true);
    try {
      await api('/auth/password/verify-code', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), code },
        skipAuth: true,
      });
      setStep('reset');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function submitReset(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldError(null);
    if (!passwordValid(password)) {
      setFieldError('Your new password does not meet all the requirements.');
      return;
    }
    if (password !== confirmPassword) {
      setFieldError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await api('/auth/password/reset', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), newPassword: password },
        skipAuth: true,
      });
      setStep('done');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (step === 'done') {
    return (
      <AuthLayout title="Password updated" subtitle="Your password has been changed. You can now sign in with your new password.">
        <div className="space-y-5 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success-50 text-success-600">
            <CheckCircle2 className="size-7" aria-hidden="true" />
          </span>
          <Button size="lg" fullWidth onClick={() => navigate('/login', { replace: true })}>
            Go to sign in
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={step === 'email' ? 'Forgot your password?' : step === 'code' ? 'Enter your reset code' : 'Choose a new password'}
      subtitle={
        step === 'email' ? (
          'Enter your email address and we will send you a 6-digit code to reset your password.'
        ) : step === 'code' ? (
          <>
            If <span className="font-semibold text-ink-800">{email}</span> has a PaySplit account, we sent it a 6-digit code.
          </>
        ) : (
          'Create a strong new password for your account. Signing in again will be required.'
        )
      }
      backTo="/login"
      backLabel="Back to sign in"
    >
      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {step === 'email' && (
        <form onSubmit={submitEmail} noValidate className="space-y-5">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldError}
            leftIcon={<Mail className="size-4" />}
            required
          />
          <Button type="submit" size="lg" fullWidth loading={loading}>
            {loading ? 'Sending code…' : 'Send reset code'}
          </Button>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={submitCode} noValidate className="space-y-5">
          <div>
            <p className="label">6-digit reset code</p>
            <OtpInput value={code} onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} disabled={loading} error={!!error} />
          </div>
          <Button type="submit" size="lg" fullWidth loading={loading} disabled={code.length !== 6}>
            {loading ? 'Verifying…' : 'Verify code'}
          </Button>
          <div className="flex items-center justify-between text-sm text-ink-500">
            <button type="button" onClick={() => setStep('email')} className="font-medium text-brand-600 underline-offset-2 hover:underline">
              Use a different email
            </button>
            <button
              type="button"
              onClick={async () => {
                setError(null);
                try {
                  await api('/auth/password/forgot', { method: 'POST', body: { email: email.trim().toLowerCase() }, skipAuth: true });
                  setCode('');
                } catch (err) {
                  setError(errorMessage(err));
                }
              }}
              className="font-medium text-brand-600 underline-offset-2 hover:underline"
            >
              Resend code
            </button>
          </div>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={submitReset} noValidate className="space-y-5">
          <Input
            label="New password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
                {check.passed ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : <X className="size-3.5 shrink-0 text-ink-400" aria-hidden="true" />}
                {check.label}
              </li>
            ))}
          </ul>
          <Input
            label="Confirm new password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter the new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldError}
            leftIcon={<Lock className="size-4" />}
            required
          />
          <Button type="submit" size="lg" fullWidth loading={loading}>
            {loading ? 'Updating password…' : 'Reset password'}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-ink-500">
        Remembered it?{' '}
        <Link to="/login" className="font-semibold text-brand-600 underline-offset-2 hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

// VerifyEmail page.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { OtpInput } from '../components/ui/OtpInput';
import { api, ApiError, setupTokenStore } from '../lib/api';

interface LocationState {
  email?: string;
  resendIn?: number;
  fromSignup?: boolean;
  notice?: string;
}

/** Email verification page. */
export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) || {};
  const queryEmail = new URLSearchParams(location.search).get('email') || '';
  const [email] = useState(state.email || queryEmail);
  const [emailInput, setEmailInput] = useState(state.email || queryEmail);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(state.notice || null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(state.resendIn ?? 0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    timerRef.current = window.setInterval(() => {
      setCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [cooldown > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const targetEmail = (email || emailInput).trim().toLowerCase();
    if (!targetEmail) {
      setError('Enter the email address you signed up with.');
      return;
    }
    if (code.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api<{ setupToken: string; setupTokenExpiresIn?: number; message?: string }>('/auth/email/verify', {
        method: 'POST',
        body: { email: targetEmail, code },
        skipAuth: true,
      });
      setupTokenStore.set(res.setupToken);
      navigate('/set-password', { replace: true, state: { email: targetEmail } });
    } catch (err) {
      if (err instanceof ApiError) {
        const remaining = err.payload?.attemptsRemaining;
        setError(typeof remaining === 'number' ? `${err.message} (${remaining} attempt${remaining === 1 ? '' : 's'} left)` : err.message);
      } else {
        setError('We could not verify that code. Check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function onResend() {
    const targetEmail = (email || emailInput).trim().toLowerCase();
    if (!targetEmail) {
      setError('Enter the email address you signed up with first.');
      return;
    }
    setResending(true);
    setError(null);
    setInfo(null);
    try {
      const res = await api<{ message?: string; resendAvailableInSeconds?: number }>('/auth/email/resend', {
        method: 'POST',
        body: { email: targetEmail },
        skipAuth: true,
      });
      setCooldown(res.resendAvailableInSeconds ?? 60);
      setInfo(res.message || 'A new code is on its way. Check your inbox and spam folder.');
      setCode('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'We could not resend the code. Try again in a moment.');
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      title="Please check your email"
      subtitle={email ? <>We've sent a code to {email}</> : 'Enter your email address and the 6-digit code we sent you.'}
      backTo="/signup"
      backLabel="Use a different email"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {!email && (
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            required
          />
        )}

        {info && !error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-success-500/20 bg-success-50 px-4 py-3 text-[13px] leading-5 text-success-700" role="status">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <OtpInput value={code} onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} error={!!error} disabled={submitting} />
          <p className="mt-2 text-center text-[13px] text-ink-500">Codes expire 10 minutes after they are sent.</p>
        </div>

        <Button type="submit" size="lg" fullWidth loading={submitting} disabled={code.length !== 6}>
          {submitting ? 'Verifying…' : 'Verify email'}
        </Button>

        <div className="text-center text-[13px] text-ink-500">
          Didn't get a code?{' '}
          {cooldown > 0 ? (
            <span className="font-medium text-ink-700">Resend in {cooldown}s</span>
          ) : (
            <button
              type="button"
              onClick={onResend}
              disabled={resending}
              className="font-semibold text-brand-600 underline-offset-2 hover:underline disabled:opacity-50"
            >
              {resending ? 'Sending…' : 'Click to resend'}
            </button>
          )}
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-ink-500">
        Already verified?{' '}
        <Link to="/login" className="font-semibold text-brand-600 underline-offset-2 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}


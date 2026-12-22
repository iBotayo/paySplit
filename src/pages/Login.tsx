// Login page.
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { isValidEmail } from '../lib/validation';
import type { AuthResponse } from '../lib/types';

/** Login page. */
export default function Login() {
  const { isAuthenticated, setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to="/app" replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = 'Enter your email address.';
    else if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address, like name@example.com.';
    if (!password) nextErrors.password = 'Enter your password.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      const res = await api<AuthResponse>('/auth/login', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password, rememberMe },
        skipAuth: true,
      });
      setSession(res.accessToken, res);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith('/app') ? from : '/app', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'ACCOUNT_SETUP_INCOMPLETE') {
          navigate('/verify-email', {
            state: {
              email: email.trim().toLowerCase(),
              notice: error.message || 'Finish setting up your account. Enter the code we sent to your email.',
            },
          });
          return;
        }
        setErrors({ form: error.message });
      } else {
        setErrors({ form: 'We could not sign you in. Check your connection and try again.' });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Welcome back!" subtitle="Please enter your details, to log in to your account">
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {(location.state as { notice?: string } | null)?.notice && !errors.form && (
          <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-[13px] leading-5 text-brand-800">
            {(location.state as { notice?: string }).notice}
          </div>
        )}
        {errors.form && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{errors.form}</span>
          </div>
        )}

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          leftIcon={<Mail className="size-4" />}
          required
        />

        <div>
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="********"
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
        </div>

        <div className="flex items-center justify-between gap-2">
          <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-ink-600">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="size-4 rounded border-ink-300 text-brand-500 accent-brand-500"
            />
            Remember for 30 days
          </label>
          <Link to="/forgot-password" className="text-sm font-medium text-brand-600 underline-offset-2 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" fullWidth loading={submitting}>
          {submitting ? 'Signing in…' : 'Confirm'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-500">
        Don't have an account?{' '}
        <Link to="/signup" className="font-semibold text-brand-600 underline-offset-2 hover:underline">
          Create One
        </Link>
      </p>
    </AuthLayout>
  );
}

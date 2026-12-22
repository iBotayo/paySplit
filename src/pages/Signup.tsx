// Signup page.
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Mail } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { isValidEmail } from '../lib/validation';

interface SignupErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  form?: string;
}

/** Signup page. */
export default function Signup() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<SignupErrors>({});
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to="/app" replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: SignupErrors = {};
    if (!firstName.trim()) next.firstName = 'Enter your first name.';
    if (!lastName.trim()) next.lastName = 'Enter your last name.';
    if (!email.trim()) next.email = 'Enter your email address.';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address, like name@example.com.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const res = await api<{ message: string; email: string; resendAvailableInSeconds: number }>('/auth/signup', {
        method: 'POST',
        body: { firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim().toLowerCase() },
        skipAuth: true,
      });
      navigate('/verify-email', {
        state: {
          email: res.email || email.trim().toLowerCase(),
          resendIn: res.resendAvailableInSeconds,
          fromSignup: true,
        },
      });
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Create an account" subtitle="Enter your email to create account">
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {errors.form && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-[13px] leading-5 text-danger-700" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div>
              <span>{errors.form}</span>
              {/exist|already|registered/i.test(errors.form) && (
                <>
                  {' '}
                  <Link to="/login" className="font-semibold underline underline-offset-2">
                    Sign in instead
                  </Link>
                </>
              )}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="First Name"
            autoComplete="given-name"
            placeholder="Enter first name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            error={errors.firstName}
            required
          />
          <Input
            label="Last Name"
            autoComplete="family-name"
            placeholder="Enter last name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            error={errors.lastName}
            required
          />
        </div>

        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          leftIcon={<Mail className="size-4" />}
          hint="Use an email you can open now — we will send your verification code there."
          required
        />

        <Button type="submit" size="lg" fullWidth loading={submitting}>
          {submitting ? 'Creating account…' : 'Confirm'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 underline-offset-2 hover:underline">
          Sign In
        </Link>
      </p>
    </AuthLayout>
  );
}

// NotFound page.
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { ButtonLink } from '../components/ui/Button';
import { useAuth } from '../lib/auth';

/** 404 not found page. */
export default function NotFound() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-surface px-4 text-center">
      <Logo to="/" className="mb-8" />
      <span className="flex size-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Compass className="size-8" aria-hidden="true" />
      </span>
      <p className="mt-6 text-sm font-semibold uppercase tracking-[0.12em] text-brand-600">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-ink-900">This page does not exist</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-ink-500">
        The link may be broken, or the page may have moved. Let's get you back to your money.
      </p>
      <div className="mt-7 flex flex-col gap-2 sm:flex-row">
        <ButtonLink to={isAuthenticated ? '/app' : '/'} leftIcon={<ArrowLeft className="size-4" />}>
          {isAuthenticated ? 'Back to dashboard' : 'Back to home'}
        </ButtonLink>
        {!isAuthenticated && (
          <ButtonLink to="/login" variant="secondary">
            Sign in
          </ButtonLink>
        )}
      </div>
      <p className="mt-8 text-xs text-ink-400">
        Need help? Email{' '}
        <Link to="/" className="underline underline-offset-2 hover:text-ink-600">
          support
        </Link>
      </p>
    </div>
  );
}

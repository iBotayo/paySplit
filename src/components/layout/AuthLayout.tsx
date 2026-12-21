import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Logo } from '../ui/Logo';

export function AuthLayout({
  children,
  title,
  subtitle,
  backTo = '/',
  backLabel = 'Back to home',
  wide = false,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: ReactNode;
  backTo?: string;
  backLabel?: string;
  wide?: boolean;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-surface">
      <header className="border-b border-ink-200 bg-white">
        <div className="mx-auto flex h-[66px] w-full max-w-[1440px] items-center justify-between px-4 sm:px-8">
          <Logo to="/" />
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-600 transition hover:bg-ink-50 hover:text-ink-900"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {backLabel}
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-4 py-10 sm:py-14">
        <div className={wide ? 'w-full max-w-xl' : 'w-full max-w-[460px]'}>
          <div className="rounded-3xl border border-ink-200 bg-white p-6 shadow-card sm:p-8">
            {title && (
              <div className="mb-6">
                <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.01em] text-ink-900">{title}</h1>
                {subtitle && <p className="mt-2 text-[15px] leading-6 text-ink-500">{subtitle}</p>}
              </div>
            )}
            {children}
          </div>
          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-ink-500">
            <ShieldCheck className="size-3.5 text-success-600" aria-hidden="true" />
            Bank-grade security. Your identity data is encrypted.
          </p>
        </div>
      </main>

      <footer className="px-5 pb-6 text-center text-xs text-ink-500 sm:px-8">
        <p>
          © {new Date().getFullYear()} PaySplit ·{' '}
          <Link to="/" className="underline-offset-2 hover:text-ink-700 hover:underline">
            Privacy
          </Link>{' '}
          ·{' '}
          <Link to="/" className="underline-offset-2 hover:text-ink-700 hover:underline">
            Terms
          </Link>
        </p>
      </footer>
    </div>
  );
}

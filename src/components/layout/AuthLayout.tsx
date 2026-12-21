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
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-surface">
      {/* Decorative background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-32 -top-40 size-[520px] rounded-full bg-brand-100/70 blur-3xl" />
        <div className="absolute -bottom-48 -left-32 size-[460px] rounded-full bg-brand-50 blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-200 to-transparent" />
      </div>

      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
        <Logo to="/" />
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-600 transition hover:bg-white hover:text-ink-900"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {backLabel}
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center px-4 pb-10 pt-2 sm:pt-6">
        <div className={wide ? 'w-full max-w-xl' : 'w-full max-w-[460px]'}>
          <div className="rounded-3xl border border-white/80 bg-white/95 p-6 shadow-[0_20px_50px_-20px_rgba(16,24,40,0.18)] backdrop-blur sm:p-8">
            {title && (
              <div className="mb-6">
                <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.02em] text-ink-900">{title}</h1>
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

      <footer className="relative z-10 px-5 pb-6 text-center text-xs text-ink-500 sm:px-8">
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

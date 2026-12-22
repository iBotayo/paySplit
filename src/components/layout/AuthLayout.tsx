import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { LogoMark } from '../ui/Logo';

/**
 * Figma presents the auth screens (sign in, create account, verify email) as
 * white modal cards over the blurred landing page. We keep the same dedicated
 * routes but render that modal-over-landing look.
 */
export function AuthLayout({
  children,
  title,
  subtitle,
  backTo = '/',
  backLabel = 'Back',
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
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-[#060D14]">
      {/* Blurred landing backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(90%_80%_at_15%_20%,#12314A_0%,#0A1926_45%,#060D14_100%)]" />
        <div className="absolute -left-24 top-1/4 h-[420px] w-[420px] rounded-full bg-brand-500/25 blur-[130px]" />
        <div className="absolute right-[-120px] top-10 h-[520px] w-[520px] rounded-full bg-[#33A7F5]/20 blur-[150px]" />
        <div className="absolute left-[6%] top-[168px] hidden max-w-[520px] select-none blur-[3px] lg:block">
          <p className="text-[60px] font-semibold leading-[1.05] tracking-[-0.03em] text-white/85">
            We automate salary partitions
          </p>
          <p className="mt-2 text-[60px] font-semibold leading-[1.05] tracking-[-0.03em] text-white/85">
            that ignite financial clarity.
          </p>
        </div>
        <div className="absolute right-[4%] top-[140px] hidden h-[430px] w-[480px] rotate-2 rounded-3xl border border-white/10 bg-white/10 shadow-hero backdrop-blur-md lg:block">
          <div className="flex h-10 items-center gap-1.5 rounded-t-3xl border-b border-white/10 px-4">
            <span className="size-2 rounded-full bg-white/30" />
            <span className="size-2 rounded-full bg-white/30" />
            <span className="size-2 rounded-full bg-white/30" />
          </div>
          <div className="grid h-[calc(100%-2.5rem)] grid-cols-2 gap-3 p-4">
            <div className="rounded-2xl bg-white/15" />
            <div className="space-y-3">
              <div className="h-24 rounded-2xl bg-brand-400/40" />
              <div className="h-24 rounded-2xl bg-white/15" />
              <div className="h-24 rounded-2xl bg-white/15" />
            </div>
          </div>
        </div>
      </div>

      {/* Minimal top bar */}
      <header className="relative z-10">
        <div className="mx-auto flex h-[66px] w-full max-w-[1440px] items-center justify-between px-4 sm:px-8">
          <Link to="/" className="inline-flex items-center gap-2 text-white" aria-label="PaySplit home">
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-500">
              <LogoMark className="size-5" />
            </span>
            <span className="text-[17px] font-semibold tracking-[-0.01em]">PaySplit</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-12 pt-4">
        <div className={wide ? 'w-full max-w-xl' : 'w-full max-w-[430px]'}>
          <div className="relative rounded-2xl bg-white p-6 shadow-pop sm:p-8">
            <Link
              to={backTo}
              className="absolute right-4 top-4 inline-flex size-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 sm:right-5 sm:top-5"
              aria-label={backLabel}
            >
              <X className="size-4" aria-hidden="true" />
            </Link>

            <div className="mb-6 text-center">
              <LogoMark className="mx-auto size-8" />
              {title && (
                <h1 className="mt-3 text-[22px] font-semibold leading-7 tracking-[-0.01em] text-ink-900">{title}</h1>
              )}
              {subtitle && <div className="mt-1.5 text-[13px] leading-5 text-ink-500">{subtitle}</div>}
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

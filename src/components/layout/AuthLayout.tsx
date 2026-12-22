// Layout wrapper for auth pages (login, signup, etc.).
import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { LogoMark } from '../ui/Logo';
import Landing from '../../pages/Landing';

/**
 * Figma presents the auth screens (sign in, create account, verify email) as
 * white modal cards over the landing page. The landing page stays mounted
 * behind the overlay, and the auth card sits on top with a close button.
 */
/** Centered card layout for authentication screens. */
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
  const navigate = useNavigate();
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    backdropRef.current?.setAttribute('inert', '');

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') navigate(backTo);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [backTo, navigate]);

  return (
    <div className="relative min-h-svh overflow-hidden bg-[#0B0D10]">
      {/* Real landing page behind the overlay */}
      <div ref={backdropRef} aria-hidden="true" className="pointer-events-none select-none">
        <Landing />
      </div>

      {/* Dimmed, blurred backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-[#060D14]/75 backdrop-blur-md"
        onClick={() => navigate(backTo)}
      />

      <main className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto px-4 py-8 sm:py-12">
        <div className={`my-auto w-full ${wide ? 'max-w-xl' : 'max-w-[430px]'}`}>
          <div className="relative rounded-2xl bg-white p-6 shadow-pop sm:p-8" role="dialog" aria-modal="true" aria-label={title || 'Account access'}>
            <Link
              to={backTo}
              className="absolute right-4 top-4 inline-flex size-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 sm:right-5 sm:top-5"
              aria-label={backLabel}
            >
              <X className="size-4" aria-hidden="true" />
            </Link>

            <div className="mb-6 text-center">
              <LogoMark className="mx-auto size-8" color="#0B0D10" />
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

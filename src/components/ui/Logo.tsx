import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn';

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white',
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-[18px]">
        <path
          d="M5 8h8.2a2.6 2.6 0 1 1 0 5.2H8.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M7.5 10.5 5 8l2.5-2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path
          d="M19 16h-8.2a2.6 2.6 0 0 1 0-5.2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.85"
        />
        <path
          d="M16.5 13.5 19 16l-2.5 2.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.85"
        />
      </svg>
    </span>
  );
}

export function Logo({
  to = '/',
  className,
  markClassName,
  variant = 'dark',
}: {
  to?: string;
  className?: string;
  markClassName?: string;
  variant?: 'dark' | 'light';
}) {
  return (
    <Link
      to={to}
      className={cn('inline-flex items-center gap-2.5 rounded-lg', className)}
      aria-label="PaySplit home"
    >
      <LogoMark className={markClassName} />
      <span
        className={cn(
          'text-[20px] font-semibold leading-none tracking-[-0.02em]',
          variant === 'light' ? 'text-white' : 'text-ink-900',
        )}
      >
        PaySplit
      </span>
    </Link>
  );
}

// Logo UI component.
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn';

const LOGO_PATHS = [
  'M57.275 20.1C56.675 19.5 55.475 19 54.625 19H47.375C46.525 19 45.325 19.5 44.725 20.1L39.6 25.225C39 25.825 38.5 27.025 38.5 27.875V35.125C38.5 35.975 39 37.175 39.6 37.775L41.5125 39.6875L59.1875 22.0125L57.275 20.1Z',
  'M62.4 25.2249L60.5125 23.3374L42.8375 41.0124L44.725 42.8999C45.325 43.4999 46.525 43.9999 47.375 43.9999H54.625C55.475 43.9999 56.675 43.4999 57.275 42.8999L62.4 37.7749C63 37.1749 63.5 35.9749 63.5 35.1249V27.8749C63.5 27.0249 63 25.8249 62.4 25.2249Z',
  'M39.1125 42.0875C38.75 42.45 38.75 43.05 39.1125 43.4125C39.3 43.6 39.5375 43.6875 39.775 43.6875C40.0125 43.6875 40.25 43.6 40.4375 43.4125L42.8375 41.0125L41.5125 39.6875L39.1125 42.0875Z',
  'M62.9125 20.9375C63.275 20.575 63.275 19.975 62.9125 19.6125C62.55 19.25 61.95 19.25 61.5875 19.6125L59.1875 22.0125L60.5125 23.3375L62.9125 20.9375Z',
];

/** PaySplit logo mark SVG. */
export function LogoMark({ className, color = '#33A7F5' }: { className?: string; color?: string }) {
  return (
    <span
      className={cn('inline-flex size-8 shrink-0 items-center justify-center', className)}
      aria-hidden="true"
    >
      <svg viewBox="38 19 26 26" fill="none" className="size-8">
        {LOGO_PATHS.map((d, i) => (
          <path key={i} d={d} fill={color} />
        ))}
      </svg>
    </span>
  );
}

/** PaySplit logo with link. */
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

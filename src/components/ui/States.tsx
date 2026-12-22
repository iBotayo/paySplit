// States UI component.
import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, Loader2, RefreshCw, WifiOff } from 'lucide-react';
import { ApiError } from '../../lib/api';
import { Button } from './Button';
import { cn } from '../../lib/cn';

/** Spinning loader indicator. */
export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <Loader2 className={cn('size-5 animate-spin text-brand-500', className)} aria-hidden="true" />
      {label && <span className="text-sm text-ink-600">{label}</span>}
      <span className="sr-only">{label || 'Loading'}</span>
    </span>
  );
}

/** Full-area loading placeholder. */
export function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 py-16" role="status">
      <Loader2 className="size-7 animate-spin text-brand-500" aria-hidden="true" />
      <p className="text-sm text-ink-500">{label}</p>
    </div>
  );
}

/** Skeleton loading placeholder. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}

/** Empty-state illustration with title and action. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        {icon || <Inbox className="size-6" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-ink-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-6 text-ink-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Error-state block with retry action. */
export function ErrorState({
  error,
  onRetry,
  title = 'We could not load this',
  compact = false,
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
  compact?: boolean;
}) {
  const status = error instanceof ApiError ? error.status : 0;
  const isNetwork = status === 0 || status === 408;
  const message =
    error instanceof Error && error.message
      ? error.message
      : 'Something went wrong while loading this page. Please try again.';
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-danger-100 bg-danger-50/40 px-6 text-center',
        compact ? 'py-6' : 'py-12',
      )}
      role="alert"
    >
      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-danger-100 text-danger-600">
        {isNetwork ? <WifiOff className="size-5" aria-hidden="true" /> : <AlertTriangle className="size-5" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-ink-900">{isNetwork ? 'Connection problem' : title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-6 text-ink-600">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry} leftIcon={<RefreshCw className="size-3.5" />}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Inline alert banner with tone styling. */
export function InlineAlert({
  tone = 'info',
  title,
  children,
  action,
  className,
}: {
  tone?: 'info' | 'warning' | 'danger' | 'success';
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const toneStyles = {
    info: 'border-brand-200 bg-brand-50/70 text-brand-900',
    warning: 'border-warn-500/25 bg-warn-50 text-warn-700',
    danger: 'border-danger-500/20 bg-danger-50 text-danger-700',
    success: 'border-success-500/20 bg-success-50 text-success-700',
  }[tone];
  const icon = {
    info: <AlertTriangle className="size-4" aria-hidden="true" />,
    warning: <AlertTriangle className="size-4" aria-hidden="true" />,
    danger: <AlertTriangle className="size-4" aria-hidden="true" />,
    success: <AlertTriangle className="size-4" aria-hidden="true" />,
  }[tone];
  return (
    <div className={cn('flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between', toneStyles, className)}>
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0">{icon}</span>
        <div className="min-w-0 leading-5">
          {title && <p className="font-semibold">{title}</p>}
          {children && <div className={cn(title ? 'mt-0.5 opacity-90' : undefined)}>{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

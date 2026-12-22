// Badge UI component.
import type { ReactNode } from 'react';
import { CheckCircle2, Clock3, AlertTriangle, XCircle, Info, MinusCircle } from 'lucide-react';
import { cn } from '../../lib/cn';
import type { Tone } from '../../lib/format';

const tones: Record<Tone, string> = {
  success: 'bg-success-50 text-success-700 ring-success-500/20',
  pending: 'bg-warn-50 text-warn-700 ring-warn-500/20',
  danger: 'bg-danger-50 text-danger-700 ring-danger-500/20',
  warning: 'bg-warn-50 text-warn-700 ring-warn-500/20',
  neutral: 'bg-ink-100 text-ink-600 ring-ink-300/50',
  info: 'bg-brand-50 text-brand-700 ring-brand-500/20',
};

const icons: Record<Tone, ReactNode> = {
  success: <CheckCircle2 className="size-3.5" aria-hidden="true" />,
  pending: <Clock3 className="size-3.5" aria-hidden="true" />,
  danger: <XCircle className="size-3.5" aria-hidden="true" />,
  warning: <AlertTriangle className="size-3.5" aria-hidden="true" />,
  neutral: <MinusCircle className="size-3.5" aria-hidden="true" />,
  info: <Info className="size-3.5" aria-hidden="true" />,
};

/** Pill badge with tone-based colors and optional icon/dot. */
export function Badge({
  tone = 'neutral',
  children,
  icon,
  dot = false,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  icon?: boolean;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset',
        tones[tone],
        className,
      )}
    >
      {icon ? icons[tone] : dot ? <span className="size-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

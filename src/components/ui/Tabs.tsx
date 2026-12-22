// Tabs UI component.
import { cn } from '../../lib/cn';

/** Tab item definition. */
export interface TabItem<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

/** Horizontal tab list. */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
  ariaLabel = 'Tabs',
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      className={cn('no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-ink-100 p-1', className)}
      role="tablist"
      aria-label={ariaLabel}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
              active ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800',
            )}
          >
            {item.label}
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
                  active ? 'bg-brand-50 text-brand-700' : 'bg-ink-200/70 text-ink-500',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Filter pill buttons. */
export function FilterPills<T extends string>({
  items,
  value,
  onChange,
  ariaLabel = 'Filters',
  className,
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn('no-scrollbar flex gap-2 overflow-x-auto', className)} role="tablist" aria-label={ariaLabel}>
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25',
              active
                ? 'border-brand-500 bg-brand-50 text-brand-700'
                : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300 hover:text-ink-900',
            )}
          >
            {item.label}
            {typeof item.count === 'number' && <span className="text-[11px] opacity-70">{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

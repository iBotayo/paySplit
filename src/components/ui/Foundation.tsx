// Foundation UI component.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { pageRange } from '../../lib/format';

/** Pagination control with page window and prev/next. */
export function Pagination({
  page,
  pages,
  total,
  limit,
  onPage,
  className,
}: {
  page: number;
  pages: number;
  total: number;
  limit: number;
  onPage: (page: number) => void;
  className?: string;
}) {
  if (total === 0) return null;
  const { from, to } = pageRange(page, limit, total);
  const safePages = Math.max(1, pages);
  const windowPages: number[] = [];
  const start = Math.max(1, Math.min(page - 1, safePages - 2));
  for (let i = start; i <= Math.min(safePages, start + 2); i++) windowPages.push(i);

  return (
    <div className={cn('flex flex-col items-center justify-between gap-3 sm:flex-row', className)}>
      <p className="text-[13px] text-ink-500">
        Showing <span className="text-ink-700">{from}</span>–<span className="text-ink-700">{to}</span> of <span className="text-ink-700">{total}</span> activity entries
      </p>
      {safePages > 1 && (
        <nav className="flex items-center gap-1.5" aria-label="Pagination">
          <button
            type="button"
            onClick={() => onPage(page - 1)}
            disabled={page <= 1}
            className="inline-flex size-9 items-center justify-center rounded-full border border-ink-200 bg-white text-ink-600 transition hover:bg-ink-50 disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          {windowPages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPage(p)}
              aria-current={p === page ? 'page' : undefined}
              className={cn(
                'inline-flex size-9 items-center justify-center rounded-full text-[13px] font-medium transition',
                p === page ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-ink-100',
              )}
            >
              {p}
            </button>
          ))}
          {safePages > start + 2 && <span className="px-1 text-ink-400">…</span>}
          {safePages > start + 2 && (
            <button
              type="button"
              onClick={() => onPage(safePages)}
              className={cn(
                'inline-flex size-9 items-center justify-center rounded-full text-[13px] font-medium transition',
                safePages === page ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-ink-100',
              )}
            >
              {safePages}
            </button>
          )}
          <button
            type="button"
            onClick={() => onPage(page + 1)}
            disabled={page >= safePages}
            className="inline-flex size-9 items-center justify-center rounded-full border border-ink-200 bg-white text-ink-600 transition hover:bg-ink-50 disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}

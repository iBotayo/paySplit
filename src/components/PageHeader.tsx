// Page heading with breadcrumb and optional actions.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

/**
 * Figma page heading: title, breadcrumb line ("Dashboard / Page"), optional actions on the right.
 */
export function PageHeader({
  title,
  description,
  actions,
  backTo,
  backLabel = 'Back',
  breadcrumb,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  backTo?: string;
  backLabel?: string;
  breadcrumb?: Array<{ label: string; to?: string }>;
}) {
  const crumbs =
    breadcrumb ??
    (backTo
      ? [
          { label: 'Dashboard', to: '/app' },
          { label: 'Destinations', to: '/app/wallets' },
          { label: title },
        ]
      : [{ label: 'Dashboard', to: '/app' }, { label: title }]);

  return (
    <div className="mb-6">
      {backTo && (
        <Link
          to={backTo}
          className="mb-3 inline-flex items-center gap-1 rounded-lg text-[13px] font-medium text-ink-500 transition hover:text-ink-900"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          {backLabel}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.01em] text-ink-900 sm:text-[26px]">{title}</h1>
          <nav aria-label="Breadcrumb" className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px]">
            {crumbs.map((crumb, index) => (
              <span key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1.5">
                {index > 0 && <span className="text-ink-300" aria-hidden="true">/</span>}
                {crumb.to ? (
                  <Link to={crumb.to} className="text-brand-500 transition hover:underline">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-ink-500" aria-current="page">
                    {crumb.label}
                  </span>
                )}
              </span>
            ))}
          </nav>
          {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-500">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

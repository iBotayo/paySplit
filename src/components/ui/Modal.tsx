// Modal UI component.
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';

const sizes = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
  full: 'max-w-4xl',
};

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Props for the Modal component. */
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof sizes;
  /** Hide the close icon (e.g. for forced flows). */
  hideClose?: boolean;
  className?: string;
  icon?: ReactNode;
  /** Where to place the dialog. `top-end` puts it at the top-right on desktop and top-center on mobile. `top-end-desktop` keeps the default mobile position and puts it at the top-right on desktop. */
  placement?: 'center' | 'top-end' | 'top-end-desktop';
}

/** Modal dialog with focus trap and placement options. */
export function Modal({ open, onClose, title, description, children, footer, size = 'md', hideClose, className, icon, placement = 'center' }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const onKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!open) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (nodes.length === 0) {
        event.preventDefault();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [open, onClose],
  );

  useEffect(() => {
    if (!open) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    const timer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const auto = panel.querySelector<HTMLElement>('[data-autofocus]');
      const target = auto || panel.querySelector<HTMLElement>(FOCUSABLE) || panel;
      target.focus({ preventScroll: true });
    }, 30);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocused.current?.focus?.({ preventScroll: true });
    };
  }, [open, onKeyDown]);

  if (!open) return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-[70] flex p-4 sm:p-6',
        placement === 'top-end'
          ? 'items-start justify-center sm:justify-end'
          : placement === 'top-end-desktop'
            ? 'items-end justify-center sm:items-start sm:justify-end'
            : 'items-end justify-center sm:items-center',
      )}
    >
      <div
        className="absolute inset-0 bg-ink-900/45 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        aria-describedby={description ? 'modal-description' : undefined}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-pop outline-none animate-slide-up sm:rounded-2xl',
          sizes[size],
          className,
        )}
      >
        {(title || !hideClose) && (
          <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-5 sm:px-7 sm:pt-6">
            <div className="flex min-w-0 items-start gap-3">
              {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
              <div className="min-w-0">
                {title && (
                  <h2 id="modal-title" className="text-lg font-semibold leading-7 tracking-[-0.01em] text-ink-900">
                    {title}
                  </h2>
                )}
                {description && (
                  <p id="modal-description" className="mt-1 text-sm leading-6 text-ink-500">
                    {description}
                  </p>
                )}
              </div>
            </div>
            {!hideClose && (
              <button
                type="button"
                onClick={onClose}
                className="-mr-1.5 -mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
                aria-label="Close dialog"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4 sm:px-7">{children}</div>
        {footer && (
          <div className="flex flex-col-reverse gap-3 border-t border-ink-200 bg-ink-50/50 px-6 py-4 sm:flex-row sm:justify-end sm:px-7">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

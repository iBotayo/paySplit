// Input UI component.
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

interface FieldWrapProps {
  id: string;
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

/** Wrapper rendering label, input and error/hint. */
export function FieldWrap({ id, label, hint, error, required, optional, className, children }: FieldWrapProps) {
  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label htmlFor={id} className="label flex items-center gap-1">
          <span>{label}</span>
          {required && (
            <span className="text-danger-500" aria-hidden="true">
              *
            </span>
          )}
          {optional && <span className="text-xs font-normal text-ink-400">Optional</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-[13px] text-danger-600" role="alert">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] leading-5 text-ink-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Props for the Input component. */
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  wrapClassName?: string;
}

/** Text input with label, hint and error display. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, optional, leftIcon, rightSlot, className, wrapClassName, id, required, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <FieldWrap id={inputId} label={label} hint={hint} error={error} required={required} optional={optional} className={wrapClassName}>
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className={cn(
            'input-base',
            leftIcon ? 'pl-11' : undefined,
            rightSlot ? 'pr-12' : undefined,
            error && 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/15',
            className,
          )}
          {...rest}
        />
        {rightSlot && <span className="absolute right-2 top-1/2 -translate-y-1/2">{rightSlot}</span>}
      </div>
    </FieldWrap>
  );
});

/** Props for the Select component. */
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  wrapClassName?: string;
  children: ReactNode;
}

/** Styled select dropdown. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, optional, className, wrapClassName, id, required, children, ...rest },
  ref,
) {
  const autoId = useId();
  const selectId = id || autoId;
  return (
    <FieldWrap id={selectId} label={label} hint={hint} error={error} required={required} optional={optional} className={wrapClassName}>
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined}
          className={cn(
            'input-base cursor-pointer appearance-none pr-10',
            error && 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/15',
            className,
          )}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
      </div>
    </FieldWrap>
  );
});

/** Props for the Textarea component. */
export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  wrapClassName?: string;
}

/** Multi-line text input. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, optional, className, wrapClassName, id, required, ...rest },
  ref,
) {
  const autoId = useId();
  const areaId = id || autoId;
  return (
    <FieldWrap id={areaId} label={label} hint={hint} error={error} required={required} optional={optional} className={wrapClassName}>
      <textarea
        ref={ref}
        id={areaId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${areaId}-error` : hint ? `${areaId}-hint` : undefined}
        className={cn(
          'min-h-[96px] w-full rounded-xl border border-ink-300 bg-white px-3.5 py-3 text-[15px] text-ink-900 transition placeholder:text-ink-400 hover:border-ink-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15',
          error && 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/15',
          className,
        )}
        {...rest}
      />
    </FieldWrap>
  );
});

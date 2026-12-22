// OtpInput UI component.
import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { cn } from '../../lib/cn';

/** One-time code input with paste and keyboard support. */
export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled,
  autoFocus = true,
  error,
  label = 'Verification code',
}: {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  error?: boolean;
  label?: string;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const chars = value.padEnd(length, ' ').slice(0, length).split('');

  function setChar(index: number, char: string) {
    const next = chars.map((c, i) => (i === index ? char : c === ' ' ? '' : c));
    const joined = next.join('').replace(/\s+$/g, '').slice(0, length);
    onChange(joined.replace(/\D/g, ''));
  }

  function handleInput(index: number, raw: string) {
    const digits = raw.replace(/\D/g, '');
    if (!digits) {
      setChar(index, '');
      return;
    }
    if (digits.length > 1) {
      const next = (value.slice(0, index) + digits).slice(0, length);
      onChange(next);
      const focusIndex = Math.min(index + digits.length, length - 1);
      refs.current[focusIndex]?.focus();
      return;
    }
    setChar(index, digits);
    if (index < length - 1) refs.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (chars[index] !== ' ') {
        setChar(index, '');
      } else if (index > 0) {
        refs.current[index - 1]?.focus();
        const copy = value.split('');
        copy.pop();
        onChange(copy.join(''));
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowRight' && index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const digits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!digits) return;
    onChange(digits);
    refs.current[Math.min(digits.length, length - 1)]?.focus();
  }

  return (
    <div role="group" aria-label={label}>
      <div className="flex justify-between gap-2 sm:gap-3">
        {Array.from({ length }).map((_, index) => (
          <input
            key={index}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={length}
            autoFocus={autoFocus && index === 0}
            disabled={disabled}
            aria-label={`${label} digit ${index + 1}`}
            aria-invalid={error || undefined}
            value={chars[index] === ' ' ? '' : chars[index]}
            onChange={(e) => handleInput(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.target.select()}
            className={cn(
              'h-14 w-full max-w-[56px] rounded-xl border bg-white text-center text-xl font-semibold text-ink-900 transition focus:outline-none focus:ring-4 disabled:bg-ink-50',
              error
                ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/15'
                : 'border-ink-300 focus:border-brand-500 focus:ring-brand-500/15',
            )}
          />
        ))}
      </div>
    </div>
  );
}

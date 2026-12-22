// Avatar UI component.
import { cn } from '../../lib/cn';
import { getInitials } from '../../lib/format';

/** Avatar with initials fallback and optional image. */
export function Avatar({
  firstName,
  lastName,
  src,
  size = 'md',
  className,
}: {
  firstName?: string | null;
  lastName?: string | null;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizes = {
    xs: 'size-7 text-[10px]',
    sm: 'size-9 text-xs',
    md: 'size-10 text-sm',
    lg: 'size-14 text-lg',
  };
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 font-semibold text-brand-700',
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {src ? (
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        getInitials(firstName, lastName)
      )}
    </span>
  );
}

/** Avatar showing initials or an icon with a colored background. */
export function NameAvatar({
  name,
  color,
  className,
  icon,
}: {
  name: string;
  color?: string;
  className?: string;
  icon?: React.ReactNode;
}) {
  const initials = getInitials(name.split(' ')[0], name.split(' ')[1]);
  return (
    <span
      className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold', className)}
      style={color ? { backgroundColor: `${color}1A`, color } : undefined}
      aria-hidden="true"
    >
      {icon || initials}
    </span>
  );
}

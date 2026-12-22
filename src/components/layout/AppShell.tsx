// App shell: sidebar navigation, top bar, sign-out modal, and route outlet.
import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  BellRing,
  ChartNoAxesColumn,
  CheckCheck,
  ChevronDown,
  CircleUserRound,
  History,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cn } from '../../lib/cn';
import { formatTimeAgo, kycStatusLabel } from '../../lib/format';
import type { NotificationsResponse, SalaryAccount } from '../../lib/types';
import { Logo } from '../ui/Logo';
import { Avatar } from '../ui/Avatar';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

const PRIMARY_NAV: Array<{ to: string; label: string; end?: boolean }> = [
  { to: '/app', label: 'Dashboard', end: true },
  { to: '/app/transactions', label: 'Transactions' },
  { to: '/app/wallets', label: 'My Wallet' },
  { to: '/app/split-rules', label: 'Split Rules' },
];

const MORE_NAV: Array<{ to: string; label: string; icon: typeof Bell }> = [
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/split-runs', label: 'Split history', icon: History },
  { to: '/app/analytics', label: 'Analytics', icon: ChartNoAxesColumn },
  { to: '/app/beneficiaries', label: 'Beneficiaries', icon: Users },
  { to: '/app/kyc', label: 'Verification', icon: ShieldCheck },
  { to: '/app/settings', label: 'Profile & settings', icon: CircleUserRound },
];

function useOutsideClose(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);
  return ref;
}

function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const ref = useOutsideClose(open, () => setOpen(false));

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', 'bell'],
    queryFn: () => api<NotificationsResponse>('/notifications', { query: { limit: 6 } }),
    staleTime: 30000,
  });

  const markAll = useMutation({
    mutationFn: () => api('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const markOne = useMutation({
    mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const unread = data?.unreadCount ?? 0;
  const items = data?.data ?? [];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex size-10 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-700 transition hover:bg-ink-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Bell className="size-[18px]" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-danger-500 px-1 text-[10px] font-bold leading-4 text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-pop animate-slide-up">
          <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
            <p className="text-sm font-semibold text-ink-900">Notifications</p>
            <button
              type="button"
              onClick={() => markAll.mutate()}
              disabled={unread === 0 || markAll.isPending}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-brand-600 transition hover:bg-brand-50 disabled:opacity-40"
            >
              <CheckCheck className="size-3.5" aria-hidden="true" /> Mark all read
            </button>
          </div>
          <div className="max-h-[340px] overflow-y-auto">
            {isLoading ? (
              <div className="space-y-3 p-4">
                <div className="skeleton h-4 w-3/4" />
                <div className="skeleton h-3 w-full" />
                <div className="skeleton h-4 w-2/3" />
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-ink-100 text-ink-400">
                  <BellRing className="size-5" aria-hidden="true" />
                </span>
                <p className="text-sm font-medium text-ink-800">You are all caught up</p>
                <p className="mt-1 text-xs leading-5 text-ink-500">Salary, split and transfer updates will appear here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-ink-100">
                {items.map((n) => {
                  const isRead = n.read ?? n.isRead ?? false;
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isRead) markOne.mutate(n.id);
                          setOpen(false);
                          navigate('/app/notifications');
                        }}
                        className={cn('flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-ink-50', !isRead && 'bg-brand-50/40')}
                      >
                        <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', isRead ? 'bg-transparent' : 'bg-brand-500')} aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-ink-900">{n.title || 'Notification'}</span>
                          <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-ink-500">{n.message || n.body || ''}</span>
                          <span className="mt-1 block text-[11px] text-ink-400">{formatTimeAgo(n.createdAt)}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <Link
            to="/app/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-ink-100 px-4 py-3 text-center text-[13px] font-medium text-brand-600 hover:bg-brand-50/50"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}

function SearchButton() {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const navigate = useNavigate();
  const ref = useOutsideClose(open, () => setOpen(false));

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-10 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-700 transition hover:bg-ink-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
        aria-label="Search transactions"
        aria-expanded={open}
      >
        <Search className="size-[18px]" aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(92vw,340px)] rounded-2xl border border-ink-200 bg-white p-3 shadow-pop animate-slide-up">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setOpen(false);
              navigate(term.trim() ? `/app/transactions?search=${encodeURIComponent(term.trim())}` : '/app/transactions');
              setTerm('');
            }}
          >
            <label htmlFor="global-search" className="sr-only">
              Search transactions
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <input
                id="global-search"
                type="search"
                autoFocus
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Search transactions, references…"
                className="input-base h-11 pl-9 text-sm"
              />
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function ProfileMenu({ onSignOut }: { onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const { user, kycApproved } = useAuth();
  const navigate = useNavigate();
  const ref = useOutsideClose(open, () => setOpen(false));
  const approved = kycApproved || user?.kycStatus === 'approved';
  const displayName = user ? user.firstName : 'Account';
  const { data: salaryAccount } = useQuery({
    queryKey: ['salary-account'],
    queryFn: () => api<SalaryAccount>('/salary-account'),
    enabled: open,
    staleTime: 30000,
  });

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-xl border border-ink-200 bg-white py-1.5 pl-1.5 pr-2 transition hover:bg-ink-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Account menu"
      >
        <Avatar firstName={user?.firstName} lastName={user?.lastName} src={user?.profileImageUrl} size="sm" className="size-7 text-[11px]" />
        <span className="hidden max-w-[110px] truncate text-sm font-medium text-ink-900 sm:block">{displayName}</span>
        <ChevronDown className="hidden size-3.5 text-ink-400 sm:block" aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(92vw,312px)] overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-pop animate-slide-up">
          <div className="flex items-start gap-3 border-b border-ink-100 p-4">
            <Avatar firstName={user?.firstName} lastName={user?.lastName} src={user?.profileImageUrl} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-900">{user ? `${user.firstName} ${user.lastName}` : 'Your account'}</p>
              <p className="truncate text-xs text-ink-500">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="-mr-1 -mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-900"
              aria-label="Close account menu"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <dl className="space-y-2 border-b border-ink-100 px-4 py-3 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-500">Account Number</dt>
              <dd className="font-medium tabular-nums text-ink-900">{salaryAccount?.accountNumber || '—'}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-500">Account Name</dt>
              <dd className="truncate font-medium text-ink-900">{salaryAccount?.accountName || (user ? `${user.firstName} ${user.lastName}` : '—')}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-500">Account Type</dt>
              <dd className="font-medium text-ink-900">PaySplit Salary Account</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-500">Status</dt>
              <dd>
                <Badge tone={approved ? 'success' : 'pending'} dot>
                  {approved ? 'Verified' : kycStatusLabel(user?.kycStatus)}
                </Badge>
              </dd>
            </div>
          </dl>
          <div className="p-1.5">
            {MORE_NAV.filter((item) => item.to !== '/app/settings').map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-ink-700 transition hover:bg-ink-50"
              >
                <item.icon className="size-4 text-ink-400" aria-hidden="true" />
                {item.label}
              </Link>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-ink-100 p-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              leftIcon={<LogOut className="size-4" />}
            >
              Log Out
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setOpen(false);
                navigate('/app/settings');
              }}
            >
              View Profile
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, kycApproved } = useAuth();
  const { data: bell } = useQuery({
    queryKey: ['notifications', 'bell'],
    queryFn: () => api<NotificationsResponse>('/notifications', { query: { limit: 1 } }),
    staleTime: 30000,
    enabled: open,
  });
  const unread = bell?.unreadCount ?? 0;
  const approved = kycApproved || user?.kycStatus === 'approved';

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] lg:hidden">
      <div className="absolute inset-0 bg-ink-900/40 animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div className="absolute inset-y-0 left-0 w-[290px] max-w-[86vw] overflow-y-auto bg-white p-5 shadow-pop" role="dialog" aria-modal="true" aria-label="Navigation menu">
        <div className="flex items-center justify-between">
          <Logo to="/app" />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-9 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100"
            aria-label="Close navigation"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <nav className="mt-6" aria-label="Main navigation">
          <ul className="space-y-1">
            {PRIMARY_NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'block rounded-xl px-4 py-3 text-[15px] font-medium transition',
                      isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-700 hover:bg-ink-50',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <p className="mt-6 px-4 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">More</p>
          <ul className="space-y-0.5">
            {MORE_NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-ink-600 transition hover:bg-ink-50"
                >
                  <item.icon className="size-[18px] text-ink-400" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {item.to === '/app/notifications' && unread > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1.5 text-[11px] font-semibold text-white">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                  {item.to === '/app/kyc' && !approved && <span className="size-2 rounded-full bg-warn-500" aria-label="Verification pending" />}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

/** Main app layout with sidebar, top bar and sign-out modal. */
export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { signOut } = useAuth();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const doSignOut = useCallback(async () => {
    setSigningOut(true);
    await signOut(true);
    setSigningOut(false);
    setSignOutOpen(false);
  }, [signOut]);

  return (
    <div className="min-h-svh overflow-x-clip bg-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[66px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-10 items-center justify-center rounded-xl text-ink-600 transition hover:bg-ink-100 lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <Logo to="/app" />
          </div>

          <div className="hidden lg:flex">
            <nav aria-label="Main navigation" className="flex items-center gap-0.5">
              {PRIMARY_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'relative rounded-lg px-4 py-2 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20',
                      isActive ? 'bg-ink-50 text-ink-900' : 'text-ink-500 hover:bg-ink-50 hover:text-ink-900',
                    )
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute inset-x-2 bottom-0 h-[2px] rounded-full transition-opacity',
                        isActive ? 'bg-brand-500 opacity-100' : 'opacity-0',
                      )}
                    />
                  </>
                )}
              </NavLink>
            ))}
            </nav>
          </div>

          <div className="flex flex-1 items-center justify-end gap-2">
            <SearchButton />
            <NotificationsBell />
            <ProfileMenu onSignOut={() => setSignOutOpen(true)} />
          </div>
        </div>
      </header>

      <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} />

      <main id="main-content" className="mx-auto w-full max-w-[1440px] px-4 pb-14 pt-7 sm:px-8">
        <Outlet />
      </main>

      <Modal
        open={signOutOpen}
        onClose={() => (!signingOut ? setSignOutOpen(false) : undefined)}
        title="Sign out of Paysplit?"
        description="If you sign out, you will need to sign in again to access your account."
        size="sm"
        placement="top-end-desktop"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSignOutOpen(false)} disabled={signingOut} className="sm:flex-1">
              Cancel
            </Button>
            <Button onClick={doSignOut} loading={signingOut} className="sm:flex-1">
              Sign out
            </Button>
          </>
        }
      >
        <span className="sr-only">Confirm sign out</span>
      </Modal>
    </div>
  );
}

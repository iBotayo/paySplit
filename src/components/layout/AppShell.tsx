import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  BellRing,
  CheckCheck,
  ChevronDown,
  CircleUserRound,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  ReceiptText,
  Send,
  Settings,
  ShieldCheck,
  Split,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cn } from '../../lib/cn';
import { formatTimeAgo, kycStatusLabel } from '../../lib/format';
import type { NotificationsResponse } from '../../lib/types';
import { Logo, LogoMark } from '../ui/Logo';
import { Avatar } from '../ui/Avatar';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

const NAV_SECTIONS: Array<{
  label: string;
  items: Array<{ to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }>;
}> = [
  {
    label: 'Overview',
    items: [
      { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/app/transactions', label: 'Transactions', icon: ReceiptText },
      { to: '/app/split-rules', label: 'Split Rules', icon: Split },
      { to: '/app/wallets', label: 'Wallets', icon: PiggyBank },
      { to: '/app/beneficiaries', label: 'Beneficiaries', icon: Users },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/app/kyc', label: 'Verification', icon: ShieldCheck },
      { to: '/app/notifications', label: 'Notifications', icon: Bell },
      { to: '/app/settings', label: 'Settings', icon: Settings },
    ],
  },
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

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, kycApproved } = useAuth();
  const { data: bell } = useQuery({
    queryKey: ['notifications', 'bell'],
    queryFn: () => api<NotificationsResponse>('/notifications', { query: { limit: 1 } }),
    staleTime: 30000,
  });
  const unread = bell?.unreadCount ?? 0;
  const approved = kycApproved || user?.kycStatus === 'approved';
  const pending = user && !approved;

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[72px] shrink-0 items-center px-5">
        <Logo to="/app" />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="mb-5">
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">{section.label}</p>
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20',
                        isActive
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.icon
                          className={cn('size-[18px] shrink-0', isActive ? 'text-brand-600' : 'text-ink-400 group-hover:text-ink-600')}
                          aria-hidden="true"
                        />
                        <span className="flex-1">{item.label}</span>
                        {item.to === '/app/notifications' && unread > 0 && (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1.5 text-[11px] font-semibold text-white">
                            {unread > 99 ? '99+' : unread}
                          </span>
                        )}
                        {item.to === '/app/kyc' && pending && (
                          <span
                            className={cn(
                              'size-2 rounded-full',
                              user?.kycStatus === 'action_required' || user?.kycStatus === 'rejected'
                                ? 'bg-danger-500'
                                : 'bg-warn-500',
                            )}
                            aria-label={`Verification status: ${kycStatusLabel(user?.kycStatus)}`}
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-ink-200 p-4">
        {approved ? (
          <div className="flex items-center gap-3 rounded-xl bg-success-50 px-3 py-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-success-100 text-success-700">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-success-700">Identity verified</p>
              <p className="truncate text-xs text-success-600">All features unlocked</p>
            </div>
          </div>
        ) : (
          <Link
            to="/app/kyc"
            onClick={onNavigate}
            className="block rounded-xl border border-warn-500/25 bg-warn-50 px-3 py-2.5 transition hover:border-warn-500/40"
          >
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-warn-700">
              <ShieldCheck className="size-4" aria-hidden="true" /> Finish verification
            </p>
            <p className="mt-0.5 text-xs leading-5 text-warn-700/80">
              {kycStatusLabel(user?.kycStatus)} — verify your identity to unlock money movement.
            </p>
          </Link>
        )}
      </div>
    </div>
  );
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
        className="relative inline-flex size-10 items-center justify-center rounded-xl text-ink-600 transition hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-danger-500 px-1 text-[10px] font-bold leading-4 text-white">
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
                          <span className="block truncate text-[13px] font-semibold text-ink-900">
                            {n.title || 'Notification'}
                          </span>
                          <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-ink-500">
                            {n.message || n.body || ''}
                          </span>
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

function ProfileMenu({ onSignOut }: { onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const ref = useOutsideClose(open, () => setOpen(false));

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-ink-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Account menu"
      >
        <Avatar firstName={user?.firstName} lastName={user?.lastName} src={user?.profileImageUrl} size="sm" />
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-[120px] truncate text-[13px] font-semibold leading-4 text-ink-900">
            {user ? `${user.firstName} ${user.lastName}` : 'Account'}
          </span>
          <span className="block max-w-[120px] truncate text-[11px] leading-4 text-ink-500">{user?.email}</span>
        </span>
        <ChevronDown className="hidden size-4 text-ink-400 sm:block" aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-pop animate-slide-up">
          <div className="border-b border-ink-100 px-4 py-3">
            <p className="truncate text-sm font-semibold text-ink-900">
              {user ? `${user.firstName} ${user.lastName}` : 'Your account'}
            </p>
            <p className="truncate text-xs text-ink-500">{user?.email}</p>
            <div className="mt-2">
              <Badge tone={user?.kycStatus === 'approved' ? 'success' : 'pending'} dot>
                {user?.kycStatus === 'approved' ? 'Verified' : kycStatusLabel(user?.kycStatus)}
              </Badge>
            </div>
          </div>
          <div className="p-1.5">
            <Link
              to="/app/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-ink-700 transition hover:bg-ink-50"
            >
              <CircleUserRound className="size-4 text-ink-400" aria-hidden="true" /> Profile & settings
            </Link>
            <Link
              to="/app/kyc"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-ink-700 transition hover:bg-ink-50"
            >
              <ShieldCheck className="size-4 text-ink-400" aria-hidden="true" /> Verification
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-danger-600 transition hover:bg-danger-50"
            >
              <LogOut className="size-4" aria-hidden="true" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function usePageTitle() {
  const { pathname } = useLocation();
  if (pathname === '/app') return 'Dashboard';
  if (pathname.startsWith('/app/transactions')) return 'Transactions';
  if (pathname.startsWith('/app/wallets')) return 'Wallets';
  if (pathname.startsWith('/app/beneficiaries')) return 'Beneficiaries';
  if (pathname.startsWith('/app/split-rules')) return 'Split Rules';
  if (pathname.startsWith('/app/split-runs')) return 'Split History';
  if (pathname.startsWith('/app/notifications')) return 'Notifications';
  if (pathname.startsWith('/app/settings')) return 'Settings';
  if (pathname.startsWith('/app/kyc')) return 'Verification';
  return 'PaySplit';
}

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { signOut, user } = useAuth();
  const location = useLocation();
  const title = usePageTitle();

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
    <div className="min-h-svh bg-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[256px] border-r border-ink-200 bg-white lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-ink-900/45 backdrop-blur-[2px] animate-fade-in" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-white shadow-pop animate-slide-up" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 inline-flex size-9 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100"
              aria-label="Close navigation"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="lg:pl-[256px]">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between gap-3 border-b border-ink-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-10 items-center justify-center rounded-xl text-ink-600 transition hover:bg-ink-100 lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <Link to="/app" className="flex items-center gap-2 lg:hidden" aria-label="PaySplit dashboard">
              <LogoMark className="size-8" />
            </Link>
            <div className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
              <span className="text-ink-400">PaySplit</span>
              <span className="text-ink-300" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-ink-900">{title}</span>
            </div>
            <h1 className="truncate text-base font-semibold text-ink-900 lg:hidden">{title}</h1>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              to="/app/split-rules"
              className="hidden h-10 items-center gap-2 rounded-xl bg-brand-500 px-4 text-[13px] font-medium text-white shadow-sm transition hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 sm:inline-flex"
            >
              <Zap className="size-4" aria-hidden="true" /> Run Now
            </Link>
            <NotificationsBell />
            <span className="mx-1 hidden h-6 w-px bg-ink-200 sm:block" aria-hidden="true" />
            <ProfileMenu onSignOut={() => setSignOutOpen(true)} />
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-[1280px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          <Outlet />
        </main>

        <footer className="mx-auto flex w-full max-w-[1280px] flex-col items-center justify-between gap-2 px-4 pb-6 text-xs text-ink-400 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} PaySplit. All amounts in Nigerian Naira (₦).</p>
          <p className="flex items-center gap-1.5">
            <Send className="size-3.5" aria-hidden="true" /> Salary splitting made automatic
          </p>
        </footer>
      </div>

      <Modal
        open={signOutOpen}
        onClose={() => (!signingOut ? setSignOutOpen(false) : undefined)}
        title="Sign out of PaySplit?"
        description={`You are signed in as ${user?.email ?? 'your account'}. You will need your password to sign back in.`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSignOutOpen(false)} disabled={signingOut}>
              Stay signed in
            </Button>
            <Button variant="danger" onClick={doSignOut} loading={signingOut} leftIcon={<LogOut className="size-4" />}>
              Sign out
            </Button>
          </>
        }
      >
      </Modal>
    </div>
  );
}

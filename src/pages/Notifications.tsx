// Notifications page.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  BellRing,
  CheckCheck,
  CircleDollarSign,
  Lock,
  ShieldCheck,
  Split,
  Users,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { cn } from '../lib/cn';
import { formatDateTime, formatTimeAgo } from '../lib/format';
import type { NotificationItem, NotificationsResponse } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { FilterPills } from '../components/ui/Tabs';
import { Pagination } from '../components/ui/Foundation';
import { useToast } from '../components/ui/Toast';

function notificationIcon(n: NotificationItem) {
  const text = `${n.type || ''} ${n.category || ''} ${n.title || ''}`.toLowerCase();
  if (text.includes('salary') || text.includes('credit')) return <CircleDollarSign className="size-[18px]" />;
  if (text.includes('split')) return <Split className="size-[18px]" />;
  if (text.includes('transfer') || text.includes('beneficiary')) return <Users className="size-[18px]" />;
  if (text.includes('kyc') || text.includes('verif')) return <ShieldCheck className="size-[18px]" />;
  if (text.includes('security') || text.includes('password') || text.includes('login')) return <Lock className="size-[18px]" />;
  return <Bell className="size-[18px]" />;
}

function isRead(n: NotificationItem): boolean {
  return n.read ?? n.isRead ?? false;
}

/** Notifications list page. */
export default function Notifications() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [page, setPage] = useState(1);

  const listQ = useQuery({
    queryKey: ['notifications', 'list', tab, page],
    queryFn: () =>
      api<NotificationsResponse>('/notifications', {
        query: { page, limit: 10, unreadOnly: tab === 'unread' ? true : undefined },
      }),
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const markOne = useMutation({
    mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: 'POST' }),
    onSuccess: invalidate,
    onError: (err) => toast.error('Could not mark as read', errorMessage(err)),
  });

  const markAll = useMutation({
    mutationFn: () => api('/notifications/read-all', { method: 'POST' }),
    onSuccess: async () => {
      await invalidate();
      toast.success('All notifications marked as read');
    },
    onError: (err) => toast.error('Could not update notifications', errorMessage(err)),
  });

  const data = listQ.data;
  const items = data?.data ?? [];
  const unread = data?.unreadCount ?? 0;

  function openNotification(n: NotificationItem) {
    if (!isRead(n)) markOne.mutate(n.id);
    const target = n.link || n.actionUrl;
    if (target && target.startsWith('/')) {
      navigate(target);
    } else if (target && typeof target === 'string') {
      try {
        const url = new URL(target);
        if (url.origin === window.location.origin) navigate(url.pathname + url.search);
      } catch {
        /* ignore malformed links */
      }
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Salary, split and transfer updates. Security and account notices are always sent and cannot be switched off."
        actions={
          <Button
            variant="secondary"
            onClick={() => markAll.mutate()}
            loading={markAll.isPending}
            disabled={unread === 0}
            leftIcon={<CheckCheck className="size-4" />}
          >
            Mark all as read
          </Button>
        }
      />

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <FilterPills
            ariaLabel="Filter notifications"
            value={tab}
            onChange={(v) => {
              setTab(v);
              setPage(1);
            }}
            items={[
              { value: 'all', label: 'All notifications' },
              { value: 'unread', label: 'Unread', count: unread || undefined },
            ]}
          />
          <p className="text-xs text-ink-500">
            {unread > 0 ? (
              <>
                <span className="font-semibold text-brand-700">{unread}</span> unread
              </>
            ) : (
              'You are all caught up'
            )}
          </p>
        </div>

        {listQ.isLoading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="size-10 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : listQ.isError ? (
          <div className="p-5">
            <ErrorState error={listQ.error} onRetry={() => listQ.refetch()} compact />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<BellRing className="size-6" />}
            title={tab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description={
              tab === 'unread'
                ? 'You have read everything. Switch to All notifications to see your history.'
                : 'When salary arrives, a split finishes or a transfer needs attention, you will see it here.'
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-ink-100">
              {items.map((n) => {
                const read = isRead(n);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => openNotification(n)}
                      className={cn(
                        'flex w-full items-start gap-3.5 px-4 py-4 text-left transition hover:bg-ink-50/70 sm:px-6',
                        !read && 'bg-brand-50/40',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-xl',
                          read ? 'bg-ink-100 text-ink-500' : 'bg-brand-50 text-brand-600',
                        )}
                      >
                        {notificationIcon(n)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                          <span className={cn('text-sm', read ? 'font-medium text-ink-800' : 'font-semibold text-ink-900')}>
                            {n.title || 'Notification'}
                          </span>
                          <span className="shrink-0 text-xs text-ink-400" title={formatDateTime(n.createdAt)}>
                            {formatTimeAgo(n.createdAt)}
                          </span>
                        </span>
                        <span className="mt-1 block text-[13px] leading-5 text-ink-600">{n.message || n.body || ''}</span>
                        <span className="mt-1.5 block text-[11px] text-ink-400">{formatDateTime(n.createdAt)}</span>
                      </span>
                      {!read && (
                        <span className="mt-2 flex shrink-0 items-center gap-1.5" title="Unread">
                          <span className="size-2 rounded-full bg-brand-500" aria-hidden="true" />
                          <span className="sr-only">Unread notification</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            {data && (
              <div className="px-4 pb-4 sm:px-5">
                <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} limit={data.pagination.limit} onPage={setPage} />
              </div>
            )}
          </>
        )}
      </div>

      <p className="mt-4 text-xs leading-5 text-ink-500">
        You can choose which optional updates you receive in{' '}
        <a href="/app/settings?tab=notifications" className="font-medium text-brand-600 hover:underline">
          Settings → Notifications
        </a>
        . Notification preferences never change the execution or status of your transactions.
      </p>
    </div>
  );
}

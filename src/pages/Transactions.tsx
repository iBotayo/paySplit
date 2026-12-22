// Transactions page.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, FileText, ReceiptText, Search, SlidersHorizontal, Upload, X } from 'lucide-react';
import { api, downloadFromApi, errorMessage, saveBlob } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { formatDate, todayInputDate } from '../lib/format';
import { buildStatementPdf } from '../lib/pdf';
import type { Paged, Transaction } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { AmountText, StatusBadge, TransactionTypeIcon } from '../components/common';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { Pagination } from '../components/ui/Foundation';
import { useToast } from '../components/ui/Toast';

type TypeTab = 'all' | 'wallet' | 'beneficiary';

const TYPE_TABS: Array<{ value: TypeTab; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'beneficiary', label: 'Beneficiary' },
];

function formatListDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    const day = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'Africa/Lagos',
    }).format(date);
    const time = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Africa/Lagos',
    })
      .format(date)
      .replace(' ', '');
    return `${day} | ${time}`;
  } catch {
    return formatDate(iso, 'short');
  }
}

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'success', label: 'Successful' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'reversed', label: 'Reversed' },
];

/** Transactions list page. */
export default function Transactions() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [type, setType] = useState<TypeTab>('all');
  const [status, setStatus] = useState('');
  const [direction, setDirection] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [searchInput, setSearchInput] = useState(searchParams.get('search') ?? '');
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [page, setPage] = useState(1);
  const [csvLoading, setCsvLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) {
      setSearchInput(q);
      setSearch(q);
      setPage(1);
    }
  }, [searchParams]);

  const filters = {
    type,
    status: status || undefined,
    direction: direction || undefined,
    from: from || undefined,
    to: to || undefined,
    search: search || undefined,
  };

  const txQ = useQuery({
    queryKey: ['transactions', 'list', type, status, direction, from, to, search, page],
    queryFn: () => api<Paged<Transaction>>('/transactions', { query: { ...filters, page, limit: 10 } }),
  });

  const extraFilterCount = [status, direction, from, to].filter(Boolean).length;
  const hasFilters = type !== 'all' || extraFilterCount > 0 || !!search;

  function resetFilters() {
    setType('all');
    setStatus('');
    setDirection('');
    setFrom('');
    setTo('');
    setSearchInput('');
    setSearch('');
    setPage(1);
  }

  async function exportCsv() {
    setCsvLoading(true);
    try {
      await downloadFromApi('/transactions/export', `paysplit-statement-${todayInputDate()}.csv`, filters);
      toast.success('Statement exported', 'Your CSV statement has been downloaded.');
    } catch (error) {
      toast.error('Could not export statement', errorMessage(error));
    } finally {
      setCsvLoading(false);
    }
  }

  async function exportPdf() {
    setPdfLoading(true);
    try {
      const res = await api<Paged<Transaction>>('/transactions', { query: { ...filters, page: 1, limit: 500 } });
      if (!res.data.length) {
        toast.info('No transactions to export', 'Change or clear your filters and try again.');
        return;
      }
      const filterParts = [
        type !== 'all' ? `Type: ${type}` : null,
        status ? `Status: ${status}` : null,
        from || to ? `${from || 'beginning'} to ${to || 'today'}` : null,
        search ? `Search: ${search}` : null,
      ].filter(Boolean) as string[];
      const blob = buildStatementPdf(res.data, user || { firstName: 'PaySplit', lastName: 'User', email: '' }, {
        from: from || undefined,
        to: to || undefined,
        filterLabel: filterParts.join(' · ') || undefined,
      });
      saveBlob(blob, `paysplit-statement-${todayInputDate()}.pdf`);
      toast.success('Statement downloaded', `PDF with ${res.data.length} transaction${res.data.length === 1 ? '' : 's'}.`);
    } catch (error) {
      toast.error('Could not create PDF', errorMessage(error));
    } finally {
      setPdfLoading(false);
    }
  }

  const data = txQ.data;

  return (
    <div>
      <PageHeader
        title="Transactions"
        breadcrumb={[{ label: 'Dashboard', to: '/app' }, { label: 'Transactions' }]}
        actions={
          <>
            <Button variant="secondary" onClick={exportPdf} loading={pdfLoading} leftIcon={<FileText className="size-4" />}>
              PDF statement
            </Button>
            <Button onClick={exportCsv} loading={csvLoading} leftIcon={<Upload className="size-4" />}>
              Export Statement CSV
            </Button>
          </>
        }
      />

      <div className="panel overflow-hidden">
        {/* Table header */}
        <div className="flex flex-col gap-3 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-[17px] font-medium text-ink-900">Transaction &amp; Splits History</h2>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <form
              role="search"
              className="relative w-full sm:w-[236px]"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(searchInput.trim());
                setPage(1);
              }}
            >
              <label htmlFor="tx-search" className="sr-only">
                Search transactions
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <input
                id="tx-search"
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (!e.target.value) {
                    setSearch('');
                    setPage(1);
                  }
                }}
                placeholder="Search"
                className="h-10 w-full rounded-xl border border-ink-200 bg-ink-50/50 pl-10 pr-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              />
            </form>
            <div className="inline-flex w-fit items-center rounded-xl bg-ink-100 p-1" role="tablist" aria-label="Transaction type">
              {TYPE_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={type === tab.value}
                  onClick={() => {
                    setType(tab.value);
                    setPage(1);
                  }}
                  className={cn(
                    'inline-flex h-8 items-center rounded-lg px-3.5 text-[13px] font-medium transition',
                    type === tab.value ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={cn(
                'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition',
                extraFilterCount > 0
                  ? 'border-brand-300 bg-brand-50 text-brand-700'
                  : 'border-ink-200 bg-white text-ink-600 hover:bg-ink-50',
              )}
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Filters
              {extraFilterCount > 0 && (
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-brand-500 text-[11px] font-semibold text-white">{extraFilterCount}</span>
              )}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="border-t border-ink-100 bg-ink-50/40 px-4 py-4 sm:px-6">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="tx-status" className="mb-1 block text-xs font-medium text-ink-500">
                  Status
                </label>
                <select
                  id="tx-status"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                  className="input-base h-10 cursor-pointer text-sm"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tx-direction" className="mb-1 block text-xs font-medium text-ink-500">
                  Direction
                </label>
                <select
                  id="tx-direction"
                  value={direction}
                  onChange={(e) => {
                    setDirection(e.target.value);
                    setPage(1);
                  }}
                  className="input-base h-10 cursor-pointer text-sm"
                >
                  <option value="">Money in &amp; out</option>
                  <option value="in">Money in</option>
                  <option value="out">Money out</option>
                </select>
              </div>
              <div>
                <label htmlFor="tx-from" className="mb-1 block text-xs font-medium text-ink-500">
                  From date
                </label>
                <input
                  id="tx-from"
                  type="date"
                  value={from}
                  max={to || undefined}
                  onChange={(e) => {
                    setFrom(e.target.value);
                    setPage(1);
                  }}
                  className="input-base h-10 text-sm"
                />
              </div>
              <div>
                <label htmlFor="tx-to" className="mb-1 block text-xs font-medium text-ink-500">
                  To date
                </label>
                <input
                  id="tx-to"
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(e) => {
                    setTo(e.target.value);
                    setPage(1);
                  }}
                  className="input-base h-10 text-sm"
                />
              </div>
            </div>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-semibold text-brand-600 transition hover:bg-brand-50"
              >
                <X className="size-3.5" aria-hidden="true" /> Clear all filters
              </button>
            )}
          </div>
        )}

        {txQ.isLoading ? (
          <div className="space-y-2 border-t border-ink-100 p-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : txQ.isError ? (
          <div className="border-t border-ink-100 p-5">
            <ErrorState error={txQ.error} onRetry={() => txQ.refetch()} compact />
          </div>
        ) : !data || data.data.length === 0 ? (
          <div className="border-t border-ink-100">
            <EmptyState
              icon={<ReceiptText className="size-6" />}
              title={hasFilters ? 'No transactions match your filters' : 'No transactions yet'}
              description={
                hasFilters
                  ? 'Try a different search, date range or filter. Your full history is still there.'
                  : 'Salary received, wallet allocations, beneficiary transfers and wallet movements will all appear here with a reference and receipt.'
              }
              action={
                hasFilters ? (
                  <Button variant="secondary" onClick={resetFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Link to="/app/split-rules" className="text-sm font-semibold text-brand-600 hover:underline">
                    Set up a split rule
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto border-t border-ink-100 md:block">
              <table className="w-full min-w-[920px] text-left">
                <thead className="bg-ink-50/40">
                  <tr>
                    <th className="table-th">Reference</th>
                    <th className="table-th">Destination</th>
                    <th className="table-th">Category</th>
                    <th className="table-th">Date</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Amount</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {data.data.map((tx) => {
                    const incoming = tx.direction === 'in';
                    return (
                      <tr key={tx.id} className="group cursor-pointer transition hover:bg-ink-50/50">
                        <td className="table-td text-[13px] font-medium tabular-nums whitespace-nowrap">
                          <Link to={`/app/transactions/${tx.id}`} className="block">
                            {tx.reference}
                          </Link>
                        </td>
                        <td className="table-td">
                          <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-2.5 text-[13px] text-ink-800">
                            <span
                              className={cn(
                                'flex size-6 shrink-0 items-center justify-center rounded-md',
                                incoming ? 'bg-success-100 text-success-700' : tx.type === 'wallet_allocation' ? 'bg-brand-100 text-brand-600' : 'bg-[#FDE8E4] text-danger-500',
                              )}
                            >
                              <TransactionTypeIcon type={tx.type} direction={tx.direction} className="size-3.5" />
                            </span>
                            <span className="max-w-[200px] truncate">{tx.recipient?.name || tx.destination?.name || tx.title || '—'}</span>
                          </Link>
                        </td>
                        <td className="table-td">
                          <span className="inline-flex rounded-lg border border-ink-200 bg-white px-2.5 py-1 text-xs text-ink-700">
                            {tx.category?.name || (tx.type === 'salary_credit' ? 'Payroll Salary' : incoming ? 'Credit' : 'Transfer')}
                          </span>
                        </td>
                        <td className="table-td whitespace-nowrap text-[13px] text-ink-700">
                          <Link to={`/app/transactions/${tx.id}`} className="block">
                            {formatListDate(tx.createdAt)}
                          </Link>
                        </td>
                        <td className="table-td">
                          <StatusBadge status={tx.status} icon={false} />
                        </td>
                        <td className="table-td text-right">
                          <AmountText
                            transaction={tx}
                            className={cn('text-[13px] font-medium', incoming ? 'text-success-600' : 'text-brand-600')}
                          />
                        </td>
                        <td className="px-3 py-4 text-right">
                          <Link to={`/app/transactions/${tx.id}`} aria-label={`Open transaction ${tx.reference}`} className="inline-flex text-ink-700 transition group-hover:translate-x-0.5">
                            <ChevronRight className="size-4" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-ink-100 border-t border-ink-100 md:hidden">
              {data.data.map((tx) => (
                <li key={tx.id}>
                  <Link to={`/app/transactions/${tx.id}`} className="flex items-start gap-3 px-4 py-4 transition hover:bg-ink-50/60">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink-50">
                      <TransactionTypeIcon type={tx.type} direction={tx.direction} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-ink-900">{tx.title || tx.narration}</p>
                        <AmountText transaction={tx} className="shrink-0 text-sm" />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-ink-500">
                        {tx.recipient?.name || tx.destination?.name || '—'} · {formatListDate(tx.createdAt)}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] text-ink-400">{tx.reference}</span>
                        <StatusBadge status={tx.status} icon={false} />
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="border-t border-ink-100 px-4 py-4 sm:px-6">
              <Pagination
                page={data.pagination.page}
                pages={data.pagination.pages}
                total={data.pagination.total}
                limit={data.pagination.limit}
                onPage={setPage}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

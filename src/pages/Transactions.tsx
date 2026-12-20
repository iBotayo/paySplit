import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, FileText, Filter, ReceiptText, Search, X } from 'lucide-react';
import { api, downloadFromApi, errorMessage, saveBlob } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDate, todayInputDate } from '../lib/format';
import { buildStatementPdf } from '../lib/pdf';
import type { Paged, Transaction } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { AmountText, StatusBadge, TransactionTypeIcon } from '../components/common';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { FilterPills } from '../components/ui/Tabs';
import { Pagination } from '../components/ui/Foundation';
import { useToast } from '../components/ui/Toast';

type TypeTab = 'all' | 'salary' | 'wallet' | 'beneficiary';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'success', label: 'Successful' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'reversed', label: 'Reversed' },
];

export default function Transactions() {
  const { user } = useAuth();
  const toast = useToast();
  const [type, setType] = useState<TypeTab>('all');
  const [status, setStatus] = useState('');
  const [direction, setDirection] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [csvLoading, setCsvLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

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

  const hasFilters = type !== 'all' || !!status || !!direction || !!from || !!to || !!search;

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
        description="Every movement in one place: salary received, wallet allocations, beneficiary transfers and wallet-to-salary moves."
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} loading={csvLoading} leftIcon={<FileSpreadsheet className="size-4" />}>
              Export CSV
            </Button>
            <Button variant="secondary" onClick={exportPdf} loading={pdfLoading} leftIcon={<FileText className="size-4" />}>
              Download PDF
            </Button>
          </>
        }
      />

      <div className="card overflow-hidden">
        {/* Filters */}
        <div className="space-y-4 border-b border-ink-100 p-4 sm:p-5">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <FilterPills
              ariaLabel="Transaction type"
              value={type}
              onChange={(v) => {
                setType(v);
                setPage(1);
              }}
              items={[
                { value: 'all', label: 'All' },
                { value: 'salary', label: 'Salary received' },
                { value: 'wallet', label: 'Wallets' },
                { value: 'beneficiary', label: 'Beneficiaries' },
              ]}
            />
            <form
              role="search"
              className="relative w-full xl:max-w-sm"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(searchInput.trim());
                setPage(1);
              }}
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search reference, description or destination"
                aria-label="Search transactions"
                className="input-base h-11 pl-10 pr-12"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 inline-flex h-8 -translate-y-1/2 items-center rounded-lg bg-brand-500 px-3 text-xs font-semibold text-white transition hover:bg-brand-600"
              >
                Search
              </button>
            </form>
          </div>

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

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs text-ink-500">
              <Filter className="size-3.5" aria-hidden="true" />
              {data ? (
                <>
                  <span className="font-medium text-ink-700">{data.pagination.total}</span> transaction{data.pagination.total === 1 ? '' : 's'}
                  {hasFilters ? ' match your filters' : ' in total'}
                </>
              ) : (
                'Filter by type, status or date range'
              )}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-600 transition hover:bg-brand-50"
              >
                <X className="size-3.5" aria-hidden="true" /> Clear filters
              </button>
            )}
          </div>
        </div>

        {txQ.isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : txQ.isError ? (
          <div className="p-5">
            <ErrorState error={txQ.error} onRetry={() => txQ.refetch()} compact />
          </div>
        ) : !data || data.data.length === 0 ? (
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
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-left">
                <thead className="bg-ink-50/60">
                  <tr>
                    <th className="table-th">Transaction</th>
                    <th className="table-th">Type</th>
                    <th className="table-th">Destination / source</th>
                    <th className="table-th">Date</th>
                    <th className="table-th text-right">Amount</th>
                    <th className="table-th">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {data.data.map((tx) => (
                    <tr key={tx.id} className="group cursor-pointer transition hover:bg-ink-50/60">
                      <td className="table-td">
                        <Link to={`/app/transactions/${tx.id}`} className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink-50">
                            <TransactionTypeIcon type={tx.type} direction={tx.direction} />
                          </span>
                          <span className="min-w-0">
                            <span className="block max-w-[260px] truncate font-medium text-ink-900 group-hover:text-brand-700">{tx.title || tx.narration}</span>
                            <span className="block text-xs text-ink-500">{tx.reference}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="table-td capitalize">
                        <Link to={`/app/transactions/${tx.id}`} className="block">
                          {tx.type === 'salary_credit'
                            ? 'Salary received'
                            : tx.type === 'wallet_allocation'
                              ? 'Wallet allocation'
                              : tx.type === 'beneficiary_transfer'
                                ? 'Beneficiary transfer'
                                : tx.type === 'wallet_withdrawal'
                                  ? 'Wallet to salary'
                                  : tx.type.replace(/_/g, ' ')}
                        </Link>
                      </td>
                      <td className="table-td">
                        <Link to={`/app/transactions/${tx.id}`} className="block">
                          <span className="block max-w-[200px] truncate text-ink-800">{tx.recipient?.name || tx.destination?.name || '—'}</span>
                          {tx.category?.name && <span className="block text-xs text-ink-500">{tx.category.name}</span>}
                        </Link>
                      </td>
                      <td className="table-td whitespace-nowrap">
                        <Link to={`/app/transactions/${tx.id}`} className="block text-ink-600">
                          {formatDate(tx.createdAt, 'short')}
                        </Link>
                      </td>
                      <td className="table-td text-right">
                        <Link to={`/app/transactions/${tx.id}`} className="inline-block">
                          <AmountText transaction={tx} />
                        </Link>
                      </td>
                      <td className="table-td">
                        <Link to={`/app/transactions/${tx.id}`} className="inline-block">
                          <StatusBadge status={tx.status} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-ink-100 md:hidden">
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
                        {tx.recipient?.name || tx.destination?.name || '—'} · {formatDate(tx.createdAt, 'short')}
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

            <div className="px-4 pb-4 sm:px-5">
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

      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-ink-500">
        <Download className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        CSV and PDF statements use the current filters. Statement totals reconcile with the transaction records shown.
      </p>
    </div>
  );
}

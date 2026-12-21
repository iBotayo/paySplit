import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Eye, Pencil, Plus, Search, Users, Wallet as WalletIcon } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { formatDate } from '../lib/format';
import type { BeneficiaryRow, Paged } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge, KycGate } from '../components/common';
import { ButtonLink } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { Pagination } from '../components/ui/Foundation';

type StatusFilter = 'all' | 'active' | 'paused';

export default function Beneficiaries() {
  const { kycApproved, user } = useAuth();
  const kycOk = kycApproved || user?.kycStatus === 'approved';
  const [status, setStatus] = useState<StatusFilter>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const listQ = useQuery({
    queryKey: ['beneficiaries', status, search, page],
    queryFn: () =>
      api<Paged<BeneficiaryRow>>('/beneficiaries', {
        query: { status, search: search || undefined, page, limit: 10 },
      }),
  });

  const data = listQ.data;

  return (
    <div>
      <PageHeader
        title="Destinations"
        breadcrumb={[{ label: 'Dashboard', to: '/app' }, { label: 'Destinations' }]}
      />

      {!kycOk && (
        <KycGate
          className="mb-5"
          title="Identity verification required to add beneficiaries"
          description="For your protection, saving payout details and sending money requires an approved identity verification."
          compact
        />
      )}

      <div className="panel p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-fit items-center rounded-xl bg-ink-100 p-1" role="tablist" aria-label="Destination type">
            <Link
              to="/app/wallets"
              role="tab"
              aria-selected="false"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-sm font-medium text-ink-500 transition hover:text-ink-900"
            >
              <WalletIcon className="size-4" aria-hidden="true" /> Wallet
            </Link>
            <span role="tab" aria-selected="true" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-4 text-sm font-medium text-ink-900 shadow-sm">
              <Users className="size-4" aria-hidden="true" /> Beneficiary
            </span>
          </div>
          {kycOk ? (
            <ButtonLink to="/app/beneficiaries/new" leftIcon={<Plus className="size-4" />}>
              Add beneficiary
            </ButtonLink>
          ) : (
            <ButtonLink to="/app/kyc" variant="secondary">
              Verify to add beneficiaries
            </ButtonLink>
          )}
        </div>

        <div className="mt-5 rounded-2xl border border-ink-200">
          <div className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-[17px] font-medium text-ink-900">All Beneficiary</h2>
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
                <label htmlFor="ben-search" className="sr-only">
                  Search beneficiaries
                </label>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                <input
                  id="ben-search"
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
              <div className="inline-flex w-fit items-center rounded-xl bg-ink-100 p-1" role="tablist" aria-label="Filter beneficiaries by status">
                {(['all', 'active', 'paused'] as StatusFilter[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={status === value}
                    onClick={() => {
                      setStatus(value);
                      setPage(1);
                    }}
                    className={cn(
                      'inline-flex h-8 items-center rounded-lg px-3.5 text-[13px] font-medium capitalize transition',
                      status === value ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900',
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {listQ.isLoading ? (
            <div className="space-y-2 border-t border-ink-100 p-5">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : listQ.isError ? (
            <div className="border-t border-ink-100 p-5">
              <ErrorState error={listQ.error} onRetry={() => listQ.refetch()} compact />
            </div>
          ) : !data || data.data.length === 0 ? (
            <div className="border-t border-ink-100">
              <EmptyState
                icon={<Users className="size-6" />}
                title={search || status !== 'all' ? 'No beneficiaries match' : 'No beneficiaries saved yet'}
                description={
                  search || status !== 'all'
                    ? 'Try a different search or filter.'
                    : kycOk
                      ? 'Add the people you support — like family, your landlord or a school. Then create a split rule to pay them automatically.'
                      : 'Once your identity verification is approved, you can add beneficiaries and set up automatic transfers.'
                }
                action={
                  kycOk ? (
                    <ButtonLink to="/app/beneficiaries/new" leftIcon={<Plus className="size-4" />}>
                      Add your first beneficiary
                    </ButtonLink>
                  ) : (
                    <ButtonLink to="/app/kyc">Complete verification</ButtonLink>
                  )
                }
              />
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto border-t border-ink-100 md:block">
                <table className="w-full min-w-[820px] text-left">
                  <thead className="bg-ink-50/40">
                    <tr>
                      <th className="table-th">Recipient / Entity</th>
                      <th className="table-th">Bank Name</th>
                      <th className="table-th">Account Number</th>
                      <th className="table-th">Category</th>
                      <th className="table-th">Next split</th>
                      <th className="table-th text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    {data.data.map((b) => (
                      <tr key={b.id} className="transition hover:bg-ink-50/50">
                        <td className="table-td">
                          <Link to={`/app/beneficiaries/${b.id}`} className="flex items-center gap-2 text-[13px] font-medium text-ink-900 hover:text-brand-700 hover:underline">
                            {b.accountName}
                            {b.status !== 'active' && <StatusBadge status={b.status} icon={false} />}
                          </Link>
                        </td>
                        <td className="table-td text-[13px] text-ink-800">{b.bankName}</td>
                        <td className="table-td whitespace-nowrap text-[13px] tabular-nums text-ink-800">{b.maskedAccountNumber}</td>
                        <td className="table-td">
                          <Badge tone="neutral">{b.category?.name || 'Beneficiary'}</Badge>
                        </td>
                        <td className="table-td whitespace-nowrap text-[13px] text-ink-800">{b.nextSplitDate ? formatDate(b.nextSplitDate, 'short') : '—'}</td>
                        <td className="table-td">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/app/beneficiaries/${b.id}`}
                              className="inline-flex size-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
                              aria-label={`View ${b.accountName}`}
                              title="View beneficiary"
                            >
                              <Eye className="size-4" aria-hidden="true" />
                            </Link>
                            <Link
                              to={`/app/beneficiaries/${b.id}/edit`}
                              className="inline-flex size-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
                              aria-label={`Edit ${b.accountName}`}
                              title="Edit beneficiary"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-ink-100 border-t border-ink-100 md:hidden">
                {data.data.map((b) => (
                  <li key={b.id}>
                    <Link to={`/app/beneficiaries/${b.id}`} className="flex items-center gap-3 px-4 py-4 transition hover:bg-ink-50/60">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-[13px] font-semibold text-brand-700" aria-hidden="true">
                        {b.accountName.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-900">{b.accountName}</p>
                        <p className="mt-0.5 truncate text-xs text-ink-500">
                          {b.bankName} · {b.maskedAccountNumber}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <Badge tone="neutral">{b.category?.name}</Badge>
                          {b.status !== 'active' && <StatusBadge status={b.status} icon={false} />}
                        </div>
                      </div>
                      <Pencil className="size-4 shrink-0 text-ink-400" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="border-t border-ink-100 px-4 py-4 sm:px-5">
                <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} limit={data.pagination.limit} onPage={setPage} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

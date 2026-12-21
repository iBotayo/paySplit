import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Landmark, Plus, Search, Users } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDate, initialsFromName } from '../lib/format';
import type { BeneficiaryRow, Paged } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge, KycGate } from '../components/common';
import { ButtonLink } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { FilterPills } from '../components/ui/Tabs';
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
        title="Beneficiaries"
        description="People and businesses you send money to. Save payout details once, then automate transfers with split rules."
        actions={
          kycOk ? (
            <ButtonLink to="/app/beneficiaries/new" leftIcon={<Plus className="size-4" />}>
              Add beneficiary
            </ButtonLink>
          ) : (
            <ButtonLink to="/app/kyc" variant="secondary">
              Verify to add beneficiaries
            </ButtonLink>
          )
        }
      />

      {!kycOk && (
        <KycGate
          className="mb-5"
          title="Identity verification required to add beneficiaries"
          description="For your protection, saving payout details and sending money requires an approved identity verification."
          compact
        />
      )}

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <FilterPills
            ariaLabel="Filter beneficiaries by status"
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            items={[
              { value: 'all', label: 'All' },
              { value: 'active', label: 'Active' },
              { value: 'paused', label: 'Paused' },
            ]}
          />
          <form
            role="search"
            className="relative w-full lg:max-w-xs"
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
              placeholder="Search name, bank or last digits"
              aria-label="Search beneficiaries"
              className="input-base h-11 pl-10"
            />
          </form>
        </div>

        {listQ.isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : listQ.isError ? (
          <div className="p-5">
            <ErrorState error={listQ.error} onRetry={() => listQ.refetch()} compact />
          </div>
        ) : !data || data.data.length === 0 ? (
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
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="bg-ink-50/60">
                  <tr>
                    <th className="table-th">Beneficiary</th>
                    <th className="table-th">Category</th>
                    <th className="table-th">Bank &amp; account</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Added</th>
                    <th className="table-th">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {data.data.map((b) => (
                    <tr key={b.id} className="group transition hover:bg-ink-50/60">
                      <td className="table-td">
                        <Link to={`/app/beneficiaries/${b.id}`} className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-semibold text-brand-700" aria-hidden="true">
                            {initialsFromName(b.accountName)}
                          </span>
                          <span className="min-w-0">
                            <span className="block max-w-[220px] truncate font-medium text-ink-900 group-hover:text-brand-700">{b.accountName}</span>
                            <span className="block text-xs text-ink-500">Beneficiary</span>
                          </span>
                        </Link>
                      </td>
                      <td className="table-td">
                        <Badge tone="neutral">{b.category?.name}</Badge>
                      </td>
                      <td className="table-td">
                        <span className="block text-ink-800">{b.bankName}</span>
                        <span className="block text-xs text-ink-500">{b.maskedAccountNumber}</span>
                      </td>
                      <td className="table-td">
                        <StatusBadge status={b.status} icon={false} />
                      </td>
                      <td className="table-td whitespace-nowrap text-ink-500">{formatDate(b.createdAt, 'short')}</td>
                      <td className="table-td text-right">
                        <Link
                          to={`/app/beneficiaries/${b.id}`}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
                          aria-label={`Open ${b.accountName}`}
                        >
                          <ChevronRight className="size-4" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <ul className="divide-y divide-ink-100 md:hidden">
              {data.data.map((b) => (
                <li key={b.id}>
                  <Link to={`/app/beneficiaries/${b.id}`} className="flex items-center gap-3 px-4 py-4 transition hover:bg-ink-50/60">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-semibold text-brand-700" aria-hidden="true">
                      {initialsFromName(b.accountName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900">{b.accountName}</p>
                      <p className="mt-0.5 truncate text-xs text-ink-500">
                        {b.bankName} · {b.maskedAccountNumber}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <Badge tone="neutral">{b.category?.name}</Badge>
                        <StatusBadge status={b.status} icon={false} />
                      </div>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-ink-300" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="px-4 pb-4 sm:px-5">
              <Pagination page={data.pagination.page} pages={data.pagination.pages} total={data.pagination.total} limit={data.pagination.limit} onPage={setPage} />
            </div>
          </>
        )}
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-ink-500">
        <Landmark className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Beneficiaries are external recipients — they do not hold a PaySplit wallet balance. Creating a beneficiary never sends money.
      </p>
    </div>
  );
}

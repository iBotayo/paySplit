// BeneficiaryEditor page.
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import type { BeneficiaryDetail as BeneficiaryDetailType } from '../lib/types';
import { ErrorState, PageLoader } from '../components/ui/States';
import { BeneficiaryForm } from '../components/forms/BeneficiaryForm';

/** Create/edit beneficiary page. */
export default function BeneficiaryEditor({ mode }: { mode: 'create' | 'edit' }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const back = mode === 'edit' && id ? `/app/beneficiaries/${id}` : '/app/beneficiaries';

  const beneficiaryQ = useQuery({
    queryKey: ['beneficiaries', id],
    queryFn: () => api<BeneficiaryDetailType>(`/beneficiaries/${id}`),
    enabled: mode === 'edit' && !!id,
  });

  if (mode === 'edit') {
    if (beneficiaryQ.isLoading) return <PageLoader label="Loading beneficiary…" />;
    if (beneficiaryQ.isError || !beneficiaryQ.data) {
      return <ErrorState error={beneficiaryQ.error} onRetry={() => beneficiaryQ.refetch()} title="We could not load this beneficiary" />;
    }
  }

  return (
    <div className="mx-auto max-w-[560px] py-2 sm:py-6">
      <div className="relative rounded-3xl border border-ink-200/80 bg-white p-5 shadow-card sm:p-7">
        <button
          type="button"
          onClick={() => navigate(back)}
          aria-label="Close"
          className="absolute right-4 top-4 inline-flex size-8 items-center justify-center rounded-full text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
        <div className="px-2 text-center sm:px-6">
          <h1 className="text-[19px] font-medium tracking-[-0.01em] text-ink-900">
            {mode === 'create' ? 'Add Recipient/Beneficiary' : 'Edit Beneficiary'}
          </h1>
          <p className="mt-1 text-[12px] text-ink-500">
            {mode === 'create'
              ? 'Save someone’s payout details once, then create a split rule for them.'
              : 'Update the category or payment narration for this beneficiary.'}
          </p>
        </div>
        <div className="mt-6">
          <BeneficiaryForm
            mode={mode}
            initial={mode === 'edit' ? beneficiaryQ.data : null}
            showSaveAndRule={mode === 'create'}
            onSaved={(beneficiary, intent) => {
              if (intent === 'save-rule') {
                navigate(`/app/split-rules/new?beneficiaryId=${beneficiary?.id || ''}`);
              } else if (mode === 'create') {
                navigate(beneficiary?.id ? `/app/beneficiaries/${beneficiary.id}` : '/app/beneficiaries');
              } else {
                navigate(`/app/beneficiaries/${id}`);
              }
            }}
            onCancel={() => navigate(back)}
          />
        </div>
      </div>
    </div>
  );
}

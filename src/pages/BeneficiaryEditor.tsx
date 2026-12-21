import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { api } from '../lib/api';
import type { BeneficiaryDetail as BeneficiaryDetailType } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { ErrorState, PageLoader } from '../components/ui/States';
import { BeneficiaryForm } from '../components/forms/BeneficiaryForm';

export default function BeneficiaryEditor({ mode }: { mode: 'create' | 'edit' }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();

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
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={mode === 'create' ? 'Add beneficiary' : 'Edit beneficiary'}
        description={
          mode === 'create'
            ? 'Save someone’s payout details once. You can create a split rule for them right after saving.'
            : 'Update the category or payment narration for this beneficiary.'
        }
        backTo={mode === 'edit' && id ? `/app/beneficiaries/${id}` : '/app/beneficiaries'}
        backLabel={mode === 'edit' ? 'Back to beneficiary' : 'Back to beneficiaries'}
      />
      <div className="card p-5 sm:p-7">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <Users className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink-900">Beneficiary details</p>
            <p className="text-[13px] text-ink-500">Payout details are validated with the bank before saving.</p>
          </div>
        </div>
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
          onCancel={() => {
            if (mode === 'edit' && id) navigate(`/app/beneficiaries/${id}`);
            else navigate('/app/beneficiaries');
          }}
        />
      </div>
    </div>
  );
}

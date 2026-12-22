// SplitRuleEditor page.
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import type { SplitRule } from '../lib/types';
import { ErrorState, PageLoader } from '../components/ui/States';
import { SplitRuleForm } from '../components/forms/SplitRuleForm';

function unwrapRule(data: SplitRule | { rule: SplitRule } | null | undefined): SplitRule | null {
  if (!data) return null;
  if (typeof data === 'object' && 'rule' in data && data.rule) return data.rule;
  return data as SplitRule;
}

/** Create/edit split rule page. */
export default function SplitRuleEditor({ mode }: { mode: 'create' | 'edit' }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const walletId = searchParams.get('walletId') || '';
  const beneficiaryId = searchParams.get('beneficiaryId') || '';
  const preset = walletId
    ? ({ type: 'wallet', id: walletId } as const)
    : beneficiaryId
      ? ({ type: 'beneficiary', id: beneficiaryId } as const)
      : null;

  const ruleQ = useQuery({
    queryKey: ['split-rules', id],
    queryFn: () => api<SplitRule | { rule: SplitRule }>(`/split-rules/${id}`),
    enabled: mode === 'edit' && !!id,
  });

  if (mode === 'edit') {
    if (ruleQ.isLoading) return <PageLoader label="Loading split rule…" />;
    if (ruleQ.isError || !unwrapRule(ruleQ.data)) {
      return <ErrorState error={ruleQ.error} onRetry={() => ruleQ.refetch()} title="We could not load this split rule" />;
    }
  }

  const initial = mode === 'edit' ? unwrapRule(ruleQ.data) : null;

  return (
    <div className="mx-auto max-w-[560px] py-2 sm:py-6">
      <div className="relative rounded-3xl border border-ink-200/80 bg-white p-5 shadow-card sm:p-7">
        <button
          type="button"
          onClick={() => navigate('/app/split-rules')}
          aria-label="Close"
          className="absolute right-4 top-4 inline-flex size-8 items-center justify-center rounded-full text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
        <div className="px-2 text-center sm:px-6">
          <h1 className="text-[19px] font-medium tracking-[-0.01em] text-ink-900">
            {mode === 'create' ? 'Create Split Rule' : 'Reconfigure Split Rule'}
          </h1>
          <p className="mt-1 text-[12px] text-ink-500">
            {mode === 'create'
              ? 'Configure automatic distribution of incoming funds across your rules.'
              : 'Update how this rule allocates your salary. Changes apply to future split runs only.'}
          </p>
        </div>
        <div className="mt-6">
          <SplitRuleForm
            initial={initial}
            preset={mode === 'create' ? preset : null}
            onSaved={() => navigate('/app/split-rules')}
            onCancel={() => navigate('/app/split-rules')}
            onReconfigure={(ruleId) => navigate(`/app/split-rules/${ruleId}/edit`)}
          />
        </div>
      </div>
    </div>
  );
}

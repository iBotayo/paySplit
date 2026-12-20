import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Split } from 'lucide-react';
import { api } from '../lib/api';
import type { SplitRule } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { ErrorState, PageLoader } from '../components/ui/States';
import { SplitRuleForm } from '../components/forms/SplitRuleForm';

function unwrapRule(data: SplitRule | { rule: SplitRule } | null | undefined): SplitRule | null {
  if (!data) return null;
  if (typeof data === 'object' && 'rule' in data && data.rule) return data.rule;
  return data as SplitRule;
}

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
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={mode === 'create' ? 'Create split rule' : 'Reconfigure split rule'}
        description={
          mode === 'create'
            ? 'Tell PaySplit how much of your salary goes to one destination. Each wallet or beneficiary can have one rule.'
            : 'Update how this rule allocates your salary. You can review the full impact before saving.'
        }
        backTo="/app/split-rules"
        backLabel="Back to split rules"
      />
      <div className="card p-5 sm:p-7">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <Split className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink-900">{mode === 'create' ? 'Rule details' : 'Rule configuration'}</p>
            <p className="text-[13px] text-ink-500">
              {mode === 'create' ? 'Percentage rules use your original confirmed salary as the base.' : 'Changes apply to future split runs only.'}
            </p>
          </div>
        </div>
        <SplitRuleForm
          initial={initial}
          preset={mode === 'create' ? preset : null}
          onSaved={() => navigate('/app/split-rules')}
          onCancel={() => navigate('/app/split-rules')}
          onReconfigure={(ruleId) => navigate(`/app/split-rules/${ruleId}/edit`)}
        />
      </div>
    </div>
  );
}

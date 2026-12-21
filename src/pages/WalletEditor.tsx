import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PiggyBank } from 'lucide-react';
import { api } from '../lib/api';
import type { Wallet, WalletDetail as WalletDetailType } from '../lib/types';
import { PageHeader } from '../components/PageHeader';
import { ErrorState, PageLoader } from '../components/ui/States';
import { WalletForm } from '../components/forms/WalletForm';

export default function WalletEditor({ mode }: { mode: 'create' | 'edit' }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const walletQ = useQuery({
    queryKey: ['wallets', id],
    queryFn: () => api<WalletDetailType>(`/wallets/${id}`),
    enabled: mode === 'edit' && !!id,
  });

  if (mode === 'edit') {
    if (walletQ.isLoading) return <PageLoader label="Loading wallet…" />;
    if (walletQ.isError || !walletQ.data) {
      return <ErrorState error={walletQ.error} onRetry={() => walletQ.refetch()} title="We could not load this wallet" />;
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={mode === 'create' ? 'Create New Wallet' : 'Edit wallet'}
        description={
          mode === 'create'
            ? 'Create a wallet for a goal or purpose. You can add a split rule now or later.'
            : 'Update the wallet name, category, accent colour or target amount.'
        }
        backTo={mode === 'edit' && id ? `/app/wallets/${id}` : '/app/wallets'}
        backLabel={mode === 'edit' ? 'Back to wallet' : 'Back to wallets'}
      />
      <div className="card p-5 sm:p-7">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <PiggyBank className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink-900">Wallet details</p>
            <p className="text-[13px] text-ink-500">New wallets start with a zero balance.</p>
          </div>
        </div>
        <WalletForm
          mode={mode}
          initial={mode === 'edit' ? (walletQ.data as Wallet | undefined) : null}
          showSaveAndRule={mode === 'create'}
          onSaved={(wallet, intent) => {
            if (intent === 'save-rule') {
              navigate(`/app/split-rules/new?walletId=${wallet.id}`);
            } else if (mode === 'create') {
              navigate('/app/wallets');
            } else {
              navigate(`/app/wallets/${id}`);
            }
          }}
          onCancel={() => {
            if (mode === 'edit' && id) navigate(`/app/wallets/${id}`);
            else navigate('/app/wallets');
          }}
        />
        <p className="mt-5 border-t border-ink-100 pt-4 text-xs leading-5 text-ink-500">
          Need to change a wallet later? Open it from your wallet list, or go to{' '}
          <Link to="/app/wallets" className="font-medium text-brand-600 hover:underline">
            Wallets
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

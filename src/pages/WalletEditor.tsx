// WalletEditor page.
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import type { Wallet, WalletDetail as WalletDetailType } from '../lib/types';
import { ErrorState, PageLoader } from '../components/ui/States';
import { WalletForm } from '../components/forms/WalletForm';

/** Create/edit wallet page. */
export default function WalletEditor({ mode }: { mode: 'create' | 'edit' }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const back = mode === 'edit' && id ? `/app/wallets/${id}` : '/app/wallets';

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
            {mode === 'create' ? 'Create New Wallet' : 'Edit Wallet'}
          </h1>
          <p className="mt-1 text-[12px] text-ink-500">
            {mode === 'create'
              ? 'Create a wallet for a goal or purpose. You can add a split rule now or later.'
              : 'Update the wallet name, category, accent colour or target amount.'}
          </p>
        </div>
        <div className="mt-6">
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
            onCancel={() => navigate(back)}
          />
        </div>
      </div>
    </div>
  );
}

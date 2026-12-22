// Hook that reports whether the user can perform KYC-gated actions.
import { useAuth } from './auth';

/** Shared helper: is the signed-in user allowed to move money / create restricted resources? */
export function useKycGate() {
  const { user, kycApproved } = useAuth();
  const approved = kycApproved || user?.kycStatus === 'approved';
  return {
    approved,
    status: user?.kycStatus,
    label: approved ? 'Identity verified' : 'Verification required',
  };
}

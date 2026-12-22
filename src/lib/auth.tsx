// Authentication context and session management.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AUTH_EXPIRED_EVENT, api, tokenStore } from './api';
import type { AuthResponse, MeResponse, Onboarding, User } from './types';

// Shape of the auth context consumed via useAuth.
interface AuthContextValue {
  status: 'loading' | 'authenticated' | 'guest';
  user: User | null;
  onboarding: Onboarding | null;
  isAuthenticated: boolean;
  kycApproved: boolean;
  /** Save a session after login / password setup. */
  setSession: (token: string, data?: Partial<AuthResponse> & { onboarding?: Onboarding; user?: User }) => void;
  /** Refresh /auth/me. */
  refresh: () => Promise<void>;
  /** Local sign-out; pass remote=true to also revoke tokens on the server. */
  signOut: (remote?: boolean) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Provides authentication state and actions to the app.
// Provides authentication state and actions to the app.
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<'loading' | 'authenticated' | 'guest'>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [onboarding, setOnboarding] = useState<Onboarding | null>(null);
  const mountedRef = useRef(true);

  // Clear local auth state and cached queries.
  const clearLocal = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setOnboarding(null);
    setStatus('guest');
    queryClient.clear();
  }, [queryClient]);

  // Load the current user and onboarding from /auth/me.
  const loadMe = useCallback(async () => {
    try {
      const res = await api<MeResponse>('/auth/me');
      setUser(res.user);
      setOnboarding(res.onboarding);
      setStatus('authenticated');
    } catch {
      clearLocal();
    }
  }, [clearLocal]);

  // On mount, restore the session from the stored token.
  useEffect(() => {
    mountedRef.current = true;
    if (tokenStore.get()) {
      loadMe();
    } else {
      setStatus('guest');
    }
    return () => {
      mountedRef.current = false;
    };
  }, [loadMe]);

  // React to token expiry events dispatched by the API client.
  useEffect(() => {
    const onExpired = () => {
      clearLocal();
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [clearLocal]);

  // Keep tabs in sync when the user signs in or out in another tab.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'paysplit.accessToken') return;
      if (event.newValue) loadMe();
      else clearLocal();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [loadMe, clearLocal]);

  // Save a session after login / password setup.
  const setSession = useCallback(
    (token: string, data?: Partial<AuthResponse> & { onboarding?: Onboarding; user?: User }) => {
      tokenStore.set(token);
      if (data?.user) setUser(data.user as User);
      if (data?.onboarding) setOnboarding(data.onboarding);
      setStatus('authenticated');
      queryClient.clear();
      if (!data?.user || !data?.onboarding) {
        loadMe();
      }
    },
    [loadMe, queryClient],
  );

  // Refresh /auth/me and invalidate all queries.
  const refresh = useCallback(async () => {
    await loadMe();
    queryClient.invalidateQueries();
  }, [loadMe, queryClient]);

  // Local sign-out; pass remote=true to also revoke tokens on the server.
  const signOut = useCallback(
    async (remote = true) => {
      if (remote) {
        try {
          await api('/auth/logout', { method: 'POST', timeoutMs: 8000 });
        } catch {
          /* sign out locally even when the server cannot be reached */
        }
      }
      clearLocal();
    },
    [clearLocal],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      onboarding,
      isAuthenticated: status === 'authenticated',
      kycApproved: user?.kycStatus === 'approved',
      setSession,
      refresh,
      signOut,
    }),
    [status, user, onboarding, setSession, refresh, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook to access the auth context. Must be used inside AuthProvider.
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

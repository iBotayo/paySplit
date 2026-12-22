// App routing: public routes, protected app shell, and scroll-to-top on navigation.
import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from './lib/auth';
import { LogoMark } from './components/ui/Logo';
import { AppShell } from './components/layout/AppShell';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import VerifyEmail from './pages/VerifyEmail';
import SetPassword from './pages/SetPassword';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import TransactionDetail from './pages/TransactionDetail';
import Wallets from './pages/Wallets';
import WalletDetail from './pages/WalletDetail';
import WalletEditor from './pages/WalletEditor';
import Beneficiaries from './pages/Beneficiaries';
import BeneficiaryDetail from './pages/BeneficiaryDetail';
import BeneficiaryEditor from './pages/BeneficiaryEditor';
import SplitRules from './pages/SplitRules';
import SplitRuleEditor from './pages/SplitRuleEditor';
import SplitRuns from './pages/SplitRuns';
import SplitRunDetail from './pages/SplitRunDetail';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import Kyc from './pages/Kyc';
import Analytics from './pages/Analytics';
import NotFound from './pages/NotFound';

// Scroll to top on route change.
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

// Guard that redirects unauthenticated users to login.
function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-surface" role="status" aria-live="polite">
        <LogoMark className="size-12" />
        <span className="flex items-center gap-2 text-sm text-ink-500">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Checking your session…
        </span>
      </div>
    );
  }

  if (status === 'guest') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}

/** App. */
export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/set-password" element={<SetPassword />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="transactions" element={<Transactions />} />
            <Route path="transactions/:id" element={<TransactionDetail />} />
            <Route path="wallets" element={<Wallets />} />
            <Route path="wallets/new" element={<WalletEditor mode="create" />} />
            <Route path="wallets/:id" element={<WalletDetail />} />
            <Route path="wallets/:id/edit" element={<WalletEditor mode="edit" />} />
            <Route path="beneficiaries" element={<Beneficiaries />} />
            <Route path="beneficiaries/new" element={<BeneficiaryEditor mode="create" />} />
            <Route path="beneficiaries/:id" element={<BeneficiaryDetail />} />
            <Route path="beneficiaries/:id/edit" element={<BeneficiaryEditor mode="edit" />} />
            <Route path="split-rules" element={<SplitRules />} />
            <Route path="split-rules/new" element={<SplitRuleEditor mode="create" />} />
            <Route path="split-rules/:id/edit" element={<SplitRuleEditor mode="edit" />} />
            <Route path="split-runs" element={<SplitRuns />} />
            <Route path="split-runs/:id" element={<SplitRunDetail />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="settings" element={<Settings />} />
            <Route path="kyc" element={<Kyc />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

import { useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { ThemeProvider } from './context/ThemeContext';
import { DebtClosedPage } from './pages/DebtClosedPage';
import { DebtDetailPage } from './pages/DebtDetailPage';
import { DebtsPage } from './pages/DebtsPage';
import { EditDebtPage } from './pages/EditDebtPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { NewDebtPage } from './pages/NewDebtPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { PasswordResetSentPage } from './pages/PasswordResetSentPage';
import { RegisterPage } from './pages/RegisterPage';
import { RepayDebtPage } from './pages/RepayDebtPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { SearchPage } from './pages/SearchPage';
import { SettingsPage } from './pages/SettingsPage';
import { SettingsSectionPage } from './pages/SettingsSectionPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';

const GUEST_ROUTES = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/forgot-password/sent',
  '/reset-password',
]);

function AppRoutes() {
  const { isAuthenticated } = useAuth();
  const { pathname, navigate } = useRouter();

  useEffect(() => {
    if (!isAuthenticated && !GUEST_ROUTES.has(pathname)) {
      navigate('/login', { replace: true });
    } else if (isAuthenticated && (GUEST_ROUTES.has(pathname) || pathname === '/')) {
      navigate('/debts', { replace: true });
    }
  }, [isAuthenticated, pathname, navigate]);

  if (!isAuthenticated) {
    if (pathname === '/register') return <RegisterPage />;
    if (pathname === '/forgot-password/sent') return <PasswordResetSentPage />;
    if (pathname === '/forgot-password') return <ForgotPasswordPage />;
    if (pathname === '/reset-password') return <ResetPasswordPage />;
    return <LoginPage />;
  }

  if (pathname === '/debts/new') return <NewDebtPage />;
  if (pathname === '/debts/search') return <SearchPage />;
  const repayDebtMatch = /^\/debts\/(\d+)\/repay$/.exec(pathname);
  if (repayDebtMatch) {
    return <RepayDebtPage debtId={Number(repayDebtMatch[1])} />;
  }
  const closedDebtMatch = /^\/debts\/(\d+)\/closed$/.exec(pathname);
  if (closedDebtMatch) {
    return <DebtClosedPage debtId={Number(closedDebtMatch[1])} />;
  }
  const editDebtMatch = /^\/debts\/(\d+)\/edit$/.exec(pathname);
  if (editDebtMatch) {
    return <EditDebtPage debtId={Number(editDebtMatch[1])} />;
  }
  const debtDetailMatch = /^\/debts\/(\d+)$/.exec(pathname);
  if (debtDetailMatch) {
    return <DebtDetailPage debtId={Number(debtDetailMatch[1])} />;
  }
  if (pathname === '/notifications') return <NotificationsPage />;
  if (pathname === '/settings/profile') return <SettingsSectionPage section="profile" />;
  if (pathname === '/settings/password') return <ChangePasswordPage />;
  if (pathname === '/settings/notifications') {
    return <SettingsSectionPage section="notifications" />;
  }
  if (pathname === '/settings/appearance') {
    return <SettingsSectionPage section="appearance" />;
  }
  if (pathname === '/settings/data') return <SettingsSectionPage section="data" />;
  if (pathname === '/settings' || pathname.startsWith('/settings/')) {
    return <SettingsPage />;
  }
  return <DebtsPage />;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationsProvider>
          <RouterProvider>
            <AppRoutes />
          </RouterProvider>
        </NotificationsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

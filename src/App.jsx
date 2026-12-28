import { useEffect, useState } from 'react';
import { meApi } from './api';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AppearancePage } from './pages/AppearancePage';
import { DebtClosedPage } from './pages/DebtClosedPage';
import { DebtDetailPage } from './pages/DebtDetailPage';
import { DebtsPage } from './pages/DebtsPage';
import { EditDebtPage } from './pages/EditDebtPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { NewDebtPage } from './pages/NewDebtPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { NotificationSettingsPage } from './pages/NotificationSettingsPage';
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

  return <AccountRoutes />;
}

function AccountRoutes() {
  const { pathname } = useRouter();
  const { setTheme } = useTheme();
  const [settings, setSettings] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((key) => key + 1);
  const timeZone = settings?.timezone;

  useEffect(() => {
    const controller = new AbortController();
    setLoadError('');
    meApi.getSettings({ signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        setSettings(res);
        if (res.theme) setTheme(res.theme);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setLoadError(err.message || 'Не удалось загрузить настройки');
        }
      });
    return () => controller.abort();
  }, [reloadKey, setTheme]);

  if (pathname === '/debts/new') return <NewDebtPage settings={settings} />;
  if (pathname === '/debts/search') return <SearchPage timeZone={timeZone} />;
  const repayDebtMatch = /^\/debts\/(\d+)\/repay$/.exec(pathname);
  if (repayDebtMatch) {
    return <RepayDebtPage timeZone={timeZone} debtId={Number(repayDebtMatch[1])} />;
  }
  const closedDebtMatch = /^\/debts\/(\d+)\/closed$/.exec(pathname);
  if (closedDebtMatch) {
    return <DebtClosedPage key={pathname} debtId={Number(closedDebtMatch[1])} timeZone={timeZone} />;
  }
  const editDebtMatch = /^\/debts\/(\d+)\/edit$/.exec(pathname);
  if (editDebtMatch) {
    return <EditDebtPage debtId={Number(editDebtMatch[1])} settings={settings} />;
  }
  const debtDetailMatch = /^\/debts\/(\d+)$/.exec(pathname);
  if (debtDetailMatch) {
    return <DebtDetailPage timeZone={timeZone} debtId={Number(debtDetailMatch[1])} />;
  }
  if (pathname === '/notifications') return <NotificationsPage timeZone={timeZone} />;
  if (pathname === '/settings/profile') return <SettingsSectionPage section="profile" />;
  if (pathname === '/settings/password') return <ChangePasswordPage />;
  if (pathname === '/settings/notifications') {
    return (
      <NotificationSettingsPage
        settings={settings}
        setSettings={setSettings}
        loadError={loadError}
        reload={reload}
      />
    );
  }
  if (pathname === '/settings/appearance') {
    return (
      <AppearancePage
        settings={settings}
        setSettings={setSettings}
        loadError={loadError}
        reload={reload}
      />
    );
  }
  if (pathname === '/settings/data') return <SettingsSectionPage section="data" />;
  if (pathname === '/settings' || pathname.startsWith('/settings/')) {
    return <SettingsPage settings={settings} loadError={loadError} reload={reload} />;
  }
  return <DebtsPage timeZone={timeZone} />;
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

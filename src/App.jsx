import { useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { ThemeProvider } from './context/ThemeContext';
import { DebtsPage } from './pages/DebtsPage';
import { LoginPage } from './pages/LoginPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';

const GUEST_ROUTES = new Set(['/login', '/register']);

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
    return <LoginPage />;
  }

  if (pathname === '/notifications') return <NotificationsPage />;
  if (pathname === '/settings') return <SettingsPage />;
  return <DebtsPage />;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RouterProvider>
          <AppRoutes />
        </RouterProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

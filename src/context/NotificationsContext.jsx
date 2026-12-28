import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { notificationsApi } from '../api';
import { useAuth } from './AuthContext';

const NotificationsContext = createContext({
  unreadCount: 0,
  setUnreadCount: () => {},
  refreshUnreadCount: async () => {},
});

export function NotificationsProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async (signal) => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await notificationsApi.getList({ limit: 1 }, { signal });
      if (!signal?.aborted) {
        setUnreadCount(Number(res?.unread_count || 0));
      }
    } catch {
      // keep previous badge value on transient errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return undefined;
    }
    const controller = new AbortController();
    if (window.location.pathname !== '/notifications') {
      refreshUnreadCount(controller.signal);
    }
    return () => controller.abort();
  }, [isAuthenticated, refreshUnreadCount]);

  return (
    <NotificationsContext.Provider
      value={{ unreadCount, setUnreadCount, refreshUnreadCount }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationsContext);
}

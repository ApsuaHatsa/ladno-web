import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authApi,
  clearStoredSession,
  getStoredSession,
  meApi,
  registerSessionLostHandler,
  setStoredSession,
} from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getStoredSession());
  const [isReady, setIsReady] = useState(() => !getStoredSession()?.access_token);

  const applySession = useCallback((nextSession) => {
    setStoredSession(nextSession);
    setSession(nextSession);
  }, []);

  useEffect(() => {
    registerSessionLostHandler(() => {
      setSession(null);
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const current = getStoredSession();
      if (!current?.access_token) {
        if (active) setIsReady(true);
        return;
      }

      try {
        const profile = await meApi.getProfile();
        if (!active) return;
        const updated = { ...getStoredSession(), user: profile };
        applySession(updated);
      } catch (err) {
        if (active && err.status === 401 && !getStoredSession()) setSession(null);
      } finally {
        if (active) setIsReady(true);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, [applySession]);

  const login = useCallback(
    async (credentials) => {
      const data = await authApi.login(credentials);
      applySession(data);
      return data;
    },
    [applySession],
  );

  const register = useCallback(
    async (payload) => {
      const data = await authApi.register(payload);
      applySession(data);
      return data;
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    const refreshToken = getStoredSession()?.refresh_token;
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // clear local session even if server revoke failed
    } finally {
      clearStoredSession();
      setSession(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: session?.user || null,
        isAuthenticated: Boolean(session?.access_token),
        isReady,
        login,
        register,
        logout,
        signOut: logout,
        applySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

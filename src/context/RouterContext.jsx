import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const RouterContext = createContext(null);

function readCurrentLocation() {
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  };
}

function parseTarget(to) {
  const url = new URL(to, window.location.origin);
  return {
    pathname: url.pathname || '/',
    search: url.search || '',
    full: `${url.pathname}${url.search}`,
  };
}

export function RouterProvider({ children }) {
  const [location, setLocation] = useState(readCurrentLocation);

  useEffect(() => {
    const onPopState = () => {
      setLocation(readCurrentLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to, { replace = false } = {}) => {
    const target = parseTarget(to);
    const current = `${window.location.pathname}${window.location.search}`;
    if (target.full === current) return;

    if (replace) {
      window.history.replaceState(null, '', target.full);
    } else {
      window.history.pushState(null, '', target.full);
    }
    setLocation({ pathname: target.pathname, search: target.search });
    window.scrollTo(0, 0);
  }, []);

  const back = useCallback(() => {
    window.history.back();
  }, []);

  return (
    <RouterContext.Provider
      value={{
        pathname: location.pathname,
        search: location.search,
        navigate,
        back,
      }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used inside RouterProvider');
  return ctx;
}

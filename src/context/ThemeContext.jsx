import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'ladno_theme_v1';
const VALID_THEMES = new Set(['light', 'dark', 'system']);

const ThemeContext = createContext(null);

export function hasStoredThemePreference() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return VALID_THEMES.has(saved);
  } catch {
    return false;
  }
}

function readInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return VALID_THEMES.has(saved) ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readInitialTheme);

  const setTheme = useCallback((next) => {
    const valid = VALID_THEMES.has(next) ? next : 'system';
    setThemeState(valid);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, valid);
    } catch {
      // ignore storage failure
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

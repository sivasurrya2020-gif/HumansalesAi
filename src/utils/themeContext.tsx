import React, { createContext, useCallback, useContext, useEffect } from 'react';

export type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'hs_theme_pref';

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

export function readStoredTheme(): ThemeMode {
  return 'light';
}

export function applyThemeClass(_mode: ThemeMode = 'light'): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('dark');
  root.setAttribute('data-theme', 'light');
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    applyThemeClass('light');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    } catch {
      // ignore storage errors
    }
  }, []);

  const setTheme = useCallback((_next: ThemeMode) => {
    applyThemeClass('light');
  }, []);

  const toggleTheme = useCallback(() => {
    applyThemeClass('light');
  }, []);

  return (
    <ThemeContext.Provider value={{ theme: 'light', isDark: false, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

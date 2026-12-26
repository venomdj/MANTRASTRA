import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  chartColors: {
    series1: string;
    series2: string;
    series3: string;
    series4: string;
    series5: string;
    grid: string;
    axis: string;
    tooltipBg: string;
    tooltipBorder: string;
    tooltipInk: string;
  };
}

const THEME_STORAGE_KEY = 'chayan_theme';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getInitialTheme(): ThemeMode {
  try {
    const stored =
      localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // ignore storage restrictions
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const chartColors = useMemo(
    () =>
      theme === 'dark'
        ? {
            series1: '#6AD6A3',
            series2: '#3DAA7A',
            series3: '#F2ECE1',
            series4: '#B5A895',
            series5: '#E5C77B',
            grid: 'rgba(242, 236, 225, 0.10)',
            axis: '#B5A895',
            tooltipBg: '#1C1A19',
            tooltipBorder: '#786D5F',
            tooltipInk: '#F2ECE1',
          }
        : {
            series1: '#104E6F',
            series2: '#1E7EA0',
            series3: '#4DB6D6',
            series4: '#0B2A3D',
            series5: '#126B53',
            grid: 'rgba(11, 42, 61, 0.12)',
            axis: '#335A70',
            tooltipBg: '#F4FCFF',
            tooltipBorder: '#5B8BA3',
            tooltipInk: '#0B2A3D',
          },
    [theme]
  );

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, chartColors }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

export type ThemeMode = 'light' | 'dark';

export interface ThemeWipeOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode, origin?: ThemeWipeOrigin) => void;
  toggleTheme: (origin?: ThemeWipeOrigin) => void;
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

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

const THEME_STORAGE_KEY = 'chayan_theme';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getInitialTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // ignore storage restrictions
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function applyThemeToDom(mode: ThemeMode) {
  const root = document.documentElement;
  root.setAttribute('data-theme', mode);
  root.classList.toggle('dark', mode === 'dark');
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const wipingRef = useRef(false);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const transitionToTheme = useCallback((next: ThemeMode, origin?: ThemeWipeOrigin) => {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => ViewTransitionLike;
    };
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (
      typeof doc.startViewTransition !== 'function' ||
      prefersReduced ||
      wipingRef.current
    ) {
      setThemeState(next);
      return;
    }

    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? window.innerHeight / 2;
    const maxDist = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    // Solid inner core radius of theme-wipe ink-splat SVG is ~23.6% of its box width;
    // scaling to 5.0x maxDist ensures every corner is 100% covered.
    const endSize = Math.ceil(maxDist * 5);

    const root = document.documentElement;
    wipingRef.current = true;
    root.classList.add('theme-wiping');

    let vt: ViewTransitionLike;
    try {
      vt = doc.startViewTransition(() => {
        applyThemeToDom(next);
        flushSync(() => {
          setThemeState(next);
        });
      });
    } catch {
      root.classList.remove('theme-wiping');
      wipingRef.current = false;
      setThemeState(next);
      return;
    }

    vt.ready
      .then(() => {
        root.animate(
          [
            {
              maskSize: '0px 0px',
              maskPosition: `${x}px ${y}px`,
            },
            {
              maskSize: `${endSize}px ${endSize}px`,
              maskPosition: `${x - endSize / 2}px ${y - endSize / 2}px`,
            },
          ],
          {
            duration: 780,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'forwards',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => {
        // view transition aborted; DOM is already updated
      });

    vt.finished
      .catch(() => {})
      .finally(() => {
        root.classList.remove('theme-wiping');
        wipingRef.current = false;
      });
  }, []);

  const setTheme = useCallback(
    (mode: ThemeMode, origin?: ThemeWipeOrigin) => {
      if (mode === theme) return;
      transitionToTheme(mode, origin);
    },
    [theme, transitionToTheme],
  );

  const toggleTheme = useCallback(
    (origin?: ThemeWipeOrigin) => {
      transitionToTheme(theme === 'light' ? 'dark' : 'light', origin);
    },
    [theme, transitionToTheme],
  );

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
    [theme],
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

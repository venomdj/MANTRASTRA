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

/**
 * Ink splat as a CSS path(): one billowing blob plus detached droplets.
 * Every keyframe has the same commands, so the browser can interpolate them.
 */
function buildInkSplat(cx: number, cy: number, radius: number, phase: number, wobble: number, spray: number): string {
  const N = 32;
  const point = (i: number) => {
    const a = (Math.PI * 2 * i) / N;
    const r = radius * (1 + wobble * (0.14 * Math.sin(3 * a + phase) + 0.1 * Math.cos(5 * a - phase) + 0.07 * Math.sin(9 * a + phase * 0.7)));
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const f = (n: number) => n.toFixed(1);
  const mid = (p: number[], q: number[]) => `${f((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2)}`;
  let d = `M ${mid(point(N - 1), point(0))}`;
  for (let i = 0; i < N; i++) {
    const p = point(i);
    d += ` Q ${f(p[0])} ${f(p[1])} ${mid(p, point(i + 1))}`;
  }
  d += ' Z';
  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * 2 * i) / 14 + 0.12 * Math.sin(i * 7) + phase * 0.18;
    const dist = radius * (1.28 + 0.14 * Math.sin(i * 5 + phase));
    const r = spray * (8 + ((i * 11) % 16));
    const x = cx + dist * Math.cos(a) - r;
    const y = cy + dist * Math.sin(a);
    d += ` M ${f(x)} ${f(y)} a ${f(r)} ${f(r)} 0 1 1 ${f(2 * r)} 0 a ${f(r)} ${f(r)} 0 1 1 ${f(-2 * r)} 0 Z`;
  }
  return `path("${d}")`;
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
      applyThemeToDom(next);
      setThemeState(next);
      return;
    }

    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? window.innerHeight / 2;
    const maxDist = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    const endRadius = maxDist * 1.45;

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
      applyThemeToDom(next);
      setThemeState(next);
      return;
    }

    vt.ready
      .then(() => {
        root.animate(
          [
            { clipPath: buildInkSplat(x, y, 1, 0.2, 1, 0), offset: 0 },
            { clipPath: buildInkSplat(x, y, endRadius * 0.2, 0.7, 1.25, 1), offset: 0.3 },
            { clipPath: buildInkSplat(x, y, endRadius * 0.55, 1.3, 1, 1.4), offset: 0.65 },
            { clipPath: buildInkSplat(x, y, endRadius, 1.85, 0.15, 0.5), offset: 1 },
          ],
          {
            duration: 780,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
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

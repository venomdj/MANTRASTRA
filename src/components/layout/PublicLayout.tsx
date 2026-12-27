import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useApp } from '../../context/AppContext';
import { ChayanWordmark } from '../ui/Brand';
import { CHAYAN_EASE, CHAYAN_NAV_SPRING, CHAYAN_RUBBER, FluidWaveDivider, PageTransition, ScrollProgressBar } from '../ui/Motion';
import { Button } from '../ui/Primitives';

export function ThemeToggleButton({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const reduce = useReducedMotion();
  const isDark = theme === 'dark';
  return (
    <motion.button
      type="button"
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        toggleTheme({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        });
      }}
      whileTap={reduce ? undefined : { scale: 0.88 }}
      transition={CHAYAN_RUBBER}
      aria-label={isDark ? 'Switch to Arctic Ice light theme' : 'Switch to Black Sesame dark theme'}
      title={isDark ? 'Switch to Arctic Ice light theme' : 'Switch to Black Sesame dark theme'}
      className="neu-raised-btn btn-tactile inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] hover:border-[var(--border-control)] cursor-pointer min-h-9 min-w-9 px-3 text-xs font-medium whitespace-nowrap shrink-0"
    >
      <span className="inline-grid">
      <AnimatePresence initial={false}>
      <motion.span
        key={theme}
        initial={reduce ? false : { rotate: -95, opacity: 0, scale: 0.6 }}
        animate={{ rotate: 0, opacity: 1, scale: 1 }}
        exit={reduce ? undefined : { rotate: 95, opacity: 0, scale: 0.6 }}
        transition={reduce ? { duration: 0 } : CHAYAN_RUBBER}
        className="inline-flex [grid-area:1/1]"
      >
        {isDark ? <Moon className="w-3.5 h-3.5" aria-hidden="true" /> : <Sun className="w-3.5 h-3.5" aria-hidden="true" />}
      </motion.span>
      </AnimatePresence>
      </span>
      {!compact ? <span className="hidden xl:inline">{isDark ? 'Arctic Ice' : 'Black Sesame'}</span> : null}
    </motion.button>
  );
}

const PUBLIC_LINKS = [
  { label: 'Product', href: '/#product' },
  { label: 'Portals', href: '/#roles' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Readiness', href: '/#readiness' },
  { label: 'About', href: '/about' },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const { session } = useApp();
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
      if (location.pathname !== '/') {
        setActiveSection(null);
        return;
      }

      const sectionIds = ['product', 'roles', 'how-it-works', 'readiness'];
      const probe = window.scrollY + window.innerHeight * 0.4;
      let current: string | null = null;
      let firstTop = Infinity;
      let lastBottom = -Infinity;
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const bottom = top + rect.height;
        if (top < firstTop) firstTop = top;
        if (bottom > lastBottom) lastBottom = bottom;
        if (probe >= top) {
          current = id;
        }
      }
      if (probe < firstTop || probe >= lastBottom) {
        current = null;
      }
      setActiveSection(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [location.pathname]);

  const handleNavClick = (href: string) => {
    setMenuOpen(false);
    if (href.startsWith('/#')) {
      const id = href.slice(2);
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate(href);
    }
  };

  const portalHref = session ? `/${session.role}` : '/signup';

  const handleNavPointerMove = (e: PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty('--nav-mx', `${x.toFixed(1)}%`);
    e.currentTarget.style.setProperty('--nav-my', `${y.toFixed(1)}%`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <ScrollProgressBar />

      {/* Floating thick liquid-glass header bar spanning full viewport width */}
      <div className="sticky top-3 z-40 px-2 sm:px-4 lg:px-5 pointer-events-none">
        <motion.header
          data-scrolled={isScrolled ? 'true' : 'false'}
          onPointerMove={handleNavPointerMove}
          initial={reduce ? false : { opacity: 0, y: -16, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={reduce ? { duration: 0 } : { duration: 0.48, ease: CHAYAN_EASE }}
          className="floating-nav pointer-events-auto w-full rounded-[22px] px-4 sm:px-6 lg:px-8"
        >
          <div className="relative z-10 h-[72px] sm:h-[80px] flex items-center justify-between gap-4">
            <Link
              to="/"
              onClick={() => {
                setMenuOpen(false);
                setHoveredNav(null);
                setActiveSection(null);
                const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'auto'
                  : 'smooth';
                window.scrollTo({ top: 0, behavior });
              }}
              className="inline-flex items-center shrink-0 transition-opacity hover:opacity-85 pl-0.5"
              aria-label="CHAYAN home"
            >
              <img
                src="/images/chayan-logo-light.png"
                alt="CHAYAN"
                className="h-10 sm:h-11 w-auto object-contain dark:hidden select-none"
                draggable={false}
              />
              <img
                src="/images/chayan-logo-dark.png"
                alt="CHAYAN"
                className="h-10 sm:h-11 w-auto object-contain hidden dark:block select-none"
                draggable={false}
              />
            </Link>

            {/* Primary nav with spread spacing & convex bulged-out sliding pill (visible lg+) */}
            <nav
              aria-label="Primary"
              onMouseLeave={() => setHoveredNav(null)}
              className="hidden lg:flex items-center lg:gap-1 xl:gap-7 2xl:gap-10"
            >
              {PUBLIC_LINKS.map((link) => {
                const isHash = link.href.startsWith('/#');
                const hashId = isHash ? link.href.slice(2) : null;
                const isCurrent = !isHash && link.href === location.pathname;
                const isActiveSection = isHash && location.pathname === '/' && activeSection === hashId;
                const isHighlighted = isCurrent || isActiveSection || hoveredNav === link.label;
                const showPill =
                  hoveredNav === link.label || (!hoveredNav && (isCurrent || isActiveSection));

                return (
                  <motion.button
                    key={link.label}
                    type="button"
                    aria-current={isCurrent ? 'page' : undefined}
                    onMouseEnter={() => setHoveredNav(link.label)}
                    onFocus={() => setHoveredNav(link.label)}
                    onBlur={() => setHoveredNav(null)}
                    onClick={() => handleNavClick(link.href)}
                    animate={{ scale: showPill ? 1.04 : 1 }}
                    whileTap={{ scale: 0.96 }}
                    transition={CHAYAN_NAV_SPRING}
                    className={`relative px-3 xl:px-6 py-2.5 rounded-full text-[14px] xl:text-[16px] font-medium tracking-[-0.01em] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-300 ${
                      isHighlighted
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {showPill ? (
                      <motion.span
                        layoutId="public-nav-pill"
                        transition={CHAYAN_NAV_SPRING}
                        aria-hidden="true"
                        className="nav-pill-raised absolute inset-0 rounded-full pointer-events-none"
                      />
                    ) : null}
                    <span className="relative z-10">{link.label}</span>
                  </motion.button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <ThemeToggleButton compact />
              <Button
                size="md"
                variant="secondary"
                className="hidden sm:inline-flex min-h-10 px-5"
                onClick={() => navigate('/login')}
              >
                Log in
              </Button>
              <Button
                size="md"
                variant="editorial"
                className="hidden sm:inline-flex min-h-10 px-5"
                onClick={() => navigate(portalHref)}
              >
                {session ? 'Open portal' : 'Get started'}
              </Button>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
                className="lg:hidden btn-tactile inline-flex items-center justify-center min-h-9 min-w-9 rounded-full border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
              >
                {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {menuOpen ? (
              <motion.div
                key="mobile-public-menu"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: CHAYAN_EASE }}
                className="lg:hidden border-t border-[var(--border-subtle)] py-3 space-y-1"
              >
                {PUBLIC_LINKS.map((link) => (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => handleNavClick(link.href)}
                    className="block w-full text-left px-3.5 py-2.5 rounded-full text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] min-h-[42px] cursor-pointer transition-colors"
                  >
                    {link.label}
                  </button>
                ))}
                <div className="pt-3 mt-2 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-2">
                  <Button
                    variant="secondary"
                    size="md"
                    className="w-full"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/login');
                    }}
                  >
                    Log in
                  </Button>
                  <Button
                    variant="editorial"
                    size="md"
                    className="w-full"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate(portalHref);
                    }}
                  >
                    {session ? 'Open portal' : 'Get started'}
                  </Button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.header>
      </div>

      <main className="flex-1">
        <PageTransition routeKey={location.pathname}>{children}</PageTransition>
      </main>

      <FluidWaveDivider from="var(--bg-canvas)" to="var(--bg-surface)" />
      <footer className="bg-[var(--bg-surface)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <ChayanWordmark />
              <p className="text-sm text-[var(--text-muted)] max-w-sm leading-relaxed">
                Placement readiness and drive management built for Madan Mohan Malaviya University of Technology (MMMUT).
              </p>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <p className="text-sm font-semibold text-[var(--text-primary)]">Product</p>
              <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('/#product')}
                    className="hover:text-[var(--accent-link)] cursor-pointer transition-colors"
                  >
                    Overview
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('/#how-it-works')}
                    className="hover:text-[var(--accent-link)] cursor-pointer transition-colors"
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[var(--accent-link)] transition-colors">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-[var(--accent-link)] transition-colors">
                    Privacy
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <p className="text-sm font-semibold text-[var(--text-primary)]">Portals</p>
              <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                <li>
                  <Link to="/login?role=student" className="hover:text-[var(--accent-link)] transition-colors">
                    For Students
                  </Link>
                </li>
                <li>
                  <Link to="/login?role=company" className="hover:text-[var(--accent-link)] transition-colors">
                    For Companies
                  </Link>
                </li>
                <li>
                  <Link to="/login?role=admin" className="hover:text-[var(--accent-link)] transition-colors">
                    Admin / T&amp;P
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="text-sm font-semibold text-[var(--text-primary)]">Get started</p>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                Students and companies can register in local demo mode. Admin access is provisioned by the university.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="editorial" onClick={() => navigate('/signup')}>
                  Create account
                </Button>
                <Button size="sm" variant="secondary" onClick={() => navigate('/login')}>
                  Log in
                </Button>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span className="font-semibold tracking-[0.10em] text-[var(--text-primary)]">CHAYAN</span>
            <span>Madan Mohan Malaviya University of Technology (MMMUT)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

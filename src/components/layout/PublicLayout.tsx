import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useApp } from '../../context/AppContext';
import { ChayanWordmark } from '../ui/Brand';
import { CHAYAN_EASE, PageTransition, ScrollProgressBar } from '../ui/Motion';
import { Button } from '../ui/Primitives';

export function ThemeToggleButton({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to Arctic Ice light theme' : 'Switch to Cherry Cola dark theme'}
      title={isDark ? 'Switch to Arctic Ice light theme' : 'Switch to Cherry Cola dark theme'}
      className="btn-tactile btn-secondary-neu inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer min-h-[40px] min-w-[40px] px-2.5 text-xs font-medium whitespace-nowrap shrink-0"
    >
      <motion.span
        key={theme}
        initial={{ rotate: -25, opacity: 0, scale: 0.85 }}
        animate={{ rotate: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.22, ease: CHAYAN_EASE }}
        className="inline-flex"
      >
        {isDark ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
      </motion.span>
      {!compact ? <span className="hidden xl:inline">{isDark ? 'Day' : 'Night'}</span> : null}
    </button>
  );
}

const PUBLIC_LINKS = [
  { label: 'Product', href: '/#product' },
  { label: 'For Students', href: '/#roles' },
  { label: 'For Companies', href: '/#roles' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'About', href: '/about' },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const { session } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);

      if (location.pathname !== '/') {
        setActiveSection(null);
        return;
      }

      const sectionIds = ['product', 'roles', 'how-it-works'];
      const probe = window.scrollY + 180;
      let current: string | null = null;
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.offsetTop;
        const bottom = top + el.offsetHeight;
        if (probe >= top && probe < bottom) {
          current = id;
          break;
        }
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

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <ScrollProgressBar />

      <header
        className={`sticky top-0 z-40 header-surface border-b transition-[border-color,box-shadow] duration-200 ${
          scrolled
            ? 'border-[var(--border-control)] shadow-[var(--surface-shadow)]'
            : 'border-[var(--border-subtle)]'
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 lg:gap-8">
          <Link
            to="/"
            className="inline-flex items-center whitespace-nowrap shrink-0 transition-opacity hover:opacity-85"
            aria-label="CHAYAN home"
          >
            <ChayanWordmark />
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
            {PUBLIC_LINKS.map((link) => {
              const isHash = link.href.startsWith('/#');
              const hashId = isHash ? link.href.slice(2) : null;
              const isCurrent = !isHash && link.href === location.pathname;
              const isActiveSection = isHash && location.pathname === '/' && activeSection === hashId;
              return (
                <button
                  key={link.label}
                  type="button"
                  aria-current={isCurrent ? 'page' : undefined}
                  data-active={isActiveSection ? 'true' : undefined}
                  onClick={() => handleNavClick(link.href)}
                  className={`nav-underline text-sm whitespace-nowrap shrink-0 cursor-pointer py-1.5 ${
                    isCurrent || isActiveSection
                      ? 'text-[var(--ink)] font-medium'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <ThemeToggleButton compact />
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] rounded-[10px] min-h-[40px] whitespace-nowrap shrink-0 transition-colors"
            >
              Log in
            </Link>
            <Button
              size="md"
              variant="secondary"
              className="hidden sm:inline-flex"
              onClick={() => navigate(portalHref)}
            >
              {session ? 'Open portal' : 'Get started'}
            </Button>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="lg:hidden btn-tactile btn-secondary-neu inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen ? (
            <motion.div
              key="mobile-public-menu"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: CHAYAN_EASE }}
              className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 space-y-1.5 shadow-[var(--surface-shadow)]"
            >
              {PUBLIC_LINKS.map((link) => (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => handleNavClick(link.href)}
                  className="block w-full text-left px-3 py-2.5 rounded-[8px] text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] min-h-[44px] cursor-pointer transition-colors"
                >
                  {link.label}
                </button>
              ))}
              <div className="pt-3 mt-2 border-t border-[var(--border)] flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="btn-secondary-neu w-full inline-flex items-center justify-center px-4 py-2.5 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-sm font-medium text-[var(--ink)] min-h-[44px]"
                >
                  Log in
                </Link>
                <Button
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
      </header>

      <main className="flex-1">
        <PageTransition routeKey={location.pathname}>{children}</PageTransition>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] mt-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <ChayanWordmark />
              <p className="text-sm text-[var(--ink-muted)] max-w-sm leading-relaxed">
                A unified placement readiness and drive management platform for Madan Mohan Malaviya University of Technology (MMMUT).
              </p>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <p className="text-sm font-semibold text-[var(--ink)]">Product</p>
              <ul className="space-y-2 text-sm text-[var(--ink-muted)]">
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('/#product')}
                    className="hover:text-[var(--ink)] cursor-pointer transition-colors"
                  >
                    Overview
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavClick('/#how-it-works')}
                    className="hover:text-[var(--ink)] cursor-pointer transition-colors"
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[var(--ink)] transition-colors">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-[var(--ink)] transition-colors">
                    Privacy
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <p className="text-sm font-semibold text-[var(--ink)]">Portals</p>
              <ul className="space-y-2 text-sm text-[var(--ink-muted)]">
                <li>
                  <Link to="/login?role=student" className="hover:text-[var(--ink)] transition-colors">
                    For Students
                  </Link>
                </li>
                <li>
                  <Link to="/login?role=company" className="hover:text-[var(--ink)] transition-colors">
                    For Companies
                  </Link>
                </li>
                <li>
                  <Link to="/login?role=admin" className="hover:text-[var(--ink)] transition-colors">
                    Admin / T&amp;P
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <p className="text-sm font-semibold text-[var(--ink)]">Get started</p>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Students and companies can register in demo mode. Admin access is provisioned by the university.
              </p>
              <div className="pt-1 flex flex-wrap gap-2">
                <Link
                  to="/signup"
                  className="text-sm font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75 transition-opacity"
                >
                  Create account
                </Link>
                <span className="text-[var(--ink-muted)]" aria-hidden="true">
                  ·
                </span>
                <Link
                  to="/login"
                  className="text-sm font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75 transition-opacity"
                >
                  Log in
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span className="font-semibold tracking-[0.14em] text-[var(--ink)]">CHAYAN</span>
            <span>Madan Mohan Malaviya University of Technology (MMMUT)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

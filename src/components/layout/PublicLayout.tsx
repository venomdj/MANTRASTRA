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
      className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-selected)] hover:border-[var(--accent-link)] cursor-pointer min-h-[38px] min-w-[38px] px-3 text-xs font-semibold whitespace-nowrap shrink-0"
    >
      <motion.span
        key={theme}
        initial={{ rotate: -25, opacity: 0, scale: 0.82 }}
        animate={{ rotate: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.24, ease: CHAYAN_EASE }}
        className="inline-flex"
      >
        {isDark ? <Sun className="w-3.5 h-3.5" aria-hidden="true" /> : <Moon className="w-3.5 h-3.5" aria-hidden="true" />}
      </motion.span>
      {!compact ? <span className="hidden xl:inline">{isDark ? 'Arctic Ice' : 'Cherry Cola'}</span> : null}
    </button>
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
  const { session } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => {
      if (location.pathname !== '/') {
        setActiveSection(null);
        return;
      }

      const sectionIds = ['product', 'roles', 'how-it-works', 'readiness'];
      const probe = window.scrollY + 190;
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

      {/* Floating frosted header bar modeled on teamcafeteria.com/2027 */}
      <div className="sticky top-3 z-40 px-3 sm:px-6 lg:px-10 pointer-events-none">
        <header className="floating-nav pointer-events-auto mx-auto max-w-[1280px] rounded-[16px] px-3.5 sm:px-5">
          <div className="h-[58px] flex items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center whitespace-nowrap shrink-0 transition-opacity hover:opacity-80 pl-0.5"
              aria-label="CHAYAN home"
            >
              <ChayanWordmark />
            </Link>

            {/* Primary nav with sliding pill hover/active indicator (visible md+) */}
            <nav
              aria-label="Primary"
              onMouseLeave={() => setHoveredNav(null)}
              className="hidden md:flex items-center gap-0.5"
            >
              {PUBLIC_LINKS.map((link) => {
                const isHash = link.href.startsWith('/#');
                const hashId = isHash ? link.href.slice(2) : null;
                const isCurrent = !isHash && link.href === location.pathname;
                const isActiveSection = isHash && location.pathname === '/' && activeSection === hashId;
                const showPill =
                  hoveredNav === link.label || (!hoveredNav && (isCurrent || isActiveSection));

                return (
                  <button
                    key={link.label}
                    type="button"
                    aria-current={isCurrent ? 'page' : undefined}
                    onMouseEnter={() => setHoveredNav(link.label)}
                    onFocus={() => setHoveredNav(link.label)}
                    onBlur={() => setHoveredNav(null)}
                    onClick={() => handleNavClick(link.href)}
                    className={`relative px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isCurrent || isActiveSection || hoveredNav === link.label
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {showPill ? (
                      <motion.span
                        layoutId="public-nav-pill"
                        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-[var(--nav-pill-bg)] border border-[var(--border-subtle)] pointer-events-none"
                      />
                    ) : null}
                    <span className="relative z-10">{link.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <ThemeToggleButton compact />
              <Button
                size="sm"
                variant="secondary"
                className="hidden sm:inline-flex min-h-[36px] px-4"
                onClick={() => navigate('/login')}
              >
                Log in
              </Button>
              <Button
                size="sm"
                variant="editorial"
                roll
                className="hidden sm:inline-flex min-h-[36px] px-4"
                onClick={() => navigate(portalHref)}
              >
                {session ? 'Open portal' : 'Get started'}
              </Button>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
                className="md:hidden btn-tactile inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-full border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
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
                className="md:hidden border-t border-[var(--border-subtle)] py-3 space-y-1"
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
        </header>
      </div>

      <main className="flex-1">
        <PageTransition routeKey={location.pathname}>{children}</PageTransition>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] mt-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <ChayanWordmark />
              <p className="text-sm text-[var(--text-muted)] max-w-sm leading-relaxed">
                Placement readiness and drive management built for Madan Mohan Malaviya University of Technology (MMMUT).
              </p>
              <div className="pt-1 flex flex-wrap gap-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-mono bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                  Student
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-mono bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                  Company
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-mono bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                  Admin / T&amp;P
                </span>
              </div>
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
            <span className="font-bold tracking-[0.14em] text-[var(--text-primary)]">CHAYAN</span>
            <span>Madan Mohan Malaviya University of Technology (MMMUT)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

import { useState, type ComponentType, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  Settings,
  ShieldCheck,
  Target,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { UserRole } from '../../domain/types';
import { ChayanWordmark } from '../ui/Brand';
import { CHAYAN_EASE, CHAYAN_SPRING, PageTransition } from '../ui/Motion';
import { ThemeToggleButton } from './PublicLayout';

interface NavItem {
  label: string;
  to: string;
  icon: ComponentType<{ className?: string }>;
  end?: boolean;
  mobilePrimary?: boolean;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  student: [
    { label: 'Overview', to: '/student', icon: LayoutDashboard, end: true, mobilePrimary: true },
    { label: 'Drives', to: '/student/drives', icon: Briefcase, mobilePrimary: true },
    { label: 'Applications', to: '/student/applications', icon: ClipboardCheck, mobilePrimary: true },
    { label: 'Preparation', to: '/student/preparation', icon: Compass, mobilePrimary: true },
    { label: 'Quests', to: '/student/quests', icon: Target },
    { label: 'Leaderboard', to: '/student/leaderboard', icon: Trophy },
    { label: 'Experiences', to: '/student/experiences', icon: MessageSquareText },
    { label: 'Profile', to: '/student/profile', icon: User },
    { label: 'Notifications', to: '/student/notifications', icon: Bell },
    { label: 'Settings', to: '/student/settings', icon: Settings },
  ],
  company: [
    { label: 'Overview', to: '/company', icon: LayoutDashboard, end: true, mobilePrimary: true },
    { label: 'Drives', to: '/company/drives', icon: Briefcase, mobilePrimary: true },
    { label: 'Applicants', to: '/company/applicants', icon: Users, mobilePrimary: true },
    { label: 'Analytics', to: '/company/analytics', icon: BarChart3, mobilePrimary: true },
    { label: 'Profile', to: '/company/profile', icon: Building2 },
    { label: 'Notifications', to: '/company/notifications', icon: Bell },
    { label: 'Settings', to: '/company/settings', icon: Settings },
  ],
  admin: [
    { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true, mobilePrimary: true },
    { label: 'Drives', to: '/admin/drives', icon: Briefcase, mobilePrimary: true },
    { label: 'Applications', to: '/admin/applications', icon: ClipboardCheck, mobilePrimary: true },
    { label: 'Companies', to: '/admin/companies', icon: Building2 },
    { label: 'Students', to: '/admin/students', icon: GraduationCap },
    { label: 'Experiences', to: '/admin/experiences', icon: MessageSquareText },
    { label: 'Automation', to: '/admin/automation', icon: Activity },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3, mobilePrimary: true },
    { label: 'Reports', to: '/admin/reports', icon: FileSpreadsheet },
    { label: 'Notifications', to: '/admin/notifications', icon: Bell },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ],
};

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student Portal',
  company: 'Company Portal',
  admin: 'Admin / T&P Center',
};

export function AppShell({ children }: { children: ReactNode }) {
  const { session, currentUser, currentCompany, unreadCount, logout } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const role: UserRole = session?.role || 'student';
  const navItems = ROLE_NAV[role];
  const mobilePrimary = navItems.filter((i) => i.mobilePrimary).slice(0, 4);

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  const currentNavLabel =
    navItems.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    )?.label || ROLE_LABELS[role];

  const subtitle =
    role === 'company'
      ? currentCompany?.name || 'Company'
      : role === 'admin'
        ? 'MMMUT T&P Cell'
        : currentUser?.roll_no || 'MMMUT Student';

  const renderNavLinks = (isCollapsed: boolean, scope: string, onSelect?: () => void) => (
    <nav aria-label={`${role} navigation`} className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = item.end
          ? location.pathname === item.to
          : location.pathname.startsWith(item.to);
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onSelect}
            title={isCollapsed ? item.label : undefined}
            className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm font-medium transition-colors min-h-[42px] whitespace-nowrap ${
              active
                ? 'text-[var(--sidebar-active-ink)]'
                : 'text-[var(--sidebar-muted)] hover:text-[var(--sidebar-ink)] hover:bg-[var(--sidebar-active)]/55'
            } ${isCollapsed ? 'justify-center px-2' : ''}`}
          >
            {active ? (
              <motion.span
                layoutId={`sidebar-active-${scope}-${role}`}
                transition={CHAYAN_SPRING}
                aria-hidden="true"
                className="absolute inset-0 rounded-[10px] bg-[var(--sidebar-active)] border border-[var(--sidebar-active-border)]"
              />
            ) : null}
            <Icon
              className="relative z-10 w-[18px] h-[18px] shrink-0 transition-transform duration-150 group-hover:translate-x-[1px]"
              aria-hidden="true"
            />
            {!isCollapsed ? (
              <span className="relative z-10 truncate flex-1">{item.label}</span>
            ) : null}
            {!isCollapsed && item.label === 'Notifications' && unreadCount > 0 ? (
              <span className="relative z-10 tabular-nums font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-[6px] bg-[var(--sidebar-badge-bg)] text-[var(--sidebar-badge-ink)]">
                {unreadCount}
              </span>
            ) : null}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--ink)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-[var(--sidebar-ink)] sticky top-0 h-screen transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] no-print ${
          collapsed ? 'w-[74px]' : 'w-[252px]'
        }`}
      >
        <div className="h-16 px-4 border-b border-[var(--sidebar-border)] flex items-center justify-between gap-2">
          {!collapsed ? (
            <Link to="/" className="min-w-0 transition-opacity hover:opacity-85">
              <ChayanWordmark inverted />
              <span className="block text-[11px] text-[var(--sidebar-muted)] truncate mt-1 pl-[34px]">
                {ROLE_LABELS[role]}
              </span>
            </Link>
          ) : (
            <Link
              to="/"
              aria-label="CHAYAN home"
              className="mx-auto inline-flex items-center justify-center transition-opacity hover:opacity-85"
            >
              <ChayanWordmark inverted compact />
            </Link>
          )}
          {!collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-[8px] text-[var(--sidebar-muted)] hover:text-[var(--sidebar-ink)] hover:bg-[var(--sidebar-active)] cursor-pointer transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        {renderNavLinks(collapsed, 'desktop')}

        <div className="p-3 border-t border-[var(--sidebar-border)] space-y-2">
          {collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="w-full flex items-center justify-center py-2.5 rounded-[10px] text-[var(--sidebar-muted)] hover:text-[var(--sidebar-ink)] hover:bg-[var(--sidebar-active)] cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="px-3 py-2.5 rounded-[10px] bg-[var(--sidebar-active)]/65 border border-[var(--sidebar-border)]">
              <p className="text-xs font-medium text-[var(--sidebar-ink)] truncate">
                {currentUser?.name || 'Demo user'}
              </p>
              <p className="text-[11px] font-mono text-[var(--sidebar-muted)] truncate mt-0.5">
                {subtitle}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm text-[var(--sidebar-muted)] hover:text-[var(--sidebar-ink)] hover:bg-[var(--sidebar-active)] cursor-pointer min-h-[40px] transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span>Sign out</span> : null}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen ? (
          <motion.div
            key="mobile-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="lg:hidden fixed inset-0 z-50 flex bg-[var(--overlay-scrim)]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setDrawerOpen(false);
            }}
          >
            <motion.aside
              key="mobile-drawer-panel"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.24, ease: CHAYAN_EASE }}
              className="w-[276px] max-w-[84vw] h-full flex flex-col bg-[var(--sidebar-bg)] text-[var(--sidebar-ink)] border-r border-[var(--sidebar-border)] shadow-2xl"
            >
              <div className="h-16 px-4 border-b border-[var(--sidebar-border)] flex items-center justify-between">
                <div>
                  <ChayanWordmark inverted />
                  <p className="text-[11px] text-[var(--sidebar-muted)] mt-1 pl-[34px]">
                    {ROLE_LABELS[role]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="p-2 rounded-[8px] text-[var(--sidebar-muted)] hover:text-[var(--sidebar-ink)] cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNavLinks(false, 'mobile', () => setDrawerOpen(false))}
              <div className="p-3 border-t border-[var(--sidebar-border)] space-y-2">
                <div className="px-3 py-2 rounded-[10px] bg-[var(--sidebar-active)]/55">
                  <p className="text-xs font-medium text-[var(--sidebar-ink)] truncate">
                    {currentUser?.name}
                  </p>
                  <p className="text-[11px] font-mono text-[var(--sidebar-muted)] truncate">
                    {subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm text-[var(--sidebar-muted)] hover:text-[var(--sidebar-ink)] hover:bg-[var(--sidebar-active)] min-h-[44px] cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border)] topbar-surface px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden btn-tactile inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-full border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-mono text-[var(--ink-muted)] truncate hidden sm:block tracking-tight">
                {ROLE_LABELS[role]}
              </p>
              <p className="text-sm font-semibold text-[var(--ink)] truncate">
                {currentNavLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/${role}/notifications`}
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              className="btn-tactile relative inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-full border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-selected)] hover:border-[var(--accent-link)]"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              ) : null}
            </Link>
            <ThemeToggleButton compact />
            <Link
              to={`/${role}/settings`}
              className="btn-tactile hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border-control)] bg-[var(--bg-surface)] hover:bg-[var(--bg-selected)] hover:border-[var(--accent-link)] min-h-[38px] text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap"
            >
              {role === 'admin' ? (
                <ShieldCheck className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
              ) : (
                <FileText className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
              )}
              <span className="max-w-[140px] truncate">{currentUser?.name || 'Account'}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1300px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12 min-w-0">
          <PageTransition routeKey={location.pathname}>{children}</PageTransition>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border)] topbar-surface grid grid-cols-4 no-print"
      >
        {mobilePrimary.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 py-2 min-h-[58px] text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-[var(--accent-link)]'
                    : 'text-[var(--text-muted)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-5 right-5 h-[2px] rounded-b bg-[var(--accent-link)]"
                    />
                  ) : null}
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span className="truncate max-w-full px-1">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-1 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)] mb-4 transition-colors"
    >
      <ChevronLeft
        className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5"
        aria-hidden="true"
      />
      <span>{label}</span>
    </Link>
  );
}

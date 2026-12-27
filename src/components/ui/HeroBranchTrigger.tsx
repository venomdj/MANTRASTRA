import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Building2, ChevronDown, GraduationCap, Shield, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button } from './Primitives';
import { CHAYAN_EASE, CHAYAN_RUBBER } from './Motion';

interface BranchItem {
  id: 'admin' | 'alumni' | 'company' | 'student';
  label: string;
  to?: string;
  icon: typeof Shield;
  soon?: boolean;
  /** Desktop arc positioning inside the 680x124 connector frame */
  leftPct: string;
  topPx: number;
  arrowD: string;
  headPoints: string;
}

// Strict alphabetical order (L → R): Admin, Alumni, Company, Student
// Arc geometry mirrors the curved dashed-arrow reference with zero overlap.
const BRANCHES: BranchItem[] = [
  {
    id: 'admin',
    label: 'Admin',
    to: '/login?role=admin',
    icon: Shield,
    leftPct: '11.76%', // center x=80 / 680
    topPx: 30,
    arrowD: 'M 262 2 Q 222 50 156 50',
    headPoints: '164,44 154,50 163,57',
  },
  {
    id: 'alumni',
    label: 'Alumni',
    icon: Users,
    soon: true,
    leftPct: '36.76%', // center x=250 / 680
    topPx: 68,
    arrowD: 'M 332 4 Q 272 4 250 56',
    headPoints: '244,48 250,58 257,49',
  },
  {
    id: 'company',
    label: 'Company',
    to: '/signup?role=company',
    icon: Building2,
    leftPct: '63.24%', // center x=430 / 680
    topPx: 68,
    arrowD: 'M 348 4 Q 408 4 430 56',
    headPoints: '423,49 430,58 436,48',
  },
  {
    id: 'student',
    label: 'Student',
    to: '/signup?role=student',
    icon: GraduationCap,
    leftPct: '88.24%', // center x=600 / 680
    topPx: 30,
    arrowD: 'M 418 2 Q 458 50 524 50',
    headPoints: '517,57 526,50 516,44',
  },
];

/**
 * Centered hero "Get started" CTA that fans out 4 curved dashed arrows into
 * arc-staggered role pills (Admin · Alumni · Company · Student, L→R alphabetical)
 * on hover/focus with zero layout shift. Falls back to a clean 2×2 grid on mobile.
 */
export function HeroBranchTrigger() {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { pushToast } = useApp();
  const reduce = useReducedMotion();

  const clearTimer = () => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const handleOpen = () => {
    clearTimer();
    setOpen(true);
  };

  const handleCloseDelayed = () => {
    clearTimer();
    closeTimer.current = window.setTimeout(() => setOpen(false), 180);
  };

  useEffect(() => () => clearTimer(), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const handleBranchClick = (branch: BranchItem) => {
    setOpen(false);
    if (branch.to) navigate(branch.to);
    else pushToast('Alumni mentorship portal is on the roadmap — coming soon.', 'info');
  };

  const pillClasses = (soon?: boolean) =>
    `branch-skeuo-pill btn-tactile btn-fluid btn-fluid-secondary inline-flex items-center justify-center gap-1.5 w-[132px] h-[44px] rounded-full text-[13px] sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
      soon
        ? 'text-[var(--text-muted)] hover:text-[var(--text-primary)] opacity-90 hover:opacity-100'
        : 'text-[var(--text-primary)]'
    }`;

  return (
    <div
      ref={wrapperRef}
      onMouseEnter={handleOpen}
      onMouseLeave={handleCloseDelayed}
      onFocus={handleOpen}
      onBlur={(e) => {
        if (!wrapperRef.current?.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
      className="relative inline-flex flex-col items-center"
    >
      <Button
        size="lg"
        variant="primary"
        aria-expanded={open}
        aria-controls="hero-role-branches"
        className="px-11 py-4 text-[17px] min-h-14 shadow-[var(--surface-shadow)] [background-image:linear-gradient(105deg,var(--accent-primary)_0%,color-mix(in_srgb,var(--accent-primary)_72%,var(--accent-soft)_28%)_100%)]"
        onClick={() => navigate('/signup')}
      >
        <span>Get started</span>
        <ChevronDown
          className={`w-4 h-4 opacity-80 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </Button>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="hero-role-branches"
            role="menu"
            aria-label="Choose your role"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.1 : 0.18 }}
            className="absolute top-full left-1/2 -translate-x-1/2 z-20 pt-1"
          >
            {/* Desktop: curved dashed-arrow arc diagram matching reference */}
            <div className="hidden sm:block relative w-[680px] h-[126px] pointer-events-auto">
              <svg
                viewBox="0 0 680 126"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
              >
                {BRANCHES.map((b, idx) => (
                  <g key={b.id}>
                    <motion.path
                      d={b.arrowD}
                      stroke="var(--text-muted)"
                      strokeOpacity={0.72}
                      strokeWidth="1.6"
                      strokeDasharray="4 4"
                      strokeLinecap="round"
                      initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      exit={reduce ? { opacity: 0 } : { pathLength: 0 }}
                      transition={
                        reduce
                          ? { duration: 0.1 }
                          : { duration: 0.34, delay: idx * 0.03, ease: CHAYAN_EASE }
                      }
                    />
                    <motion.polyline
                      points={b.headPoints}
                      stroke="var(--text-muted)"
                      strokeOpacity={0.82}
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                      transition={
                        reduce
                          ? { duration: 0.08 }
                          : { duration: 0.18, delay: 0.2 + idx * 0.03, ease: CHAYAN_EASE }
                      }
                    />
                  </g>
                ))}
              </svg>

              {BRANCHES.map((branch, idx) => {
                const Icon = branch.icon;
                return (
                  <motion.div
                    key={branch.id}
                    style={{ left: branch.leftPct, top: branch.topPx, x: '-50%' }}
                    initial={reduce ? false : { opacity: 0, y: -10, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.94 }}
                    transition={
                      reduce
                        ? { duration: 0.08 }
                        : { delay: 0.08 + idx * 0.035, ...CHAYAN_RUBBER }
                    }
                    className="absolute"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleBranchClick(branch)}
                      title={branch.soon ? 'Planned roadmap feature — coming soon' : `Continue as ${branch.label}`}
                      className={pillClasses(branch.soon)}
                    >
                      <Icon className="w-3.5 h-3.5 opacity-80 shrink-0 relative z-10" aria-hidden="true" />
                      <span className="relative z-10">{branch.label}</span>
                    </button>
                  </motion.div>
                );
              })}
            </div>

            {/* Mobile: clean symmetrical 2×2 frosted pill grid without crowding */}
            <motion.div
              initial={reduce ? false : { opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
              transition={reduce ? { duration: 0.1 } : { duration: 0.22, ease: CHAYAN_EASE }}
              className="sm:hidden mt-3 grid grid-cols-2 gap-2 p-2 w-max max-w-[calc(100vw-2rem)] rounded-[22px] border border-[color-mix(in_srgb,var(--accent-soft)_38%,var(--border-subtle))] bg-[var(--bg-surface)]/92 backdrop-blur-md shadow-[var(--surface-shadow-hover)]"
            >
              {BRANCHES.map((branch) => {
                const Icon = branch.icon;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleBranchClick(branch)}
                    title={branch.soon ? 'Planned roadmap feature — coming soon' : `Continue as ${branch.label}`}
                    className={`${pillClasses(branch.soon)} w-[126px]!`}
                  >
                    <Icon className="w-3.5 h-3.5 opacity-80 shrink-0 relative z-10" aria-hidden="true" />
                    <span className="relative z-10">{branch.label}</span>
                  </button>
                );
              })}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

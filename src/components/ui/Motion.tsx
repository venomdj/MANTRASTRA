import { type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'motion/react';

export const CHAYAN_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const CHAYAN_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const CHAYAN_ROLLER: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const CHAYAN_SPRING = { duration: 0.22, ease: CHAYAN_EASE };
export const CHAYAN_RUBBER = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 20,
  mass: 0.8,
};
export const CHAYAN_RUBBER_SOFT = {
  type: 'spring' as const,
  stiffness: 240,
  damping: 22,
  mass: 0.9,
};

/**
 * Thin scroll-linked reading progress hairline with elastic rubberband settle.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 18,
    mass: 0.55,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2px] bg-[var(--accent-soft)] origin-left z-50 pointer-events-none no-print"
    />
  );
}

/**
 * Masked line/block headline reveal inspired by teamcafeteria.com/2027 (.w > .c).
 * Uses clip-path + vertical translate (GPU composited, accessible).
 */
export function MaskedReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <span className={`block overflow-hidden pb-[0.06em] -mb-[0.06em] ${className}`}>
      <motion.span
        className="block"
        initial={{ y: '104%', opacity: 0.001 }}
        animate={{ y: '0%', opacity: 1 }}
        transition={{ duration: 0.55, delay, ease: CHAYAN_EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Scroll-triggered editorial entrance. Subtle vertical rise + opacity only.
 */
export function Reveal({
  children,
  delay = 0,
  y = 18,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.38, delay, ease: CHAYAN_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered container for grouped editorial or dashboard items.
 */
export function StaggerGroup({
  children,
  className = '',
  stagger = 0.05,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: stagger },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.36, ease: CHAYAN_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Hover-swap ranked data bar inspired by teamcafeteria.com/2027 Chapter 08 (.tch .tr).
 * Shows the crisp bar + primary value at rest; hovering or focusing swaps the
 * readout cleanly to the detailed breakdown without cluttering the row.
 */
export function RankedBarRow({
  label,
  valueLabel,
  detailLabel,
  ratio,
  highlight = false,
  className = '',
}: {
  label: string;
  valueLabel: string;
  detailLabel: string;
  ratio: number;
  highlight?: boolean;
  className?: string;
}) {
  const clamped = Math.max(0.02, Math.min(1, ratio));
  return (
    <div
      tabIndex={0}
      className={`ranked-bar-row group rounded-[10px] px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] ${className}`}
      aria-label={`${label}: ${valueLabel} (${detailLabel})`}
    >
      <div className="flex items-center justify-between gap-4 text-sm">
        <span className={`truncate ${highlight ? 'font-semibold text-[var(--text-primary)]' : 'font-medium text-[var(--text-primary)]'}`}>
          {label}
        </span>
        <span className="inline-grid items-center justify-items-end font-mono text-xs sm:text-[13px] tabular-nums shrink-0 min-w-[116px]">
          <span className="ranked-bar-value font-semibold text-[var(--text-primary)]">
            {valueLabel}
          </span>
          <span className="ranked-bar-detail text-[var(--accent-link)] font-medium">
            {detailLabel}
          </span>
        </span>
      </div>
      <div className="mt-2 h-[3px] w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: clamped }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.58, ease: CHAYAN_EASE }}
          style={{ transformOrigin: 'left center' }}
          className={`h-full w-full rounded-full ${
            highlight ? 'bg-[var(--accent-primary)]' : 'bg-[var(--accent-soft)]'
          }`}
        />
      </div>
    </div>
  );
}

/**
 * Static container wrapper (parallax removed per unslop motion guidelines).
 */
export function ParallaxSurface({
  children,
  className = '',
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

/**
 * Restrained route transition wrapper so page navigation feels cohesive without lag.
 */
export function PageTransition({
  routeKey,
  children,
  className = '',
}: {
  routeKey: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: CHAYAN_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Gentle elastic scroll-linked depth (16px max either way). Static under reduced motion. */
export function HeroDepth({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const rawY = useTransform(scrollY, [0, 640], [14, -18]);
  const y = useSpring(rawY, CHAYAN_RUBBER_SOFT);
  return <motion.div style={{ y: reduce ? 0 : y }}>{children}</motion.div>;
}

/**
 * Velocity-driven rubberband elastic response for scrolling up and down.
 * Applies a subtle spring-damped lag and tilt proportional to scroll velocity,
 * settling cleanly back to rest. Never wrap sticky/fixed ancestors.
 */
export function RubberbandScroll({
  children,
  className = '',
  intensity = 1,
}: {
  children: ReactNode;
  className?: string;
  intensity?: number;
}) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    stiffness: 220,
    damping: 22,
    mass: 0.65,
  });
  const y = useTransform(smoothVelocity, [-2400, 0, 2400], [12 * intensity, 0, -12 * intensity]);
  const skewY = useTransform(smoothVelocity, [-2400, 0, 2400], [0.42 * intensity, 0, -0.42 * intensity]);
  const scaleY = useTransform(
    smoothVelocity,
    [-2400, 0, 2400],
    [1 + 0.008 * intensity, 1, 1 + 0.008 * intensity],
  );

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      style={{ y, skewY, scaleY, transformOrigin: 'center center' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

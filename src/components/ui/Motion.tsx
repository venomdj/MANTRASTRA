import { useEffect, useRef, type ReactNode } from 'react';
import { animate, motion, useInView, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'motion/react';

export const CHAYAN_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const CHAYAN_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const CHAYAN_ROLLER: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const CHAYAN_SPRING = { duration: 0.28, ease: CHAYAN_EASE };
/** Silky fluid spring for toggles, pills, and floating chrome */
export const CHAYAN_RUBBER = {
  type: 'spring' as const,
  stiffness: 230,
  damping: 26,
  mass: 0.9,
};
/** Ultra-smooth critically damped glide for navbar pill */
export const CHAYAN_NAV_SPRING = {
  type: 'spring' as const,
  stiffness: 195,
  damping: 29,
  mass: 0.95,
};
export const CHAYAN_RUBBER_SOFT = {
  type: 'spring' as const,
  stiffness: 150,
  damping: 26,
  mass: 1,
};

/**
 * Thin scroll-linked reading progress hairline with smooth fluid settle.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 24,
    mass: 0.6,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-[var(--accent-soft)] origin-left z-50 pointer-events-none no-print"
    />
  );
}

/**
 * Masked line/block headline reveal.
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
    <span className={`block overflow-hidden pb-[0.08em] -mb-[0.08em] ${className}`}>
      <motion.span
        className="block"
        initial={{ y: '108%', opacity: 0.001 }}
        animate={{ y: '0%', opacity: 1 }}
        transition={{ duration: 0.82, delay, ease: CHAYAN_EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Smooth scroll-triggered editorial entrance.
 */
export function Reveal({
  children,
  delay = 0,
  y = 22,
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
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.66, delay, ease: CHAYAN_EASE }}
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
  stagger = 0.065,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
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
        hidden: { opacity: 0, y: 18 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.56, ease: CHAYAN_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Hover-swap ranked data bar.
 */
export function RankedBarRow({
  label,
  valueLabel,
  detailLabel,
  ratio,
  highlight = false,
  className = '',
  replayKey,
  viewMargin,
}: {
  replayKey?: number;
  viewMargin?: '0px 0px -12% 0px';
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
      <div className="flex items-center justify-between gap-4 text-[15px] sm:text-base">
        <span className={`truncate ${highlight ? 'font-semibold text-[var(--text-primary)]' : 'font-medium text-[var(--text-primary)]'}`}>
          {label}
        </span>
        <span className="inline-grid items-center justify-items-end font-mono text-[13px] sm:text-[14px] tabular-nums shrink-0 min-w-[122px]">
          <span className="ranked-bar-value font-semibold text-[var(--text-primary)]">
            <NumberOdometer value={valueLabel} replayKey={replayKey} viewMargin={viewMargin} />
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
          transition={{ duration: 0.72, ease: CHAYAN_EASE }}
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
 * Static container wrapper.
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
 * Smooth route transition wrapper.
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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: CHAYAN_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Smooth elastic scroll-linked depth. Static under reduced motion. */
export function HeroDepth({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const rawY = useTransform(scrollY, [0, 680], [0, -28]);
  const y = useSpring(rawY, CHAYAN_RUBBER_SOFT);
  return <motion.div style={{ y: reduce ? 0 : y }}>{children}</motion.div>;
}

/**
 * Organic scroll-reactive wave/arc divider replacing plain border walls between sections.
 * Gently flexes vertically as it scrolls across the viewport.
 */
export function FluidWaveDivider({
  from,
  to,
  flip = false,
}: {
  from: string;
  to: string;
  flip?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.9,
  });
  const scaleY = useTransform(smoothProgress, [0, 0.5, 1], [1.28, 0.72, 1.18]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{ backgroundColor: from }}
      className="relative w-full h-14 sm:h-20 lg:h-24 overflow-hidden -my-px select-none pointer-events-none"
    >
      <motion.div
        style={{
          scaleY: reduce ? 1 : scaleY,
          transformOrigin: 'bottom center',
        }}
        className="w-full h-full will-change-transform"
      >
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className={`block w-full h-full ${flip ? '-scale-x-100' : ''}`}
        >
          <path
            d="M0,74 C240,12 480,118 760,64 C1020,16 1240,98 1440,54 L1440,120 L0,120 Z"
            style={{ fill: to }}
          />
          <path
            d="M0,84 C260,32 520,112 780,68 C1040,26 1250,94 1440,62"
            fill="none"
            style={{ stroke: 'var(--accent-soft)', opacity: 0.22 }}
            strokeWidth="1.5"
          />
        </svg>
      </motion.div>
    </div>
  );
}

/**
 * Combined smooth scroll-curtain entrance + silky velocity rubberband lag.
 * Gives every section an organic flow as you scroll down or back up.
 * Never wrap sticky/fixed ancestors.
 */
export function SectionFlow({
  children,
  className = '',
  intensity = 1,
}: {
  children: ReactNode;
  className?: string;
  intensity?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'start 58%'],
  });
  const smoothEnter = useSpring(scrollYProgress, {
    stiffness: 115,
    damping: 26,
    mass: 0.9,
  });
  const enterY = useTransform(smoothEnter, [0, 1], [38 * intensity, 0]);
  const enterOpacity = useTransform(smoothEnter, [0, 0.7, 1], [0.28, 0.88, 1]);

  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    stiffness: 120,
    damping: 28,
    mass: 0.95,
  });
  const lagY = useTransform(smoothVelocity, [-2600, 0, 2600], [9 * intensity, 0, -9 * intensity]);
  const combinedY = useTransform(() => enterY.get() + lagY.get());

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      style={{
        y: combinedY,
        opacity: enterOpacity,
        transformOrigin: 'center center',
      }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Velocity-driven rubberband elastic response for scrolling up and down.
 * Never wrap sticky/fixed ancestors.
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
    stiffness: 125,
    damping: 26,
    mass: 0.9,
  });
  const y = useTransform(smoothVelocity, [-2600, 0, 2600], [9 * intensity, 0, -9 * intensity]);

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      style={{ y, transformOrigin: 'center center' }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

const ODOMETER_DIGITS = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
];

function OdometerDigit({
  digit,
  delay,
  duration,
  inView,
  replayKey,
}: {
  digit: number;
  delay: number;
  duration: number;
  inView: boolean;
  replayKey: number;
}) {
  const column = useRef<HTMLSpanElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const lastReplay = useRef(replayKey);

  useEffect(() => {
    if (!inView || !column.current) return;
    const replayed = lastReplay.current !== replayKey;
    lastReplay.current = replayKey;
    const targetEm = -(10 + digit) * 1.1;
    const to = `${targetEm}em`;
    const ghostTo = `${(targetEm + 0.16).toFixed(2)}em`;
    const roll = animate(
      column.current,
      {
        y: replayed ? ['0em', to] : to,
        scaleY: [1, 1.08, 1],
      },
      {
        y: { duration, delay, ease: CHAYAN_EXPO },
        scaleY: { duration: duration * 0.72, delay, times: [0, 0.38, 1], ease: 'easeOut' },
      },
    );
    const trail = ghost.current
      ? animate(
          ghost.current,
          {
            y: replayed ? ['0.16em', ghostTo] : ghostTo,
            opacity: [0, 0.28, 0],
          },
          {
            y: { duration, delay, ease: CHAYAN_EXPO },
            opacity: { duration: duration * 0.72, delay, times: [0, 0.35, 1], ease: 'easeOut' },
          },
        )
      : null;
    return () => {
      roll.stop();
      trail?.stop();
    };
  }, [inView, digit, replayKey, delay, duration]);

  return (
    <span aria-hidden="true" className="relative inline-block h-[1.1em] leading-[1.1em] overflow-clip tabular-nums">
      <span
        ref={ghost}
        className="pointer-events-none absolute inset-x-0 top-0 flex flex-col opacity-0 will-change-transform"
      >
        {ODOMETER_DIGITS.map((d, idx) => (
          <span key={idx} className="block h-[1.1em] leading-[1.1em] text-center">
            {d}
          </span>
        ))}
      </span>
      <span ref={column} className="relative flex flex-col will-change-transform">
        {ODOMETER_DIGITS.map((d, idx) => (
          <span key={idx} className="block h-[1.1em] leading-[1.1em] text-center">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Transition #2 — Per-digit vertical rolling number odometer with vertical motion blur.
 * Rolls each digit column with staggered timing when scrolled into view or replayed.
 * Renders static text under prefers-reduced-motion and preserves accessible screen-reader text.
 */
export function NumberOdometer({
  value,
  className = '',
  duration = 1.25,
  stagger = 0.13,
  delay = 0.18,
  replayKey = 0,
  viewMargin = '0px',
}: {
  viewMargin?: `${number}px` | `${number}px ${number}px ${number}% ${number}px`;
  value: string | number;
  className?: string;
  duration?: number;
  stagger?: number;
  delay?: number;
  replayKey?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35, margin: viewMargin });
  const reduce = useReducedMotion();
  const text = String(value);

  if (reduce) {
    return <span className={`tabular-nums ${className}`}>{text}</span>;
  }

  let digitIdx = 0;
  return (
    <span
      ref={ref}
      className={`inline-flex items-baseline tabular-nums ${className}`}
    >
      <span className="sr-only">{text}</span>
      {Array.from(text).map((ch, i) => {
        if (ch >= '0' && ch <= '9') {
          const dIdx = digitIdx++;
          return (
            <OdometerDigit
              key={`d-${text.length - i}`}
              digit={Number(ch)}
              delay={delay + dIdx * stagger}
              duration={duration + dIdx * 0.08}
              inView={inView}
              replayKey={replayKey}
            />
          );
        }
        return (
          <span key={`c-${text.length - i}`} aria-hidden="true" className="inline-block h-[1.1em] leading-[1.1em]">
            {ch}
          </span>
        );
      })}
    </span>
  );
}

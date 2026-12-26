import { useEffect, useRef, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { Button } from './Primitives';

const REACH = 115;

export function VenomButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  const reduce = useReducedMotion();
  const btn = useRef<HTMLButtonElement>(null);
  const shape = useRef<SVGPathElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = btn.current;
    if (!el) return;
    let raf = 0;
    let pointer: { x: number; y: number; touch: boolean } | null = null;
    const tip = { x: 0, y: 0, vx: 0, vy: 0, ready: false };

    const circle = (x: number, y: number, r: number) =>
      `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;

    const draw = () => {
      raf = 0;
      const w = el.offsetWidth, h = el.offsetHeight, R = h / 2;
      const box = el.getBoundingClientRect();
      const px = pointer ? pointer.x - box.left : w / 2;
      const py = pointer ? pointer.y - box.top : h / 2;
      const ax = Math.max(R, Math.min(w - R, px)), ay = R;
      const dist = Math.hypot(px - ax, py - ay) || 1;
      const out = dist - R;
      let tx = ax, ty = ay;
      if (pointer?.touch) {
        const reachOut = R + 14;
        tx = ax + ((px - ax) / dist) * reachOut;
        ty = ay + ((py - ay) / dist) * reachOut;
      } else if (pointer && out < REACH) {
        tx = px;
        ty = py;
      }
      if (!tip.ready) Object.assign(tip, { x: ax, y: ay, ready: true });
      tip.vx = (tip.vx + (tx - tip.x) * 0.16) * 0.72;
      tip.vy = (tip.vy + (ty - tip.y) * 0.16) * 0.72;
      tip.x += tip.vx;
      tip.y += tip.vy;

      let d = `M${R} 0H${w - R}A${R} ${R} 0 0 1 ${w - R} ${h}H${R}A${R} ${R} 0 0 1 ${R} 0Z`;
      const bx = Math.max(R, Math.min(w - R, tip.x));
      const dx = tip.x - bx, dy = tip.y - ay, len = Math.hypot(dx, dy);
      if (len > R * 0.4) {
        const nx = dy / len, ny = -dx / len; // keeps the neck wound like the pill, so overlaps stay filled
        const stretch = Math.min(1, Math.max(0, len - R) / REACH);
        const r1 = R * 0.9, r2 = 12 - 3 * stretch, neck = r2 * (1 - 1.3 * stretch);
        const mx = bx + dx * 0.58, my = ay + dy * 0.58;
        d += `M${bx + nx * r1} ${ay + ny * r1}Q${mx + nx * neck} ${my + ny * neck} ${tip.x + nx * r2} ${tip.y + ny * r2}L${tip.x - nx * r2} ${tip.y - ny * r2}Q${mx - nx * neck} ${my - ny * neck} ${bx - nx * r1} ${ay - ny * r1}Z`;
        d += circle(tip.x, tip.y, r2);
        if (stretch > 0.72) d += circle(tip.x + (dx / len) * (r2 + 8), tip.y + (dy / len) * (r2 + 8), 3.5);
      }
      shape.current?.setAttribute('d', d);
      if (label.current) {
        label.current.style.transform = `translate(${(tip.x - ax) * 0.07}px, ${(tip.y - ay) * 0.09}px)`;
      }
      const moving = Math.abs(tip.vx) + Math.abs(tip.vy) + Math.abs(tx - tip.x) + Math.abs(ty - tip.y) > 0.15;
      el.dataset.running = String(moving);
      if (moving) wake();
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointer = { x: e.clientX, y: e.clientY, touch: false };
      wake();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      pointer = { x: e.clientX, y: e.clientY, touch: true };
      wake();
    };
    const release = (e: Event) => {
      if (e.type !== 'scroll' && (e as PointerEvent).pointerType === 'mouse' && e.type === 'pointerup') return;
      pointer = null;
      wake();
    };

    draw();
    const ro = new ResizeObserver(wake);
    ro.observe(el);
    window.addEventListener('pointermove', move, { passive: true });
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('scroll', release, { passive: true });
    document.documentElement.addEventListener('pointerleave', release);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', move);
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('scroll', release);
      document.documentElement.removeEventListener('pointerleave', release);
    };
  }, [reduce]);

  if (reduce) {
    return (
      <Button size="lg" variant="primary" className="px-11 py-4 text-[17px] min-h-14 shadow-[var(--surface-shadow)]" onClick={onClick}>
        {children}
      </Button>
    );
  }

  return (
    <button
      ref={btn}
      type="button"
      onClick={onClick}
      className="group relative isolate inline-flex items-center justify-center min-h-14 px-11 py-4 rounded-full text-[17px] font-semibold text-[var(--accent-primary-ink)] cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)]"
    >
      <svg
        aria-hidden="true"
        className="absolute pointer-events-none -z-10 overflow-visible"
        style={{ left: 0, top: 0, width: 1, height: 1 }}
      >
        <path ref={shape} className="fill-[var(--accent-primary)] group-hover:fill-[var(--accent-primary-hover)]" />
      </svg>
      <span ref={label} className="relative whitespace-nowrap">{children}</span>
    </button>
  );
}

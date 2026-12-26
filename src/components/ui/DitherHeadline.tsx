import { useEffect, useRef, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

const PAD = 90;
const RADIUS = 72;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const GRADIENT = { light: ['#0B2A3D', '#1E7EA0', '#2CA5C4'], dark: ['#F2ECE1', '#7BE0B2', '#3DAA7A'] };

interface Dot { hx: number; hy: number; x: number; y: number; vx: number; vy: number; s: number; side: number; c: string }

/** Draws the wrapped <h1> as halftone dots. The real h1 stays in the DOM for layout, selection and screen readers. */
export function DitherHeadline({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = host.current, cv = canvas.current;
    const h1 = wrap?.querySelector('h1');
    const ctx = cv?.getContext('2d');
    if (reduce || !wrap || !cv || !h1 || !ctx) return;

    let dots: Dot[] = [];
    let raf = 0, last = 0, start = 0, hitUntil = 0, dead = false, ready = false;
    let px = 0, py = 0;

    const build = () => {
      const box = h1.getBoundingClientRect();
      const W = Math.ceil(box.width), H = Math.ceil(box.height);
      if (!W || !H) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = (W + PAD * 2) * dpr;
      cv.height = (H + PAD * 2) * dpr;
      cv.style.width = `${W + PAD * 2}px`;
      cv.style.height = `${H + PAD * 2}px`;

      const off = document.createElement('canvas');
      off.width = W;
      off.height = H;
      const o = off.getContext('2d', { willReadFrequently: true });
      if (!o) return;
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      const solid = dark ? '#F2ECE1' : '#0B2A3D';
      const lineTops: number[] = [];
      h1.querySelectorAll<HTMLElement>(':scope > span').forEach((line, lineNo) => {
        const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const parent = node.parentElement!;
          const cs = getComputedStyle(parent);
          o.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          let fill: string | CanvasGradient = solid;
          if (parent.classList.contains('hero-accent-gradient')) {
            const r = parent.getBoundingClientRect();
            const g = o.createLinearGradient(r.left - box.left, 0, r.right - box.left, 0);
            GRADIENT[dark ? 'dark' : 'light'].forEach((c, i) => g.addColorStop(i / 2, c));
            fill = g;
          }
          o.fillStyle = fill;
          const text = node.textContent ?? '';
          for (let i = 0; i < text.length; i++) {
            if (!text[i].trim()) continue;
            const range = document.createRange();
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const r = range.getBoundingClientRect();
            const m = o.measureText(text[i]);
            const asc = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
            const desc = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
            o.fillText(text[i], r.left - box.left, r.top - box.top + (r.height - asc - desc) / 2 + asc);
            if (lineNo === 1) lineTops.push(r.top - box.top);
          }
        }
      });
      const splitY = lineTops.length ? Math.min(...lineTops) + 4 : H / 2;

      const data = o.getImageData(0, 0, W, H).data;
      let ink = 0;
      for (let i = 3; i < data.length; i += 4) ink += data[i] / 255;
      const step = Math.max(1.9, Math.min(4.2, Math.sqrt(ink / 5600)));
      dots = [];
      for (let gy = 0, row = 0; gy < H; gy += step, row++) {
        for (let gx = 0, col = 0; gx < W; gx += step, col++) {
          let cover = 0, best = 0, at = 0;
          for (const [sx, sy] of [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]]) {
            const i = (Math.min(H - 1, Math.floor(gy + sy * step)) * W + Math.min(W - 1, Math.floor(gx + sx * step))) * 4;
            cover += data[i + 3] / 1275;
            if (data[i + 3] > best) { best = data[i + 3]; at = i; }
          }
          if (cover < 0.3) continue;
          const grain = 0.9 + (BAYER[(row % 4) * 4 + (col % 4)] / 15) * 0.22;
          const hx = gx + step / 2 + PAD, hy = gy + step / 2 + PAD;
          dots.push({
            hx, hy, x: 0, y: 0, vx: 0, vy: 0,
            s: step * Math.sqrt(cover) * grain,
            side: gy < splitY ? -1 : 1,
            c: `rgb(${data[at] & 252},${data[at + 1] & 252},${data[at + 2] & 252})`,
          });
        }
      }
      dots.sort((a, b) => (a.c < b.c ? -1 : a.c > b.c ? 1 : 0));
      cv.dataset.dots = String(dots.length);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      h1.dataset.dithered = 'true';
      h1.style.opacity = '';
    };

    const frame = (now: number) => {
      raf = 0;
      const steps = Math.max(1, Math.min(3, Math.round((now - (last || now)) / 16.7)));
      last = now;
      const t = Math.min(1, (now - start) / 1050);
      const slide = Math.pow(1 - t, 4) * window.innerWidth * 0.38;
      const hit = now < hitUntil;
      let moving = t < 1 || hit;
      ctx.clearRect(0, 0, cv.width, cv.height);
      let color = '';
      for (const d of dots) {
        for (let n = 0; n < steps; n++) {
          if (hit) {
            const dx = d.hx + d.x - px, dy = d.hy + d.y - py;
            const dist = Math.hypot(dx, dy);
            if (dist < RADIUS && dist > 0.01) {
              const f = (1 - dist / RADIUS) * 4.2;
              d.vx += (dx / dist) * f + (Math.random() - 0.5) * f;
              d.vy += (dy / dist) * f + (Math.random() - 0.5) * f;
            }
          }
          d.vx = (d.vx - d.x * 0.075) * 0.76;
          d.vy = (d.vy - d.y * 0.075) * 0.76;
          d.x += d.vx;
          d.y += d.vy;
        }
        const away = Math.abs(d.x) + Math.abs(d.y);
        if (away + Math.abs(d.vx) + Math.abs(d.vy) > 0.08) moving = true;
        else d.x = d.y = d.vx = d.vy = 0;
        if (d.c !== color) ctx.fillStyle = color = d.c;
        const size = d.s * (1 - Math.min(0.4, away / 140));
        ctx.globalAlpha = t * (1 - Math.min(0.35, away / 180));
        ctx.fillRect(d.hx + d.x + d.side * slide - size / 2, d.hy + d.y - size / 2, size, size);
      }
      cv.dataset.running = String(moving);
      if (moving) wake();
      else last = 0;
    };
    const wake = () => {
      if (!raf && !dead) raf = requestAnimationFrame(frame);
    };
    const poke = (x: number, y: number) => {
      const r = cv.getBoundingClientRect();
      px = x - r.left;
      py = y - r.top;
      if (px < 0 || py < 0 || px > r.width || py > r.height) return;
      hitUntil = performance.now() + 90;
      wake();
    };
    const onPointer = (e: PointerEvent) => poke(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => {
      if (e.touches[0]) poke(e.touches[0].clientX, e.touches[0].clientY);
    };
    const rebuild = () => {
      if (!ready) return;
      build();
      wake();
    };

    h1.style.opacity = '0';
    const themes = new MutationObserver(rebuild);
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const ro = new ResizeObserver(rebuild);
    ro.observe(h1);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    document.fonts.addEventListener('loadingdone', rebuild);
    document.fonts.ready.then(() => {
      if (dead) return;
      ready = true;
      start = performance.now();
      rebuild();
      h1.style.opacity = '';
    });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      themes.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('touchmove', onTouch);
      document.fonts.removeEventListener('loadingdone', rebuild);
      delete h1.dataset.dithered;
      h1.style.opacity = '';
    };
  }, [reduce]);

  return (
    <div ref={host} className="relative w-full">
      {children}
      {reduce ? null : <canvas ref={canvas} aria-hidden="true" className="absolute pointer-events-none max-w-none" style={{ left: -PAD, top: -PAD }} />}
    </div>
  );
}

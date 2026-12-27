import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const RADIUS = 104;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

interface DitherBackdropProps {
  src: string;
  objectPositionY?: number; // 0 = top, 0.5 = center, 1 = bottom
  className?: string;
}

/**
 * Full-section ordered Bayer-halftone canvas backdrop for the hero image.
 * Pre-renders the static halftone once to an offscreen canvas (`baseCanvas`)
 * and only simulates/redraws cells inside the pointer scatter radius so it
 * stays locked at 60fps with 0% idle CPU.
 */
export function DitherBackdrop({
  src,
  objectPositionY = 0.58,
  className = '',
}: DitherBackdropProps) {
  const reduce = useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const cv = canvasRef.current;
    const ctx = cv?.getContext('2d');
    if (reduce || !host || !cv || !ctx) return;

    const base = document.createElement('canvas');
    const bctx = base.getContext('2d');
    if (!bctx) return;

    const img = new Image();
    img.decoding = 'async';

    let dead = false;
    let raf = 0;
    let last = 0;
    let hitUntil = 0;
    let px = -9999;
    let py = -9999;

    let W = 0;
    let H = 0;
    let step = 6;
    let cols = 0;
    let rows = 0;
    let dpr = 1;

    // Flat typed arrays for zero-GC 60fps particle updates
    let dx = new Float32Array(0);
    let dy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let baseSize = new Float32Array(0);
    let colors: string[] = [];
    let activeFlag = new Uint8Array(0);
    let activeList: number[] = [];

    const build = () => {
      if (!img.naturalWidth || !img.naturalHeight) return;
      const rect = host.getBoundingClientRect();
      W = Math.ceil(rect.width);
      H = Math.ceil(rect.height);
      if (!W || !H) return;

      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      step = Math.max(5, Math.min(7, Math.round(W / 215)));
      cols = Math.ceil(W / step);
      rows = Math.ceil(H / step);
      const count = cols * rows;

      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cv.style.width = `${W}px`;
      cv.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      base.width = Math.round(W * dpr);
      base.height = Math.round(H * dpr);
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, W, H);

      // Draw the smooth, full-resolution photo to `base` (zero resting dot grid)
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = W / H;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (imgAspect > boxAspect) {
        sw = img.naturalHeight * boxAspect;
        sx = (img.naturalWidth - sw) * 0.5;
      } else {
        sh = img.naturalWidth / boxAspect;
        sy = (img.naturalHeight - sh) * objectPositionY;
      }
      bctx.imageSmoothingEnabled = true;
      bctx.imageSmoothingQuality = 'high';
      bctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);

      // Sample source colors offscreen so only scattered fragments use real photo pixels
      const sample = document.createElement('canvas');
      sample.width = cols;
      sample.height = rows;
      const sctx = sample.getContext('2d', { willReadFrequently: true });
      if (!sctx) return;
      sctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
      const pixels = sctx.getImageData(0, 0, cols, rows).data;

      dx = new Float32Array(count);
      dy = new Float32Array(count);
      vx = new Float32Array(count);
      vy = new Float32Array(count);
      baseSize = new Float32Array(count);
      activeFlag = new Uint8Array(count);
      activeList = [];
      colors = new Array(count);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const p = idx * 4;
          const red = pixels[p];
          const grn = pixels[p + 1];
          const blu = pixels[p + 2];
          const bayer = BAYER[(r % 4) * 4 + (c % 4)] / 15;
          baseSize[idx] = step * (0.76 + bayer * 0.24);
          colors[idx] = `rgb(${red},${grn},${blu})`;
        }
      }

      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(base, 0, 0, W, H);
      cv.dataset.ditherBg = 'true';
      cv.dataset.cols = String(cols);
      cv.dataset.rows = String(rows);
      cv.dataset.cells = String(count);
      cv.dataset.active = '0';
      cv.dataset.running = 'false';
      setReady(true);
    };

    const wake = () => {
      if (!raf && !dead && cols > 0) raf = requestAnimationFrame(frame);
    };

    const frame = (now: number) => {
      raf = 0;
      const steps = Math.max(1, Math.min(3, Math.round((now - (last || now)) / 16.7)));
      last = now;
      const hit = now < hitUntil;

      if (hit) {
        const c0 = Math.max(0, Math.floor((px - RADIUS) / step));
        const c1 = Math.min(cols - 1, Math.ceil((px + RADIUS) / step));
        const r0 = Math.max(0, Math.floor((py - RADIUS) / step));
        const r1 = Math.min(rows - 1, Math.ceil((py + RADIUS) / step));
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const idx = r * cols + c;
            const hx = c * step + step * 0.5;
            const hy = r * step + step * 0.5;
            const rx = hx + dx[idx] - px;
            const ry = hy + dy[idx] - py;
            const dist = Math.hypot(rx, ry);
            if (dist < RADIUS && dist > 0.01) {
              const f = (1 - dist / RADIUS) * 3.8;
              vx[idx] += (rx / dist) * f + (Math.random() - 0.5) * f * 0.9;
              vy[idx] += (ry / dist) * f + (Math.random() - 0.5) * f * 0.9;
              if (!activeFlag[idx]) {
                activeFlag[idx] = 1;
                activeList.push(idx);
              }
            }
          }
        }
      }

      // 1 GPU blit restores all untouched halftone cells instantaneously
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(base, 0, 0, W, H);

      // Erase home slots of currently displaced cells
      for (let i = 0; i < activeList.length; i++) {
        const idx = activeList[i];
        const c = idx % cols;
        const r = (idx - c) / cols;
        const hx = c * step + step * 0.5;
        const hy = r * step + step * 0.5;
        ctx.clearRect(hx - step * 0.54, hy - step * 0.54, step * 1.08, step * 1.08);
      }

      // Update & paint displaced cells
      let write = 0;
      for (let i = 0; i < activeList.length; i++) {
        const idx = activeList[i];
        for (let n = 0; n < steps; n++) {
          vx[idx] = (vx[idx] - dx[idx] * 0.075) * 0.77;
          vy[idx] = (vy[idx] - dy[idx] * 0.075) * 0.77;
          dx[idx] += vx[idx];
          dy[idx] += vy[idx];
        }
        const away = Math.abs(dx[idx]) + Math.abs(dy[idx]);
        if (away + Math.abs(vx[idx]) + Math.abs(vy[idx]) < 0.08 && !hit) {
          dx[idx] = dy[idx] = vx[idx] = vy[idx] = 0;
          activeFlag[idx] = 0;
          continue;
        }
        activeList[write++] = idx;

        const c = idx % cols;
        const r = (idx - c) / cols;
        const hx = c * step + step * 0.5;
        const hy = r * step + step * 0.5;
        const s = baseSize[idx] * (1 - Math.min(0.45, away / 150));
        ctx.globalAlpha = 1 - Math.min(0.42, away / 160);
        ctx.fillStyle = colors[idx];
        ctx.fillRect(hx + dx[idx] - s * 0.5, hy + dy[idx] - s * 0.5, s, s);
      }
      activeList.length = write;
      ctx.globalAlpha = 1;

      const moving = activeList.length > 0 || hit;
      cv.dataset.active = String(activeList.length);
      cv.dataset.running = String(moving);
      if (moving) wake();
      else last = 0;
    };

    const poke = (x: number, y: number) => {
      const r = host.getBoundingClientRect();
      const lx = x - r.left;
      const ly = y - r.top;
      if (lx < 0 || ly < 0 || lx > r.width || ly > r.height) return;
      px = lx;
      py = ly;
      hitUntil = performance.now() + 90;
      wake();
    };

    const onPointer = (e: PointerEvent) => poke(e.clientX, e.clientY);
    const onTouch = (e: TouchEvent) => {
      if (e.touches[0]) poke(e.touches[0].clientX, e.touches[0].clientY);
    };

    const ro = new ResizeObserver(build);
    img.onload = () => {
      if (dead) return;
      build();
      ro.observe(host);
    };
    img.src = src;

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('touchmove', onTouch);
    };
  }, [src, objectPositionY, reduce]);

  return (
    <div ref={hostRef} className="pointer-events-none select-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <img
        src={src}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className={`w-full h-full object-cover object-[center_58%] transition-opacity duration-300 ${className} ${
          ready && !reduce ? 'opacity-0!' : ''
        }`}
      />
      {reduce ? null : (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`absolute inset-0 w-full h-full ${className}`}
        />
      )}
    </div>
  );
}

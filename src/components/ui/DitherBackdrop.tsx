import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const MAX_RIPPLES = 8;
const RIPPLE_LIFE = 2.1; // seconds for calm concentric rings to expand and settle

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
uniform sampler2D uTex;
uniform float uImgAspect;
uniform float uBoxAspect;
uniform float uObjPosY;
uniform vec4 uRipples[${MAX_RIPPLES}]; // xy = uv, z = age (sec), w = strength
varying vec2 vUv;

void main() {
  vec2 offset = vec2(0.0);
  float light = 0.0;

  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec4 rp = uRipples[i];
    if (rp.w <= 0.001 || rp.z >= ${RIPPLE_LIFE.toFixed(2)}) continue;

    vec2 diff = (vUv - rp.xy) * vec2(uBoxAspect, 1.0);
    float d = length(diff);
    float age = rp.z;
    float progress = age / ${RIPPLE_LIFE.toFixed(2)};
    float fade = (1.0 - progress) * (1.0 - progress);

    // Calm water-drop concentric rings (zero pinch/vortex distortion)
    float radius = 0.015 + age * 0.24;
    float band = abs(d - radius);
    float env = exp(-band * band * 150.0) * fade;
    // Two soft concentric wave crests moving outward together
    float wave = sin((d - radius) * 58.0);
    float mag = wave * env * 0.0052 * rp.w;

    vec2 dir = d > 0.001 ? diff / d : vec2(0.0);
    offset += dir * mag;
    // Subtle sunlit crest highlight + faint trough shade so rings read clearly like water
    light += wave * env * 0.105 * rp.w;
  }

  // Clamp combined offset so overlapping drops never fold or swirl the photo
  float oLen = length(offset);
  if (oLen > 0.0085) {
    offset = (offset / oLen) * 0.0085;
  }

  vec2 uv = vUv;
  if (uImgAspect > uBoxAspect) {
    float s = uBoxAspect / uImgAspect;
    uv.x = (uv.x - 0.5) * s + 0.5;
  } else {
    float s = uImgAspect / uBoxAspect;
    uv.y = (uv.y - uObjPosY) * s + uObjPosY;
  }

  vec2 warped = clamp(uv - vec2(offset.x / uBoxAspect, offset.y), 0.001, 0.999);
  vec4 col = texture2D(uTex, warped);
  col.rgb = clamp(col.rgb + light, 0.0, 1.0);
  gl_FragColor = col;
}
`;

interface DitherBackdropProps {
  src: string;
  objectPositionY?: number;
  className?: string;
}

/**
 * Smooth, dot-free WebGL fluid-ripple warp over the hero background photograph.
 * Samples the continuous full-res image on one GPU quad (zero square grid,
 * zero clearRect holes) and sleeps at 0% idle CPU once ripples settle.
 * Falls back cleanly to the plain <img> if WebGL is unavailable or reduced motion is on.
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
    if (reduce || !host || !cv) return;

    const gl = cv.getContext('webgl', {
      alpha: false,
      antialias: true,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTex = gl.getUniformLocation(prog, 'uTex');
    const uImgAspect = gl.getUniformLocation(prog, 'uImgAspect');
    const uBoxAspect = gl.getUniformLocation(prog, 'uBoxAspect');
    const uObjPosY = gl.getUniformLocation(prog, 'uObjPosY');
    const uRipples = gl.getUniformLocation(prog, 'uRipples');

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    gl.uniform1i(uTex, 0);
    gl.uniform1f(uObjPosY, objectPositionY);

    let dead = false;
    let loaded = false;
    let raf = 0;
    let boxW = 1;
    let boxH = 1;
    let lastSpawnX = -1;
    let lastSpawnY = -1;
    let lastSpawnTime = 0;
    let cursorIdx = 0;

    // Store [uvX, uvY, bornMs, strength]
    const ripples = Array.from({ length: MAX_RIPPLES }, () => [0, 0, -99999, 0]);
    const packed = new Float32Array(MAX_RIPPLES * 4);

    const renderFrame = (now: number) => {
      raf = 0;
      if (!loaded || dead) return;

      let active = 0;
      for (let i = 0; i < MAX_RIPPLES; i++) {
        const age = (now - ripples[i][2]) / 1000;
        const strength = ripples[i][3];
        if (strength > 0.001 && age >= 0 && age < RIPPLE_LIFE) {
          packed[i * 4] = ripples[i][0];
          packed[i * 4 + 1] = ripples[i][1];
          packed[i * 4 + 2] = age;
          packed[i * 4 + 3] = strength;
          active++;
        } else {
          packed[i * 4] = 0;
          packed[i * 4 + 1] = 0;
          packed[i * 4 + 2] = 99;
          packed[i * 4 + 3] = 0;
        }
      }

      gl.uniform4fv(uRipples, packed);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      cv.dataset.active = String(active);
      cv.dataset.running = String(active > 0);
      if (active > 0) wake();
    };

    const wake = () => {
      if (!raf && !dead && loaded) raf = requestAnimationFrame(renderFrame);
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      boxW = Math.max(1, Math.ceil(rect.width));
      boxH = Math.max(1, Math.ceil(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(boxW * dpr);
      cv.height = Math.round(boxH * dpr);
      cv.style.width = `${boxW}px`;
      cv.style.height = `${boxH}px`;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform1f(uBoxAspect, boxW / boxH);
      if (loaded) renderFrame(performance.now());
    };

    const spawn = (clientX: number, clientY: number, strength = 1) => {
      if (!loaded) return;
      const rect = host.getBoundingClientRect();
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      if (lx < 0 || ly < 0 || lx > rect.width || ly > rect.height) return;

      const u = lx / rect.width;
      const v = ly / rect.height;
      const now = performance.now();
      const dist = Math.hypot(u - lastSpawnX, v - lastSpawnY);
      if (strength <= 1 && dist < 0.015 && now - lastSpawnTime < 36) return;

      ripples[cursorIdx] = [u, v, now, strength];
      cursorIdx = (cursorIdx + 1) % MAX_RIPPLES;
      lastSpawnX = u;
      lastSpawnY = v;
      lastSpawnTime = now;
      wake();
    };

    const onPointerMove = (e: PointerEvent) => spawn(e.clientX, e.clientY, 1);
    const onPointerDown = (e: PointerEvent) => spawn(e.clientX, e.clientY, 1.35);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) spawn(e.touches[0].clientX, e.touches[0].clientY, 1.1);
    };

    const img = new Image();
    img.decoding = 'async';
    const ro = new ResizeObserver(resize);

    img.onload = () => {
      if (dead) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.uniform1f(uImgAspect, img.naturalWidth / img.naturalHeight);
      loaded = true;
      resize();
      ro.observe(host);
      cv.dataset.fluidBg = 'webgl';
      setReady(true);
    };
    img.src = src;

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('touchmove', onTouchMove);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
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

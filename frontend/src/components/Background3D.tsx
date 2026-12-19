import React, { useEffect, useRef } from 'react';
import { COLOR_VARIANTS, type ColorVariant, type ThemeMode } from '../theme';

interface Background3DProps {
  theme: ThemeMode;
  variant: ColorVariant;
}

interface CloudParticle {
  angle: number;
  radius: number;
  yOffset: number;
  z: number;
  speed: number;
  size: number;
  alpha: number;
  colorIdx: 0 | 1 | 2;
  phase: number;
}

interface WirePoly {
  nx: number;
  ny: number;
  z: number;
  rx: number;
  ry: number;
  vrx: number;
  vry: number;
  size: number;
  colorIdx: 0 | 1 | 2;
}

const OCTA_VERTS: [number, number, number][] = [
  [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1],
];
const OCTA_EDGES: [number, number][] = [
  [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 4], [4, 3], [3, 5], [5, 2],
];

/**
 * Byotone-inspired 3D atmospheric particle cloud, subtle volumetric mist,
 * and floating spatial geometry with smooth mouse-parallax depth.
 */
export const Background3D: React.FC<Background3DProps> = ({ theme, variant }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseRef.current.tx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      mouseRef.current.ty = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = COLOR_VARIANTS[variant];
    const colors = [palette.primaryHex, palette.secondaryHex, palette.tertiaryHex];
    const isLight = theme === 'light';

    // Organic 3D particle cloud (Byotone-style slow breathing vortex)
    const particles: CloudParticle[] = Array.from({ length: 160 }, (_, i) => ({
      angle: (i / 160) * Math.PI * 2 + (i % 7) * 0.4,
      radius: 0.14 + ((i * 67) % 100) / 112,
      yOffset: (((i * 131) % 100) / 100 - 0.5) * 1.15,
      z: 0.25 + ((i * 89) % 100) / 95,
      speed: (0.00055 + (i % 5) * 0.00018) * (i % 2 === 0 ? 1 : -0.7),
      size: 0.9 + (i % 4) * 0.65,
      alpha: 0.18 + ((i * 43) % 100) / 220,
      colorIdx: (i % 3) as 0 | 1 | 2,
      phase: i * 0.37,
    }));

    // Subtle floating 3D geometric anchors
    const polys: WirePoly[] = Array.from({ length: 6 }, (_, i) => ({
      nx: ((i * 37 + 15) % 90) / 100 - 0.45,
      ny: ((i * 53 + 20) % 80) / 100 - 0.4,
      z: 0.45 + (i % 3) * 0.28,
      rx: i * 0.7,
      ry: i * 1.1,
      vrx: 0.0022 + (i % 3) * 0.0008,
      vry: 0.0028 + (i % 2) * 0.001,
      size: 26 + (i % 3) * 12,
      colorIdx: (i % 3) as 0 | 1 | 2,
    }));

    let rafId = 0;
    let time = 0;

    const projectLocal = (v: [number, number, number], rx: number, ry: number, s: number) => {
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x1 = v[0] * cosY - v[2] * sinY;
      const z1 = v[0] * sinY + v[2] * cosY;
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y2 = v[1] * cosX - z1 * sinX;
      return [x1 * s, y2 * s];
    };

    const draw = () => {
      time += 0.009;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const m = mouseRef.current;
      m.cx += (m.tx - m.cx) * 0.035;
      m.cy += (m.ty - m.cy) * 0.035;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. Soft Somatic / Atmospheric Nebulae (subdued, organic depth)
      const nebulae = [
        { x: w * 0.22 - m.cx * 28, y: h * 0.18 - m.cy * 20, r: Math.max(w, h) * 0.44, c: colors[0] },
        { x: w * 0.78 - m.cx * 32, y: h * 0.28 + m.cy * 18, r: Math.max(w, h) * 0.42, c: colors[1] },
        { x: w * 0.5 + m.cx * 22, y: h * 0.85 - m.cy * 24, r: Math.max(w, h) * 0.4, c: colors[2] },
      ];
      nebulae.forEach((n) => {
        const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
        grad.addColorStop(0, n.c + (isLight ? '1d' : '20'));
        grad.addColorStop(0.5, n.c + (isLight ? '09' : '0b'));
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      });

      // 2. Delicate Hairline Latitude Curves (clinical spatial reference)
      const cx = w * 0.5 - m.cx * 24;
      const cy = h * 0.48 - m.cy * 18;
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.045)' : 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      for (let ring = 1; ring <= 4; ring++) {
        const rx = (w * 0.22) * ring * 0.65;
        const ry = rx * 0.34;
        ctx.beginPath();
        ctx.ellipse(cx, cy + ring * 22, rx, ry, -0.08 + m.cx * 0.04, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. 3D Breathing Particle & Mist Cloud
      const projected: { x: number; y: number; color: string; alpha: number }[] = [];
      particles.forEach((p) => {
        p.angle += p.speed;
        const wave = Math.sin(time + p.phase) * 0.04;
        const x3 = Math.cos(p.angle) * (p.radius + wave);
        const z3 = Math.sin(p.angle) * (p.radius + wave) + p.z;
        const y3 = p.yOffset + Math.cos(time * 0.8 + p.phase) * 0.05;

        const scale = 1 / (Math.max(0.25, z3 + 0.75));
        const sx = cx + x3 * w * 0.52 * scale - m.cx * 30 * scale;
        const sy = cy + y3 * h * 0.44 * scale - m.cy * 22 * scale;
        const col = colors[p.colorIdx];
        const r = p.size * scale * 1.45;
        const a = Math.min(0.65, p.alpha * scale * (isLight ? 0.85 : 1.05));

        ctx.fillStyle = col + Math.round(a * 255).toString(16).padStart(2, '0');
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();

        if (r > 1.8) {
          projected.push({ x: sx, y: sy, color: col, alpha: a });
        }
      });

      // Whisper-thin constellation connections
      for (let i = 0; i < projected.length; i += 2) {
        for (let j = i + 1; j < Math.min(projected.length, i + 14); j++) {
          const a = projected[i];
          const b = projected[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 135) {
            const lineAlpha = (1 - dist / 135) * (isLight ? 0.08 : 0.12);
            ctx.strokeStyle = a.color + Math.round(lineAlpha * 255).toString(16).padStart(2, '0');
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // 4. Slow Rotating Wireframe 3D Polyhedra Anchors
      polys.forEach((poly) => {
        poly.rx += poly.vrx;
        poly.ry += poly.vry;
        const scale = 1 / (poly.z + 0.55);
        const sx = w * 0.5 + poly.nx * w * 0.9 - m.cx * 35 * scale;
        const sy = h * 0.5 + poly.ny * h * 0.85 - m.cy * 26 * scale;
        const pts = OCTA_VERTS.map((v) => projectLocal(v, poly.rx, poly.ry, poly.size * scale));
        const col = colors[poly.colorIdx];

        ctx.strokeStyle = col + (isLight ? '26' : '30');
        ctx.lineWidth = 0.9;
        OCTA_EDGES.forEach(([u, v]) => {
          ctx.beginPath();
          ctx.moveTo(sx + pts[u][0], sy + pts[u][1]);
          ctx.lineTo(sx + pts[v][0], sy + pts[v][1]);
          ctx.stroke();
        });
      });

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [theme, variant]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />
      {/* Subtle organic grain veil inspired by Byotone */}
      <div aria-hidden="true" className="film-grain pointer-events-none fixed inset-0 z-0" />
    </>
  );
};
